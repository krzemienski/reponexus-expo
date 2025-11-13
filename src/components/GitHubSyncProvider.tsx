/**
 * GitHub Sync Provider
 * Wraps the app and automatically syncs GitHub data when user is authenticated
 * Also handles auto-login for development
 */

import React, { useEffect } from 'react';
import { useSession } from '@/lib/useSession';
import { useGitHubSync } from '@/hooks/useGitHubSync';
import { useAutoLogin } from '@/lib/useAutoLogin';

interface GitHubSyncProviderProps {
  children: React.ReactNode;
}

export function GitHubSyncProvider({ children }: GitHubSyncProviderProps) {
  const { data: session } = useSession();
  const isAuthenticated = !!session?.user;

  // Auto-login for development/testing
  useAutoLogin();

  // Auto-sync GitHub data when authenticated
  const { error, lastSyncedAt } = useGitHubSync(isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      console.log('[GitHubSyncProvider] User authenticated, sync will begin');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (error) {
      // Log sync errors without breaking the UI
      console.log('[GitHubSyncProvider] Sync error:', error);
    }
  }, [error]);

  useEffect(() => {
    if (lastSyncedAt) {
      console.log('[GitHubSyncProvider] Last synced at:', lastSyncedAt);
    }
  }, [lastSyncedAt]);

  return <>{children}</>;
}
