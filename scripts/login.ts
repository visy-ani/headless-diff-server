#!/usr/bin/env npx ts-node

/**
 * Interactive Login Script
 * 
 * Run this script to log into an AI platform and save the authentication.
 * The browser will open in visible mode so you can log in manually.
 * 
 * Usage:
 *   npx ts-node scripts/login.ts <platform>
 * 
 * Examples:
 *   npx ts-node scripts/login.ts chatgpt
 *   npx ts-node scripts/login.ts claude
 *   npx ts-node scripts/login.ts grok
 */

import { chromium } from 'playwright';
import { getPlatform } from '../src/lib/platforms';
import { saveAuth, getAuthFilePath } from '../src/lib/auth';
import * as readline from 'readline';

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
});

function question(prompt: string): Promise<string> {
    return new Promise((resolve) => {
        rl.question(prompt, resolve);
    });
}

async function main() {
    const platformName = process.argv[2];

    if (!platformName) {
        console.log('Usage: npx ts-node scripts/login.ts <platform>');
        console.log('');
        console.log('Available platforms: chatgpt, claude, grok, gemini, perplexity, copilot');
        process.exit(1);
    }

    const config = getPlatform(platformName);
    if (!config) {
        console.error(`Platform "${platformName}" not found.`);
        console.log('Available platforms: chatgpt, claude, grok, gemini, perplexity, copilot');
        process.exit(1);
    }

    console.log(`\n🔐 Login to ${config.name}`);
    console.log(`   URL: ${config.url}`);
    console.log('');
    console.log('A browser window will open. Please log in to your account.');
    console.log('After logging in successfully, return here and press Enter.');
    console.log('');

    const browser = await chromium.launch({
        headless: false, // Visible browser for manual login
        args: ['--start-maximized'],
    });

    const context = await browser.newContext({
        viewport: null, // Use full window
    });

    const page = await context.newPage();

    try {
        await page.goto(config.url, { waitUntil: 'domcontentloaded' });

        console.log('🌐 Browser opened. Please log in now...');
        console.log('');

        await question('Press Enter after you have logged in successfully...');

        // Save the authentication state
        await saveAuth(platformName, context);

        const authPath = getAuthFilePath(platformName);
        console.log('');
        console.log(`✅ Authentication saved for ${config.name}!`);
        console.log(`   Stored at: ${authPath}`);
        console.log('');
        console.log('You can now run the DOM checks with authentication.');

    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    } finally {
        await browser.close();
        rl.close();
    }
}

main().catch(console.error);
