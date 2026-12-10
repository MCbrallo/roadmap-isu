'use client';

/**
 * Lightweight analytics tracker using localStorage.
 * Records actual page views, sessions, and timestamps.
 * NO fabricated data — only records real user interactions.
 */

export interface PageView {
    path: string;
    timestamp: string;
    sessionId: string;
}

export interface AnalyticsData {
    pageViews: PageView[];
    sessions: { id: string; startedAt: string; lastActiveAt: string }[];
}

const STORAGE_KEY = 'ais_analytics';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 min

function getStoredData(): AnalyticsData {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch {}
    return { pageViews: [], sessions: [] };
}

function saveData(data: AnalyticsData): void {
    try {
        // Keep only last 30 days of data to avoid storage bloat
        const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        data.pageViews = data.pageViews.filter(pv => pv.timestamp > cutoff);
        data.sessions = data.sessions.filter(s => s.startedAt > cutoff);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
}

function getOrCreateSessionId(): string {
    const now = Date.now();
    const data = getStoredData();
    const lastSession = data.sessions[data.sessions.length - 1];

    if (lastSession) {
        const lastActive = new Date(lastSession.lastActiveAt).getTime();
        if (now - lastActive < SESSION_TIMEOUT_MS) {
            // Update last active time
            lastSession.lastActiveAt = new Date(now).toISOString();
            saveData(data);
            return lastSession.id;
        }
    }

    // Create new session
    const newSession = {
        id: `s_${now}_${Math.random().toString(36).slice(2, 8)}`,
        startedAt: new Date(now).toISOString(),
        lastActiveAt: new Date(now).toISOString(),
    };
    data.sessions.push(newSession);
    saveData(data);
    return newSession.id;
}

/** Record a page view. Call this from components on mount. */
export function trackPageView(path: string): void {
    const data = getStoredData();
    const sessionId = getOrCreateSessionId();
    data.pageViews.push({
        path,
        timestamp: new Date().toISOString(),
        sessionId,
    });
    saveData(data);
}

/** Get analytics summary for admin dashboard */
export function getAnalyticsSummary() {
    const data = getStoredData();
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const todayViews = data.pageViews.filter(pv => pv.timestamp >= todayStart);
    const weekViews = data.pageViews.filter(pv => pv.timestamp >= weekAgo);
    const monthViews = data.pageViews.filter(pv => pv.timestamp >= monthAgo);

    const todaySessions = new Set(todayViews.map(pv => pv.sessionId)).size;
    const weekSessions = new Set(weekViews.map(pv => pv.sessionId)).size;
    const monthSessions = new Set(monthViews.map(pv => pv.sessionId)).size;

    // Page view counts
    const pageCounts: Record<string, number> = {};
    for (const pv of data.pageViews) {
        const page = pv.path.split('?')[0]; // strip query params
        pageCounts[page] = (pageCounts[page] || 0) + 1;
    }
    const topPages = Object.entries(pageCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([path, views]) => ({ path, views }));

    return {
        totalPageViews: data.pageViews.length,
        totalSessions: data.sessions.length,
        today: { views: todayViews.length, sessions: todaySessions },
        week: { views: weekViews.length, sessions: weekSessions },
        month: { views: monthViews.length, sessions: monthSessions },
        topPages,
    };
}
