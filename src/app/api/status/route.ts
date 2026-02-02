// Status endpoint for dashboard data

import { NextResponse } from 'next/server';
import { getDashboardData } from '@/lib/storage';
import { platformNames } from '@/lib/platforms';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const data = await getDashboardData();

        // Ensure all platforms are represented
        const allPlatformStatuses = platformNames.map((name) => {
            const existing = data.platforms.find(
                (p) => p.platform.toLowerCase() === name.toLowerCase()
            );
            return (
                existing || {
                    platform: name,
                    lastHash: '',
                    previousHash: null,
                    anchorSignature: null,
                    lastChecked: null,
                    status: 'pending' as const,
                }
            );
        });

        return NextResponse.json({
            ...data,
            platforms: allPlatformStatuses,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: 'Failed to get status', message },
            { status: 500 }
        );
    }
}
