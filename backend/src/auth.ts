import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { env } from "./env";
import { db } from "./db";

// ============================================
// Better Auth Configuration
// ============================================
// Better Auth handles all authentication flows for the application
// Endpoints are automatically mounted at /api/auth/* in index.ts
//
// Available endpoints:
//   - POST /api/auth/sign-up/email       - Sign up with email/password
//   - POST /api/auth/sign-in/email       - Sign in with email/password
//   - GET  /api/auth/sign-in/github      - Sign in with GitHub OAuth
//   - POST /api/auth/sign-out            - Sign out current session
//   - GET  /api/auth/session             - Get current session
//   - And many more... (see Better Auth docs)
//
// This configuration includes:
//   - Prisma adapter for SQLite database
//   - Expo plugin for React Native support
//   - Email/password authentication
//   - GitHub OAuth authentication
//   - Trusted origins for CORS

console.log("🔐 [Auth] Initializing Better Auth...");

const authConfig: any = {
  database: prismaAdapter(db, {
    provider: "sqlite",
  }),
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BACKEND_URL, // Server base URL without path
  basePath: "/api/auth", // Path where auth routes are mounted in Hono
  plugins: [expo()],
  trustedOrigins: [
    "vibecode://", // Expo app scheme (IMPORTANT: Update if you change app.json scheme)
    "vibecode://*", // Allow all paths within the app
    "http://localhost:3000",
    env.BACKEND_URL,
  ],
  // Configure cookies for mobile OAuth to work properly
  advanced: {
    defaultCookieAttributes: {
      sameSite: "none" as const,
      secure: true,
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    github: env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET ? {
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      // Request GitHub scopes for reading user data and starring repos
      scope: ["read:user", "user:email", "public_repo"],
    } : undefined,
  },
};

// Remove undefined social providers
if (!authConfig.socialProviders?.github) {
  delete authConfig.socialProviders;
  console.log("⚠️  [Auth] GitHub OAuth not configured (missing CLIENT_ID/SECRET)");
} else {
  console.log("✅ [Auth] GitHub OAuth configured");
}

export const auth = betterAuth(authConfig);

console.log("✅ [Auth] Better Auth initialized");
console.log(`🔗 [Auth] Base URL: ${env.BACKEND_URL}`);
console.log(`🌐 [Auth] Trusted origins: ${auth.options.trustedOrigins?.join(", ")}`);
