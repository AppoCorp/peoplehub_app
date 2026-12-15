'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import ApiService, { ApprovalSummary, UserSession } from '../services/api';

const CACHE_KEY = 'ph_cache_approvals_summary';
// Every 5 minutes while the app is visible (it was every minute in every open app, visible or not); right away
// when the app comes back to the front, at most once a minute. refresh() called by a screen (e.g. after an
// approval) always runs at once.
const REFRESH_EVERY_MS = 5 * 60_000;
const MIN_GAP_MS = 60_000;

// What is waiting for this person to approve (My Team). The server decides who sees it; the cached copy
// only makes the tab appear straight away on the next visit.
export function useApprovals(session: UserSession) {
  const [summary, setSummary] = useState<ApprovalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const alive = useRef(true);
  const lastRefresh = useRef(0);

  const refresh = useCallback(async () => {
    lastRefresh.current = Date.now();
    try {
      const data = await ApiService.getApprovalSummary(session.baseUrl, session.token);
      if (!alive.current) return;
      setSummary(data);
      setFailed(false);
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch (err) {
      console.warn('Could not load approvals:', err);
      if (alive.current) setFailed(true);
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [session.baseUrl, session.token]);

  useEffect(() => {
    alive.current = true;

    // Show the last known answer first, then ask the server
    void (async () => {
      await Promise.resolve();
      try {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached && alive.current) setSummary(JSON.parse(cached));
      } catch {
        // an unreadable cache is just ignored
      }
      void refresh();
    })();

    const refreshIfDue = (minGap: number) => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastRefresh.current < minGap) return;
      void refresh();
    };
    const timer = setInterval(() => refreshIfDue(REFRESH_EVERY_MS - 1000), REFRESH_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshIfDue(MIN_GAP_MS);
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      alive.current = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refresh]);

  return { summary, loading, failed, refresh, canApprove: !!summary?.can_approve, total: summary?.total ?? 0 };
}
