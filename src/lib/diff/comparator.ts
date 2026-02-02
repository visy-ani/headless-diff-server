// Comparison engine for platform checks

import { PlatformConfig, PlatformState, CheckResult, ComparisonResult, ChangeDetail } from '../types';
import { getExtractor, closeExtractor, compareSignatures } from '../extractor';
import { getPlatformState, setPlatformState } from '../storage';

export async function checkPlatform(config: PlatformConfig): Promise<CheckResult> {
    const timestamp = new Date().toISOString();

    try {
        const extractor = await getExtractor();
        const { signature, hash } = await extractor.extractAnchorZone(config);

        // Get previous state
        const previousState = await getPlatformState(config.name.toLowerCase());

        let comparison: ComparisonResult;

        if (!previousState) {
            // First run - no comparison needed
            comparison = {
                hashMatch: true,
                previousHash: null,
                currentHash: hash,
                status: 'stable',
            };
        } else if (previousState.lastHash === hash) {
            // Hash matches - no changes
            comparison = {
                hashMatch: true,
                previousHash: previousState.lastHash,
                currentHash: hash,
                status: 'stable',
            };
        } else {
            // Hash differs - compare signatures
            const { isBreaking, changes } = compareSignatures(
                previousState.anchorSignature,
                signature
            );

            const changeDetails: ChangeDetail[] = changes.map((c) => ({
                type: c.type,
                description: c.description,
                field: c.field,
            }));

            comparison = {
                hashMatch: false,
                previousHash: previousState.lastHash,
                currentHash: hash,
                status: isBreaking ? 'breaking' : 'changed_safe',
                changes: changeDetails,
            };
        }

        // Update state
        const newState: PlatformState = {
            platform: config.name.toLowerCase(),
            lastHash: hash,
            previousHash: previousState?.lastHash || null,
            anchorSignature: signature,
            lastChecked: timestamp,
            status: comparison.status,
            breakingDetails: comparison.changes
                ?.filter((c) => c.type === 'breaking')
                .map((c) => c.description)
                .join('; '),
        };

        await setPlatformState(newState);

        return {
            platform: config.name,
            success: true,
            signature,
            hash,
            comparison,
            timestamp,
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';

        // Update state with error
        const errorState: PlatformState = {
            platform: config.name.toLowerCase(),
            lastHash: '',
            previousHash: null,
            anchorSignature: {
                anchor: { tag: '', classes: [], depth: 0 },
                input: { tag: '', type: '' },
                children: [],
            },
            lastChecked: timestamp,
            status: 'error',
            errorMessage,
        };

        await setPlatformState(errorState);

        return {
            platform: config.name,
            success: false,
            error: errorMessage,
            timestamp,
        };
    }
}

export async function checkAllPlatforms(
    configs: PlatformConfig[]
): Promise<CheckResult[]> {
    const results: CheckResult[] = [];

    try {
        for (const config of configs) {
            const result = await checkPlatform(config);
            results.push(result);
        }
    } finally {
        await closeExtractor();
    }

    return results;
}
