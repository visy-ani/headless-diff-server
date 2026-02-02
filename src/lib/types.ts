// Type definitions for DOM Contract Monitoring

export interface PlatformConfig {
  name: string;
  url: string;
  inputSelector: string;
  anchorSelector: string;
  waitForSelector: string;
  requiresAuth?: boolean;
  deepExtraction?: boolean; // If true, extract full DOM tree instead of just immediate children
  fallbackSelectors?: {
    input?: string[];
    anchor?: string[];
  };
}

export interface AnchorSignature {
  anchor: {
    tag: string;
    classes: string[];
    depth: number;
  };
  input: {
    tag: string;
    type: string;
    classes?: string[];
  };
  children: ChildSignature[];
}

export interface ChildSignature {
  tag: string;
  role?: string;
  classes?: string[];
  children?: ChildSignature[]; // Recursive children for deep extraction
}

export interface PlatformState {
  platform: string;
  lastHash: string;
  previousHash: string | null;
  anchorSignature: AnchorSignature;
  lastChecked: string; // ISO date string
  status: 'stable' | 'changed_safe' | 'breaking' | 'error';
  breakingDetails?: string;
  errorMessage?: string;
}

export interface ComparisonResult {
  hashMatch: boolean;
  previousHash: string | null;
  currentHash: string;
  status: 'stable' | 'changed_safe' | 'breaking';
  changes?: ChangeDetail[];
}

export interface ChangeDetail {
  type: 'safe' | 'breaking';
  description: string;
  field: string;
  oldValue?: string | number;
  newValue?: string | number;
}

export interface CheckResult {
  platform: string;
  success: boolean;
  signature?: AnchorSignature;
  hash?: string;
  comparison?: ComparisonResult;
  error?: string;
  timestamp: string;
}

export interface DashboardData {
  platforms: PlatformState[];
  lastRunTime: string | null;
  totalPlatforms: number;
  breakingCount: number;
  stableCount: number;
}
