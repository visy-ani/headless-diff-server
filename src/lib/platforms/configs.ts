// Platform configurations for AI services

import { PlatformConfig } from '../types';

export const chatgpt: PlatformConfig = {
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    inputSelector: 'div[contenteditable="true"][class*="ProseMirror"], #prompt-textarea, textarea[data-id]',
    anchorSelector: 'form[class*="group/composer"], form[class*="composer"]',
    waitForSelector: 'form[class*="group/composer"], div[contenteditable="true"]',
    requiresAuth: true,
    deepExtraction: true, // Extract full form structure for comprehensive change detection
    fallbackSelectors: {
        input: [
            'div[contenteditable="true"][class*="ProseMirror"]',
            '#prompt-textarea',
            'textarea[data-id]',
            'div[contenteditable="true"]'
        ],
        anchor: [
            'form[class*="group/composer"]',
            'form[class*="composer"]',
            'form.w-full'
        ]
    }
};

export const claude: PlatformConfig = {
    name: 'Claude',
    url: 'https://claude.ai/',
    inputSelector: 'div[contenteditable="true"], div.ProseMirror, fieldset div[contenteditable]',
    anchorSelector: 'fieldset, div[class*="composer"], form',
    waitForSelector: 'div[contenteditable="true"], div.ProseMirror',
    requiresAuth: true,
    fallbackSelectors: {
        input: [
            'div.ProseMirror[contenteditable="true"]',
            'fieldset div[contenteditable="true"]',
            'div[contenteditable="true"]'
        ],
        anchor: [
            'fieldset',
            'div[class*="composer"]',
            'form'
        ]
    }
};

export const grok: PlatformConfig = {
    name: 'Grok',
    url: 'https://grok.com/',
    inputSelector: 'textarea, div[contenteditable="true"]',
    anchorSelector: 'form, div[class*="input"], div[class*="composer"]',
    waitForSelector: 'textarea, div[contenteditable="true"]',
    requiresAuth: true,
    fallbackSelectors: {
        input: [
            'textarea',
            'div[contenteditable="true"]'
        ],
        anchor: [
            'form',
            'div[class*="input-container"]',
            'div[class*="composer"]'
        ]
    }
};

export const perplexity: PlatformConfig = {
    name: 'Perplexity',
    url: 'https://perplexity.ai/',
    inputSelector: 'textarea, div[contenteditable="true"]',
    anchorSelector: 'form, div[class*="search"], div[class*="input"]',
    waitForSelector: 'textarea, div[contenteditable="true"]',
    requiresAuth: false,
    fallbackSelectors: {
        input: [
            'textarea[placeholder*="Ask"]',
            'textarea',
            'div[contenteditable="true"]'
        ],
        anchor: [
            'form',
            'div[class*="search-container"]',
            'div[class*="input-wrapper"]'
        ]
    }
};

export const gemini: PlatformConfig = {
    name: 'Gemini',
    url: 'https://gemini.google.com/',
    inputSelector: 'rich-textarea, div[class*="query-content"], div[contenteditable="true"]',
    anchorSelector: 'div[class*="input-area"], form, div[class*="query"]',
    waitForSelector: 'rich-textarea, div[class*="query-content"]',
    requiresAuth: true,
    fallbackSelectors: {
        input: [
            'rich-textarea',
            'div[class*="query-content"]',
            'div[contenteditable="true"][class*="ql-editor"]'
        ],
        anchor: [
            'div[class*="input-area-container"]',
            'div[class*="input-area"]',
            'form'
        ]
    }
};

export const copilot: PlatformConfig = {
    name: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    inputSelector: 'textarea#searchbox, textarea, cib-serp textarea',
    anchorSelector: 'form, div[class*="input"], cib-serp',
    waitForSelector: 'textarea#searchbox, textarea',
    requiresAuth: false,
    fallbackSelectors: {
        input: [
            'textarea#searchbox',
            'textarea[name="q"]',
            'textarea'
        ],
        anchor: [
            'form[class*="search"]',
            'div[class*="input-container"]',
            'cib-serp'
        ]
    }
};
