#!/usr/bin/env node

/**
 * Interactive Login Script with Stealth Mode
 * 
 * Uses playwright-extra with stealth plugin to bypass bot detection.
 * 
 * Usage:
 *   node scripts/login.mjs <platform>
 * 
 * Examples:
 *   node scripts/login.mjs chatgpt
 *   node scripts/login.mjs claude
 *   node scripts/login.mjs grok
 */

import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as readline from 'readline';

// Add stealth plugin to avoid bot detection
chromium.use(StealthPlugin());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.join(__dirname, '..');

// Platform configurations
const platforms = {
    chatgpt: {
        name: 'ChatGPT',
        url: 'https://chatgpt.com/',
    },
    claude: {
        name: 'Claude',
        url: 'https://claude.ai/',
    },
    grok: {
        name: 'Grok',
        url: 'https://grok.com/',
    },
    gemini: {
        name: 'Gemini',
        url: 'https://gemini.google.com/',
    },
    perplexity: {
        name: 'Perplexity',
        url: 'https://perplexity.ai/',
    },
    copilot: {
        name: 'Copilot',
        url: 'https://copilot.microsoft.com/',
    },
};

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function question(prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, resolve);
    });
}

async function main() {
    const platformName = process.argv[2]?.toLowerCase();

    if (!platformName) {
        console.log('Usage: node scripts/login.mjs <platform>');
        console.log('');
        console.log('Available platforms:', Object.keys(platforms).join(', '));
        process.exit(1);
    }

    const config = platforms[platformName];
    if (!config) {
        console.error(`Platform "${platformName}" not found.`);
        console.log('Available platforms:', Object.keys(platforms).join(', '));
        process.exit(1);
    }

    console.log(`\n🔐 Login to ${config.name}`);
    console.log(`   URL: ${config.url}`);
    console.log('');
    console.log('A browser window will open. Please log in to your account.');
    console.log('After logging in successfully, return here and press Enter.');
    console.log('');

    // Launch with stealth settings
    const browser = await chromium.launch({
        headless: false,
        args: [
            '--start-maximized',
            '--disable-blink-features=AutomationControlled',
        ],
    });

    const context = await browser.newContext({
        viewport: null,
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        locale: 'en-US',
        timezoneId: 'America/New_York',
    });

    // Remove webdriver property
    await context.addInitScript(() => {
        Object.defineProperty(navigator, 'webdriver', {
            get: () => undefined,
        });
    });

    const page = await context.newPage();

    try {
        console.log('🌐 Opening browser with stealth mode...');
        await page.goto(config.url, { waitUntil: 'domcontentloaded', timeout: 60000 });

        console.log('');
        console.log('📝 Please log in to your account in the browser window.');
        console.log('   Take your time - there is no timeout.');
        console.log('');

        await question('Press Enter after you have logged in successfully...');

        // Ensure auth directory exists
        const authDir = path.join(PROJECT_ROOT, 'auth');
        await fs.mkdir(authDir, { recursive: true });

        // Save the authentication state
        const authPath = path.join(authDir, `${platformName}.json`);
        const state = await context.storageState();
        await fs.writeFile(authPath, JSON.stringify(state, null, 2));

        console.log('');
        console.log(`✅ Authentication saved for ${config.name}!`);
        console.log(`   Stored at: ${authPath}`);
        console.log('');
        console.log('You can now run the DOM checks with authentication.');

    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        await browser.close();
        rl.close();
    }
}

main().catch(console.error);
