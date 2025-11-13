/**
 * Auto-login hook
 * Automatically logs in the user using GitHub token from environment
 * This is for development/testing purposes only
 */

import { useEffect, useRef } from "react";
import { api } from "@/lib/api";
import * as SecureStore from "expo-secure-store";
import { useQueryClient } from "@tanstack/react-query";
import { useSession } from "./useSession";

const STORAGE_KEY = "dev-auto-login-completed";

export function useAutoLogin() {
  const queryClient = useQueryClient();
  const { data: session, refetch: refetchSession } = useSession();
  const attemptedRef = useRef(false);

  useEffect(() => {
    // Only attempt once per app session
    if (attemptedRef.current) return;
    attemptedRef.current = true;

    // If already logged in, skip
    if (session) {
      console.log("[AutoLogin] User already logged in, skipping auto-login");
      return;
    }

    async function attemptAutoLogin() {
      try {
        // Check if we've already attempted auto-login in storage
        const completed = await SecureStore.getItemAsync(STORAGE_KEY);
        if (completed === "true") {
          console.log("[AutoLogin] Auto-login already completed in this session");
          return;
        }

        console.log("[AutoLogin] Attempting auto-login with GitHub token...");

        // Call the auto-login endpoint
        const response = await api.post<{
          success: boolean;
          user: any;
          session: { token: string; expiresAt: string };
        }>(
          "/api/dev-auth/auto-login",
          {}
        );

        if (response.success && response.session) {
          console.log("[AutoLogin] Auto-login successful, storing session...");

          // Store the session token in the auth storage
          // This matches how Better Auth stores sessions in Expo
          const projectId = process.env.EXPO_PUBLIC_VIBECODE_PROJECT_ID || "vibecode";
          const sessionKey = `${projectId}.session-token`;

          await SecureStore.setItemAsync(sessionKey, response.session.token);

          // Mark auto-login as completed
          await SecureStore.setItemAsync(STORAGE_KEY, "true");

          console.log("[AutoLogin] Session stored, refreshing session data...");

          // Refetch session to update UI
          await refetchSession();

          // Refetch all queries to update UI with user data
          queryClient.invalidateQueries();

          console.log("✅ [AutoLogin] Auto-login complete!");
        } else {
          console.error("[AutoLogin] Auto-login failed:", response);
        }
      } catch (error: any) {
        // Silently handle auth errors (invalid token) - don't spam console with errors
        if (error?.message?.includes("401") || error?.message?.includes("authentication")) {
          console.log("[AutoLogin] Skipping auto-login - GitHub token not configured or invalid");
        } else {
          console.log("[AutoLogin] Auto-login unavailable:", error?.message || "Unknown error");
        }
        // Don't mark as completed so it can retry on next app load
      }
    }

    // Small delay to ensure app is fully initialized
    const timer = setTimeout(() => {
      attemptAutoLogin();
    }, 500);

    return () => clearTimeout(timer);
  }, [session, queryClient, refetchSession]);
}
