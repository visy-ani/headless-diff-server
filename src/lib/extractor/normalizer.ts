// Normalizer and hashing for DOM signatures

import { AnchorSignature, ChildSignature } from '../types';
import CryptoJS from 'crypto-js';

/**
 * Normalize a signature to ensure deterministic comparison.
 * - Sorts arrays
 * - Removes undefined values
 * - Ensures consistent structure
 */
export function normalizeSignature(signature: AnchorSignature): AnchorSignature {
    // Normalize anchor
    const normalizedAnchor = {
        tag: signature.anchor.tag.toLowerCase(),
        classes: [...(signature.anchor.classes || [])].sort(),
        depth: signature.anchor.depth,
    };

    // Normalize input
    const normalizedInput: AnchorSignature['input'] = {
        tag: signature.input.tag.toLowerCase(),
        type: signature.input.type,
    };
    if (signature.input.classes && signature.input.classes.length > 0) {
        normalizedInput.classes = [...signature.input.classes].sort();
    }

    // Normalize children
    const normalizedChildren: ChildSignature[] = signature.children.map((child) => {
        const normalized: ChildSignature = {
            tag: child.tag.toLowerCase(),
        };
        if (child.role) {
            normalized.role = child.role;
        }
        if (child.classes && child.classes.length > 0) {
            normalized.classes = [...child.classes].sort();
        }
        return normalized;
    });

    return {
        anchor: normalizedAnchor,
        input: normalizedInput,
        children: normalizedChildren,
    };
}

/**
 * Generate a deterministic JSON string for hashing.
 * Uses sorted keys to ensure consistency.
 */
function toSortedJSON(obj: unknown): string {
    return JSON.stringify(obj, (_, value) => {
        if (value && typeof value === 'object' && !Array.isArray(value)) {
            return Object.keys(value)
                .sort()
                .reduce((sorted: Record<string, unknown>, key) => {
                    sorted[key] = value[key];
                    return sorted;
                }, {});
        }
        return value;
    });
}

/**
 * Generate a SHA-256 hash of the signature.
 */
export function hashSignature(signature: AnchorSignature): string {
    const json = toSortedJSON(signature);
    return CryptoJS.SHA256(json).toString();
}

/**
 * Compare two signatures and return the differences.
 */
export function compareSignatures(
    previous: AnchorSignature,
    current: AnchorSignature
): { isBreaking: boolean; changes: Array<{ field: string; type: 'safe' | 'breaking'; description: string }> } {
    const changes: Array<{ field: string; type: 'safe' | 'breaking'; description: string }> = [];

    // Compare anchor tag
    if (previous.anchor.tag !== current.anchor.tag) {
        changes.push({
            field: 'anchor.tag',
            type: 'breaking',
            description: `Anchor tag changed from <${previous.anchor.tag}> to <${current.anchor.tag}>`,
        });
    }

    // Compare anchor depth (significant change = more than 2 levels)
    const depthDiff = Math.abs(previous.anchor.depth - current.anchor.depth);
    if (depthDiff > 2) {
        changes.push({
            field: 'anchor.depth',
            type: 'breaking',
            description: `Anchor depth changed significantly: ${previous.anchor.depth} → ${current.anchor.depth}`,
        });
    } else if (depthDiff > 0) {
        changes.push({
            field: 'anchor.depth',
            type: 'safe',
            description: `Minor depth change: ${previous.anchor.depth} → ${current.anchor.depth}`,
        });
    }

    // Compare anchor classes
    const prevClasses = new Set(previous.anchor.classes);
    const currClasses = new Set(current.anchor.classes);
    const removedClasses = [...prevClasses].filter((c) => !currClasses.has(c));
    const addedClasses = [...currClasses].filter((c) => !prevClasses.has(c));

    if (removedClasses.length > 0 || addedClasses.length > 0) {
        changes.push({
            field: 'anchor.classes',
            type: 'safe',
            description: `Classes changed: removed [${removedClasses.join(', ')}], added [${addedClasses.join(', ')}]`,
        });
    }

    // Compare input tag
    if (previous.input.tag !== current.input.tag) {
        changes.push({
            field: 'input.tag',
            type: 'breaking',
            description: `Input tag changed from <${previous.input.tag}> to <${current.input.tag}>`,
        });
    }

    // Compare input type (textarea vs contenteditable)
    if (previous.input.type !== current.input.type) {
        changes.push({
            field: 'input.type',
            type: 'breaking',
            description: `Input type changed from ${previous.input.type} to ${current.input.type}`,
        });
    }

    // Compare children count and order
    if (previous.children.length !== current.children.length) {
        const diff = current.children.length - previous.children.length;
        changes.push({
            field: 'children.count',
            type: Math.abs(diff) > 2 ? 'breaking' : 'safe',
            description: `Children count changed by ${diff}: ${previous.children.length} → ${current.children.length}`,
        });
    }

    // Check for structural changes in children order
    const minLen = Math.min(previous.children.length, current.children.length);
    for (let i = 0; i < minLen; i++) {
        if (previous.children[i].tag !== current.children[i].tag) {
            changes.push({
                field: `children[${i}].tag`,
                type: 'breaking',
                description: `Child at position ${i} changed from <${previous.children[i].tag}> to <${current.children[i].tag}>`,
            });
        }
    }

    const isBreaking = changes.some((c) => c.type === 'breaking');
    return { isBreaking, changes };
}
