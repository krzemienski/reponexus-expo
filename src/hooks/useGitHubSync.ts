/**
 * GitHub Data Sync Hook
 * Automatically syncs user's GitHub data (starred repos) when they're authenticated
 * Topics are extracted from starred repos for recommendation purposes only
 */

import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '@/lib/api';

interface SyncStatus {
  isSyncing: boolean;
  lastSyncedAt: Date | null;
  error: string | null;
}

/**
 * Hook to automatically sync GitHub data when user is authenticated
 * Fetches user's starred repos and extracts topics for recommendation purposes only.
 * Users must manually follow topics through the app UI.
 */
export function useGitHubSync(isAuthenticated: boolean) {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isSyncing: false,
    lastSyncedAt: null,
    error: null,
  });

  // Check if we need to sync (only sync once per session or every 6 hours)
  const shouldSync = isAuthenticated && (!syncStatus.lastSyncedAt ||
    (new Date().getTime() - syncStatus.lastSyncedAt.getTime()) > 6 * 60 * 60 * 1000);

  // Sync mutation
  const syncMutation = useMutation({
    mutationFn: async () => {
      console.log('[GitHubSync] Starting GitHub data sync...');

      try {
        // Step 1: Sync GitHub profile
        console.log('[GitHubSync] Step 1: Syncing GitHub profile...');
        await api.post('/api/user/sync-github');

        // Step 2: Sync starred repos (non-blocking - let it run in background)
        console.log('[GitHubSync] Step 2: Starting starred repositories sync in background...');
        // Fire and forget - don't wait for completion as it can take very long with 1000s of repos
        api.post<{ success: boolean; syncedCount: number; totalFromGitHub: number }>('/api/user/sync-starred-repos')
          .then(result => {
            console.log(`[GitHubSync] Background sync completed: ${result.syncedCount} starred repositories`);
          })
          .catch(error => {
            console.log('[GitHubSync] Background sync failed (non-critical):', error);
          });

        // Step 3: Trigger recommendation regeneration
        console.log('[GitHubSync] Step 3: Generating personalized recommendations...');
        await api.get('/api/recommendations/topics?regenerate=true&limit=30');

        console.log('[GitHubSync] Quick sync completed successfully (background sync continues)');
        return { success: true, syncedCount: 0, totalFromGitHub: 0 };
      } catch (error) {
        console.log('[GitHubSync] Sync error:', error);
        throw error;
      }
    },
    onSuccess: () => {
      setSyncStatus({
        isSyncing: false,
        lastSyncedAt: new Date(),
        error: null,
      });
    },
    onError: (error: any) => {
      console.log('[GitHubSync] Sync failed:', error);
      setSyncStatus({
        isSyncing: false,
        lastSyncedAt: null,
        error: error?.message || 'Failed to sync GitHub data',
      });
    },
  });

  // Auto-sync on mount if authenticated and needed
  useEffect(() => {
    if (shouldSync && !syncMutation.isPending) {
      setSyncStatus(prev => ({ ...prev, isSyncing: true }));
      syncMutation.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]); // Only run when auth state changes

  return {
    ...syncStatus,
    manualSync: () => {
      if (!syncMutation.isPending) {
        setSyncStatus(prev => ({ ...prev, isSyncing: true }));
        syncMutation.mutate();
      }
    },
  };
}
