// DOM Extractor using Playwright with authentication support

import { chromium, Browser, BrowserContext, Page } from 'playwright';
import { PlatformConfig, AnchorSignature } from '../types';
import { normalizeSignature, hashSignature } from './normalizer';
import { hasAuth, loadAuth } from '../auth';

const NAVIGATION_TIMEOUT = 60000;
const WAIT_FOR_SELECTOR_TIMEOUT = 20000;

export class DOMExtractor {
    private browser: Browser | null = null;

    async init(): Promise<void> {
        if (!this.browser) {
            this.browser = await chromium.launch({
                headless: true,
                args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
            });
        }
    }

    async close(): Promise<void> {
        if (this.browser) {
            await this.browser.close();
            this.browser = null;
        }
    }

    async extractAnchorZone(config: PlatformConfig): Promise<{
        signature: AnchorSignature;
        hash: string;
    }> {
        if (!this.browser) {
            await this.init();
        }

        // Check if we have saved auth for this platform
        const platformName = config.name.toLowerCase();
        const authState = config.requiresAuth ? await loadAuth(platformName) : null;

        console.log(`[${config.name}] Auth state: ${authState ? 'loaded' : 'not found'}`);

        // Create context with or without auth
        let context: BrowserContext;
        if (authState) {
            context = await this.browser!.newContext({
                storageState: authState,
                userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            });
        } else {
            context = await this.browser!.newContext({
                userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            });
        }

        const page = await context.newPage();

        // Set a realistic user agent
        await page.setExtraHTTPHeaders({
            'Accept-Language': 'en-US,en;q=0.9',
        });

        try {
            // Navigate to the platform
            console.log(`[${config.name}] Navigating to ${config.url}`);
            await page.goto(config.url, {
                waitUntil: 'domcontentloaded',
                timeout: NAVIGATION_TIMEOUT,
            });

            // Give extra time for auth-required pages to load after cookie application
            if (authState) {
                console.log(`[${config.name}] Waiting for page to settle...`);
                await page.waitForTimeout(5000);
            }

            console.log(`[${config.name}] Current URL: ${page.url()}`);

            // Wait for the input element to be visible
            await this.waitForInput(page, config);

            // Extract the anchor zone
            const signature = await this.extractSignature(page, config);

            // Normalize and hash
            const normalized = normalizeSignature(signature);
            const hash = hashSignature(normalized);

            return { signature: normalized, hash };
        } finally {
            await context.close();
        }
    }

    private async waitForInput(page: Page, config: PlatformConfig): Promise<void> {
        const selectors = config.fallbackSelectors?.input || [config.inputSelector];

        for (const selector of selectors) {
            try {
                await page.waitForSelector(selector, {
                    timeout: WAIT_FOR_SELECTOR_TIMEOUT,
                    state: 'visible',
                });
                return;
            } catch {
                continue;
            }
        }

        // Last resort - wait a bit and try the main selector
        await page.waitForTimeout(5000);
        try {
            await page.waitForSelector(config.waitForSelector, {
                timeout: WAIT_FOR_SELECTOR_TIMEOUT,
                state: 'attached',
            });
        } catch {
            throw new Error(`Could not find input element on ${config.name}. Make sure you're logged in (run: npx ts-node scripts/login.ts ${config.name.toLowerCase()})`);
        }
    }

