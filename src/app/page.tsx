'use client';

import { useState, useEffect, useCallback } from 'react';
import styles from './page.module.css';

interface AnchorSignature {
  anchor: { tag: string; classes: string[]; depth: number };
  input: { tag: string; type: string; classes?: string[] };
  children: Array<{ tag: string; role?: string; classes?: string[] }>;
}

interface PlatformState {
  platform: string;
  lastHash: string;
  previousHash: string | null;
  anchorSignature: AnchorSignature | null;
  lastChecked: string | null;
  status: 'stable' | 'changed_safe' | 'breaking' | 'error' | 'pending';
  breakingDetails?: string;
  errorMessage?: string;
}

interface DashboardData {
  platforms: PlatformState[];
  lastRunTime: string | null;
  totalPlatforms: number;
  breakingCount: number;
  stableCount: number;
}

const platformIcons: Record<string, string> = {
  chatgpt: '🤖',
  claude: '🧠',
  grok: '⚡',
  gemini: '✨',
  perplexity: '🔍',
  copilot: '💻',
};

const statusLabels: Record<string, string> = {
  stable: 'Stable',
  changed_safe: 'Changed (Safe)',
  breaking: 'Breaking',
  error: 'Error',
  pending: 'Pending',
};

export default function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState<string | null>(null);
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null);
  const [runningFullCheck, setRunningFullCheck] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const response = await fetch('/api/status');
      const json = await response.json();
      setData(json);
    } catch {
      console.error('Failed to fetch status');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const checkPlatform = async (platform: string) => {
    setChecking(platform);
    try {
      await fetch(`/api/check/${platform}`, { method: 'POST' });
      await fetchData();
    } catch {
      console.error('Failed to check platform');
    } finally {
      setChecking(null);
    }
  };

  const runFullCheck = async () => {
    setRunningFullCheck(true);
    try {
      await fetch('/api/cron', { method: 'POST' });
      await fetchData();
    } catch {
      console.error('Failed to run full check');
    } finally {
      setRunningFullCheck(false);
    }
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return 'Never';
    const date = new Date(dateStr);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <main className={styles.main}>
        <div className={styles.loadingContainer}>
          <div className={styles.spinner} />
          <p>Loading dashboard...</p>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.titleGroup}>
            <h1 className={styles.title}>
              <span className={styles.titleIcon}>🔒</span>
              DOM Contract Monitor
            </h1>
            <p className={styles.subtitle}>
              Monitoring AI platform input stability for widget injection
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={runFullCheck}
            disabled={runningFullCheck}
          >
            {runningFullCheck ? (
              <>
                <span className={styles.spinner} style={{ width: 16, height: 16 }} />
                Running...
              </>
            ) : (
              <>
                <span>🔄</span>
                Run All Checks
              </>
            )}
          </button>
        </div>
      </header>

      <section className={styles.statsContainer}>
        <div className={`glass-card ${styles.statCard}`}>
          <span className={styles.statIcon}>📊</span>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{data?.totalPlatforms || 0}</span>
            <span className={styles.statLabel}>Platforms</span>
          </div>
        </div>
        <div className={`glass-card ${styles.statCard} ${styles.statStable}`}>
          <span className={styles.statIcon}>✅</span>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{data?.stableCount || 0}</span>
            <span className={styles.statLabel}>Stable</span>
          </div>
        </div>
        <div className={`glass-card ${styles.statCard} ${styles.statBreaking}`}>
          <span className={styles.statIcon}>🔴</span>
          <div className={styles.statContent}>
            <span className={styles.statValue}>{data?.breakingCount || 0}</span>
            <span className={styles.statLabel}>Breaking</span>
          </div>
        </div>
        <div className={`glass-card ${styles.statCard}`}>
          <span className={styles.statIcon}>🕐</span>
          <div className={styles.statContent}>
            <span className={styles.statValueSmall}>
              {data?.lastRunTime ? formatDate(data.lastRunTime) : 'Never'}
            </span>
            <span className={styles.statLabel}>Last Run</span>
          </div>
        </div>
      </section>

      <section className={styles.platformsContainer}>
        <h2 className={styles.sectionTitle}>Platform Status</h2>
        <div className={styles.platformsList}>
          {data?.platforms.map((platform) => (
            <div
              key={platform.platform}
              className={`glass-card ${styles.platformCard} ${expandedPlatform === platform.platform ? styles.expanded : ''
                }`}
            >
              <div
                className={styles.platformHeader}
                onClick={() =>
                  setExpandedPlatform(
                    expandedPlatform === platform.platform
                      ? null
                      : platform.platform
                  )
                }
              >
                <div className={styles.platformInfo}>
                  <span className={styles.platformIcon}>
                    {platformIcons[platform.platform.toLowerCase()] || '🌐'}
                  </span>
                  <div className={styles.platformDetails}>
                    <h3 className={styles.platformName}>
                      {platform.platform.charAt(0).toUpperCase() +
                        platform.platform.slice(1)}
                    </h3>
                    <span className={styles.platformTime}>
                      Last checked: {formatDate(platform.lastChecked)}
                    </span>
                  </div>
                </div>
                <div className={styles.platformActions}>
                  <span className={`status-badge ${platform.status}`}>
                    {statusLabels[platform.status]}
                  </span>
                  <button
                    className="btn btn-ghost"
                    onClick={(e) => {
                      e.stopPropagation();
                      checkPlatform(platform.platform.toLowerCase());
                    }}
                    disabled={checking === platform.platform.toLowerCase()}
                  >
                    {checking === platform.platform.toLowerCase() ? (
                      <span className={styles.spinner} style={{ width: 14, height: 14 }} />
                    ) : (
                      '🔄'
                    )}
                  </button>
                  <span className={styles.expandIcon}>
                    {expandedPlatform === platform.platform ? '▼' : '▶'}
                  </span>
                </div>
              </div>

              {expandedPlatform === platform.platform && (
                <div className={styles.platformExpanded}>
                  {platform.status === 'error' && platform.errorMessage && (
                    <div className={styles.errorBox}>
                      <strong>Error:</strong> {platform.errorMessage}
                    </div>
                  )}

                  {platform.breakingDetails && (
                    <div className={styles.breakingBox}>
                      <strong>Breaking Changes:</strong>
                      <p>{platform.breakingDetails}</p>
                    </div>
                  )}

                  {platform.lastHash && (
                    <div className={styles.hashInfo}>
                      <div className={styles.hashRow}>
                        <span className={styles.hashLabel}>Current Hash:</span>
                        <code className={styles.hashValue}>
                          {platform.lastHash.substring(0, 16)}...
                        </code>
                      </div>
                      {platform.previousHash && (
                        <div className={styles.hashRow}>
                          <span className={styles.hashLabel}>Previous Hash:</span>
                          <code className={styles.hashValue}>
                            {platform.previousHash.substring(0, 16)}...
                          </code>
                        </div>
                      )}
                    </div>
                  )}

                  {platform.anchorSignature && (
                    <div className={styles.signatureContainer}>
                      <h4 className={styles.signatureTitle}>Anchor Signature</h4>
                      <div className="code-block">
                        <pre>
                          {JSON.stringify(platform.anchorSignature, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
