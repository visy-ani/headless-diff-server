// Platform registry

import { PlatformConfig } from '../types';
import { chatgpt, claude, grok, gemini, perplexity, copilot } from './configs';

export const platforms: Record<string, PlatformConfig> = {
    chatgpt,
    claude,
    grok,
    gemini,
    perplexity,
    copilot,
};

export const platformNames = Object.keys(platforms);

export function getPlatform(name: string): PlatformConfig | undefined {
    return platforms[name.toLowerCase()];
}

export function getAllPlatforms(): PlatformConfig[] {
    return Object.values(platforms);
}