    private async extractSignature(
        page: Page,
        config: PlatformConfig
    ): Promise<AnchorSignature> {
        return await page.evaluate(
            ({ inputSelector, anchorSelector, fallbackInputs, fallbackAnchors, deepExtraction }) => {
                // Find input element
                function findElement(selectors: string[]): Element | null {
                    for (const selector of selectors) {
                        try {
                            const el = document.querySelector(selector);
                            if (el) return el;
                        } catch {
                            continue;
                        }
                    }
                    return null;
                }

                // Get element depth in DOM
                function getDepth(element: Element): number {
                    let depth = 0;
                    let current: Element | null = element;
                    while (current?.parentElement) {
                        depth++;
                        current = current.parentElement;
                    }
                    return depth;
                }

                // Filter stable classes (remove dynamic/random ones)
                function filterClasses(element: Element): string[] {
                    const classes = Array.from(element.classList);
                    return classes.filter((cls) => {
                        // Skip React-generated classes
                        if (/^[a-z]{3,}[A-Z]/.test(cls)) return false;
                        // Skip hash-like classes
                        if (/^[a-zA-Z0-9_-]{20,}$/.test(cls)) return false;
                        // Skip classes that look like random hashes
                        if (/^css-[a-z0-9]+$/i.test(cls)) return false;
                        if (/^sc-[a-z0-9]+$/i.test(cls)) return false;
                        // Skip data-v- prefixed classes
                        if (/^data-v-/.test(cls)) return false;
                        // Skip Tailwind arbitrary value classes with complex expressions
                        if (/^\[.+\]$/.test(cls)) return false;
                        return true;
                    }).sort();
                }

                // Extract child signature (recursive for deep extraction)
                type ChildSig = { tag: string; role?: string; classes?: string[]; children?: ChildSig[] };

                function extractChild(element: Element, deep: boolean, maxDepth: number = 5): ChildSig {
                    const child: ChildSig = {
                        tag: element.tagName.toLowerCase(),
                    };

                    const role = element.getAttribute('role');
                    if (role) child.role = role;

                    const classes = filterClasses(element);
                    if (classes.length > 0) child.classes = classes;

                    // Recursively extract children if deep extraction is enabled
                    if (deep && maxDepth > 0 && element.children.length > 0) {
                        const childChildren: ChildSig[] = [];
                        for (const c of Array.from(element.children)) {
                            // Skip hidden elements
                            const style = window.getComputedStyle(c);
                            if (style.display === 'none' || style.visibility === 'hidden') {
                                continue;
                            }
                            // Skip script and style tags
                            const tag = c.tagName.toLowerCase();
                            if (['script', 'style', 'noscript'].includes(tag)) {
                                continue;
                            }
                            childChildren.push(extractChild(c, true, maxDepth - 1));
                        }
                        if (childChildren.length > 0) {
                            child.children = childChildren;
                        }
                    }

                    return child;
                }

                // Find input
                const inputSelectors = fallbackInputs || [inputSelector];
                const input = findElement(inputSelectors);
                if (!input) {
                    throw new Error('Could not find input element');
                }

                // Find anchor (closest stable container)
                const anchorSelectors = fallbackAnchors || [anchorSelector];
                let anchor: Element | null = null;

                // First try to find anchor among selectors
                for (const selector of anchorSelectors) {
                    anchor = input.closest(selector);
                    if (anchor && anchor !== input) break;
                }

                // Also try direct querySelector for the anchor
                if (!anchor) {
                    for (const selector of anchorSelectors) {
                        try {
                            const el = document.querySelector(selector);
                            if (el && el.contains(input)) {
                                anchor = el;
                                break;
                            }
                        } catch {
                            continue;
                        }
                    }
                }

                // If no anchor found, walk up to find a semantic container
                if (!anchor) {
                    let current = input.parentElement;
                    while (current) {
                        const tag = current.tagName.toLowerCase();
                        if (['form', 'section', 'main', 'article'].includes(tag)) {
                            anchor = current;
                            break;
                        }
                        // Check for stable-looking classes
                        const classes = filterClasses(current);
                        if (classes.length > 0 && ['div', 'section'].includes(tag)) {
                            anchor = current;
                            break;
                        }
                        current = current.parentElement;
                    }
                }

                if (!anchor) {
                    anchor = input.parentElement || input;
                }

                // Extract children of anchor (deep or shallow)
                const children: ChildSig[] = [];
                for (const child of Array.from(anchor.children)) {
                    // Skip hidden elements
                    const style = window.getComputedStyle(child);
                    if (style.display === 'none' || style.visibility === 'hidden') {
                        continue;
                    }
                    // Skip script and style tags
                    const tag = child.tagName.toLowerCase();
                    if (['script', 'style', 'noscript'].includes(tag)) {
                        continue;
                    }
                    children.push(extractChild(child, deepExtraction, 5));
                }

                return {
                    anchor: {
                        tag: anchor.tagName.toLowerCase(),
                        classes: filterClasses(anchor),
                        depth: getDepth(anchor),
                    },
                    input: {
                        tag: input.tagName.toLowerCase(),
                        type: input.hasAttribute('contenteditable') ? 'contenteditable' : 'standard',
                        classes: filterClasses(input),
                    },
                    children,
                };
            },
            {
                inputSelector: config.inputSelector,
                anchorSelector: config.anchorSelector,
                fallbackInputs: config.fallbackSelectors?.input,
                fallbackAnchors: config.fallbackSelectors?.anchor,
                deepExtraction: config.deepExtraction || false,
            }
        );
    }
}

// Singleton instance
let extractorInstance: DOMExtractor | null = null;

export async function getExtractor(): Promise<DOMExtractor> {
    if (!extractorInstance) {
        extractorInstance = new DOMExtractor();
        await extractorInstance.init();
    }
    return extractorInstance;
}

export async function closeExtractor(): Promise<void> {
    if (extractorInstance) {
        await extractorInstance.close();
        extractorInstance = null;
    }
}

/**
 * Check if a platform needs authentication and if it's available
 */
export async function checkAuthStatus(config: PlatformConfig): Promise<{
    requiresAuth: boolean;
    hasAuth: boolean;
}> {
    const platformName = config.name.toLowerCase();
    return {
        requiresAuth: config.requiresAuth || false,
        hasAuth: await hasAuth(platformName),
    };
}
