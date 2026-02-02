// Authentication storage management for platforms
// Uses Playwright's storage state to persist cookies and localStorage

import { promises as fs } from 'fs';
import path from 'path';
import { BrowserContext } from 'playwright';

const AUTH_DIR = process.env.AUTH_DIR || path.join(process.cwd(), 'auth');

export interface AuthState {
    cookies: Array<{
        name: string;
        value: string;
        domain: string;
        path: string;
        expires: number;
        httpOnly: boolean;
        secure: boolean;
        sameSite: 'Strict' | 'Lax' | 'None';
    }>;
    origins: Array<{
        origin: string;
        localStorage: Array<{ name: string; value: string }>;
    }>;
}

/**
 * Ensure the auth directory exists
 */
async function ensureAuthDir(): Promise<void> {
    try {
        await fs.mkdir(AUTH_DIR, { recursive: true });
    } catch {
        // Directory exists
    }
}

/**
 * Get the path to the auth file for a platform
 */
export function getAuthFilePath(platform: string): string {
    return path.join(AUTH_DIR, `${platform.toLowerCase()}.json`);
}

/**
 * Check if auth exists for a platform
 */
export async function hasAuth(platform: string): Promise<boolean> {
    try {
        await fs.access(getAuthFilePath(platform));
        return true;
    } catch {
        return false;
    }
}

/**
 * Save authentication state for a platform
 */
export async function saveAuth(platform: string, context: BrowserContext): Promise<void> {
    await ensureAuthDir();
    const state = await context.storageState();
    await fs.writeFile(getAuthFilePath(platform), JSON.stringify(state, null, 2));
}

/**
 * Load auth state for a platform (returns null if not found)
 */
export async function loadAuth(platform: string): Promise<AuthState | null> {
    try {
        const data = await fs.readFile(getAuthFilePath(platform), 'utf-8');
        return JSON.parse(data);
    } catch {
        return null;
    }
}

/**
 * Delete auth for a platform
 */
export async function deleteAuth(platform: string): Promise<void> {
    try {
        await fs.unlink(getAuthFilePath(platform));
    } catch {
        // File doesn't exist
    }
}

/**
 * List all platforms with saved auth
 */
export async function listAuthenticatedPlatforms(): Promise<string[]> {
    try {
        await ensureAuthDir();
        const files = await fs.readdir(AUTH_DIR);
        return files
            .filter((f) => f.endsWith('.json'))
            .map((f) => f.replace('.json', ''));
    } catch {
        return [];
    }
}
