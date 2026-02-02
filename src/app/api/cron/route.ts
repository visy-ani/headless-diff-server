// Cron endpoint for daily platform checks

import { NextResponse } from 'next/server';
import { getAllPlatforms } from '@/lib/platforms';
import { checkAllPlatforms } from '@/lib/diff';

export const dynamic = 'force-dynamic';
export const maxDuration = 300; // 5 minutes max for Vercel

export async function GET(request: Request) {
    // Verify cron secret for production
    const authHeader = request.headers.get('authorization');
    const cronSecret = process.env.CRON_SECRET;

    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const platforms = getAllPlatforms();
        const results = await checkAllPlatforms(platforms);

        const summary = {
            timestamp: new Date().toISOString(),
            totalPlatforms: results.length,
            successful: results.filter((r) => r.success).length,
            failed: results.filter((r) => !r.success).length,
            breaking: results.filter(
                (r) => r.success && r.comparison?.status === 'breaking'
            ).length,
            stable: results.filter(
                (r) => r.success && r.comparison?.status === 'stable'
            ).length,
            results: results.map((r) => ({
                platform: r.platform,
                success: r.success,
                status: r.comparison?.status || 'error',
                error: r.error,
            })),
        };

        return NextResponse.json(summary);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: 'Cron job failed', message },
            { status: 500 }
        );
    }
}

// Also support POST for manual triggers
export async function POST(request: Request) {
    return GET(request);
}
