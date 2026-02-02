// API endpoint to manage and view authentication status

import { NextResponse } from 'next/server';
import { listAuthenticatedPlatforms, hasAuth } from '@/lib/auth';
import { getAllPlatforms } from '@/lib/platforms';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const platforms = getAllPlatforms();
        const authenticated = await listAuthenticatedPlatforms();

        const authStatus = await Promise.all(
            platforms.map(async (config) => {
                const platformName = config.name.toLowerCase();
                return {
                    platform: config.name,
                    requiresAuth: config.requiresAuth || false,
                    hasAuth: await hasAuth(platformName),
                    isAuthenticated: authenticated.includes(platformName),
                };
            })
        );

        return NextResponse.json({
            platforms: authStatus,
            authenticatedCount: authenticated.length,
            totalRequiringAuth: authStatus.filter((p) => p.requiresAuth).length,
        });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        return NextResponse.json(
            { error: 'Failed to get auth status', message },
            { status: 500 }
        );
    }
}
