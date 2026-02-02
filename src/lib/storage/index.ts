// Storage layer using JSON file (Vercel-compatible)
// For production, this can be swapped to Vercel KV or Upstash Redis

import { PlatformState, DashboardData } from '../types';
import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const STATE_FILE = path.join(DATA_DIR, 'platform-states.json');

interface StorageData {
    platforms: Record<string, PlatformState>;
    lastRunTime: string | null;
}

async function ensureDataDir(): Promise<void> {
    try {
        await fs.mkdir(DATA_DIR, { recursive: true });
    } catch {
        // Directory exists or can't be created
    }
}

async function readStorage(): Promise<StorageData> {
    try {
        await ensureDataDir();
        const data = await fs.readFile(STATE_FILE, 'utf-8');
        return JSON.parse(data);
    } catch {
        return { platforms: {}, lastRunTime: null };
    }
}

async function writeStorage(data: StorageData): Promise<void> {
    await ensureDataDir();
    await fs.writeFile(STATE_FILE, JSON.stringify(data, null, 2));
}

export async function getPlatformState(platform: string): Promise<PlatformState | null> {
    const storage = await readStorage();
    return storage.platforms[platform] || null;
}

export async function setPlatformState(state: PlatformState): Promise<void> {
    const storage = await readStorage();
    storage.platforms[state.platform] = state;
    storage.lastRunTime = new Date().toISOString();
    await writeStorage(storage);
}

export async function getAllPlatformStates(): Promise<PlatformState[]> {
    const storage = await readStorage();
    return Object.values(storage.platforms);
}

export async function getDashboardData(): Promise<DashboardData> {
    const storage = await readStorage();
    const platforms = Object.values(storage.platforms);

    return {
        platforms,
        lastRunTime: storage.lastRunTime,
        totalPlatforms: platforms.length,
        breakingCount: platforms.filter((p) => p.status === 'breaking').length,
        stableCount: platforms.filter((p) => p.status === 'stable').length,
    };
}

export async function clearAllStates(): Promise<void> {
    await writeStorage({ platforms: {}, lastRunTime: null });
}
