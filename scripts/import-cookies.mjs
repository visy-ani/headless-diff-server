#!/usr/bin/env node

/**
 * Cookie Import Script
 * 
 * Imports cookies exported from your browser into the auth format.
 * 
 * How to use:
 * 1. Log into the AI platform in your regular browser (Chrome, Safari, etc.)
 * 2. Open DevTools (Cmd+Option+I) → Application → Cookies
 * 3. Copy all cookies for the domain
 * 4. Or use a browser extension like "EditThisCookie" to export as JSON
 * 5. Save the cookies to a file and run this script
 * 
 * Usage:
 *   node scripts/import-cookies.mjs <platform> <cookies-file>
 * 
 * Or paste cookies interactively:
 *   node scripts/import-cookies.mjs <platform>
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import * as readline from 'readline';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.join(__dirname, '..');

// Platform domains
const platformDomains = {
    chatgpt: ['.chatgpt.com', 'chatgpt.com', '.openai.com', 'openai.com'],
    claude: ['.claude.ai', 'claude.ai', '.anthropic.com'],
    grok: ['.grok.com', 'grok.com', '.x.com', 'x.com'],
    gemini: ['.google.com', 'gemini.google.com'],
    perplexity: ['.perplexity.ai', 'perplexity.ai'],
    copilot: ['.microsoft.com', 'copilot.microsoft.com'],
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

async function readMultilineInput() {
    console.log('Paste your cookies JSON below (press Enter twice when done):');
    console.log('');

    let input = '';
    let emptyLines = 0;

    const lines = [];

    return new Promise((resolve) => {
        rl.on('line', (line) => {
            if (line === '') {
                emptyLines++;
                if (emptyLines >= 2) {
                    resolve(lines.join('\n'));
                }
            } else {
                emptyLines = 0;
                lines.push(line);
            }
        });
    });
}

function convertToPlaywrightFormat(cookies, domains) {
    // Handle different cookie formats
    let parsedCookies = cookies;

    if (typeof cookies === 'string') {
        try {
            parsedCookies = JSON.parse(cookies);
        } catch (e) {
            console.error('Failed to parse cookies JSON:', e.message);
            process.exit(1);
        }
    }

    // Ensure it's an array
    if (!Array.isArray(parsedCookies)) {
        parsedCookies = [parsedCookies];
    }

    // Normalize sameSite value to Playwright format
    function normalizeSameSite(value) {
        if (!value) return 'Lax';
        const lower = String(value).toLowerCase();
        if (lower === 'strict') return 'Strict';
        if (lower === 'lax') return 'Lax';
        if (lower === 'none' || lower === 'no_restriction') return 'None';
        return 'Lax';
    }

    // Convert to Playwright format
    const playwrightCookies = parsedCookies.map(cookie => {
        // Handle EditThisCookie format
        return {
            name: cookie.name,
            value: cookie.value,
            domain: cookie.domain || domains[0],
            path: cookie.path || '/',
            expires: cookie.expirationDate || cookie.expires || -1,
            httpOnly: cookie.httpOnly || false,
            secure: cookie.secure || true,
            sameSite: normalizeSameSite(cookie.sameSite),
        };
    }).filter(c => c.name && c.value);

    return {
        cookies: playwrightCookies,
        origins: [],
    };
}

async function main() {
    const platformName = process.argv[2]?.toLowerCase();
    const cookiesFile = process.argv[3];

    if (!platformName) {
        console.log('🍪 Cookie Import Tool');
        console.log('');
        console.log('Usage:');
        console.log('  node scripts/import-cookies.mjs <platform> [cookies-file]');
        console.log('');
        console.log('Available platforms:', Object.keys(platformDomains).join(', '));
        console.log('');
        console.log('Example:');
        console.log('  node scripts/import-cookies.mjs chatgpt cookies.json');
        console.log('  node scripts/import-cookies.mjs claude  (interactive mode)');
        process.exit(1);
    }

    const domains = platformDomains[platformName];
    if (!domains) {
        console.error(`Platform "${platformName}" not found.`);
        console.log('Available platforms:', Object.keys(platformDomains).join(', '));
        process.exit(1);
    }

    let cookiesJson;

    if (cookiesFile) {
        // Read from file
        try {
            cookiesJson = await fs.readFile(cookiesFile, 'utf-8');
        } catch (e) {
            console.error(`Failed to read file: ${e.message}`);
            process.exit(1);
        }
    } else {
        // Interactive mode
        console.log(`\n🍪 Import cookies for ${platformName.charAt(0).toUpperCase() + platformName.slice(1)}`);
        console.log('');
        console.log('Steps to export cookies from Chrome:');
        console.log('1. Log into the platform in Chrome');
        console.log('2. Install "EditThisCookie" extension');
        console.log('3. Click the extension icon → Export (copies JSON to clipboard)');
        console.log('');
        console.log('Or use DevTools:');
        console.log('1. Open DevTools (Cmd+Option+I)');
        console.log('2. Go to Application → Storage → Cookies');
        console.log('3. Right-click → Copy all as JSON');
        console.log('');

        cookiesJson = await readMultilineInput();
    }

    try {
        const authState = convertToPlaywrightFormat(cookiesJson, domains);

        if (authState.cookies.length === 0) {
            console.error('No valid cookies found in the input.');
            process.exit(1);
        }

        // Ensure auth directory exists
        const authDir = path.join(PROJECT_ROOT, 'auth');
        await fs.mkdir(authDir, { recursive: true });

        // Save the authentication state
        const authPath = path.join(authDir, `${platformName}.json`);
        await fs.writeFile(authPath, JSON.stringify(authState, null, 2));

        console.log('');
        console.log(`✅ Imported ${authState.cookies.length} cookies for ${platformName}!`);
        console.log(`   Stored at: ${authPath}`);
        console.log('');
        console.log('You can now run DOM checks with authentication.');

    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    } finally {
        rl.close();
    }
}

main().catch(console.error);
