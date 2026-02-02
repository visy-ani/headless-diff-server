// Manual check endpoint for a single platform

import { NextResponse } from 'next/server';
import { getPlatform } from '@/lib/platforms';
import { checkPlatform } from '@/lib/diff';
import { closeExtractor } from '@/lib/extractor';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

interface RouteParams {
    params: Promise<{ platform: string }>;
}

export async function GET(
    request: Request,
    { params }: RouteParams
) {
    const { platform: platformName } = await params;

    try {
        const config = getPlatform(platformName);

        if (!config) {
            return NextResponse.json(
                { error: `Platform "${platformName}" not found` },
                { status: 404 }
            );
        }

        const result = await checkPlatform(config);
        await closeExtractor();

        return NextResponse.json({
            success: result.success,
            platform: result.platform,
            timestamp: result.timestamp,
            hash: result.hash,
            status: result.comparison?.status || 'error',
            signature: result.signature,
            comparison: result.comparison,
            error: result.error,
        });
    } catch (error) {
        await closeExtractor();
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: 'Check failed', message },
            { status: 500 }
        );
    }
}

// Support POST as well
export async function POST(request: Request, params: RouteParams) {
    return GET(request, params);
}
