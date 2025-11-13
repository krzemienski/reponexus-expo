import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { serveStatic } from "@hono/node-server/serve-static";

import { auth } from "./auth";
import { env } from "./env";
import { uploadRouter } from "./routes/upload";
import { sampleRouter } from "./routes/sample";
import { repositoryRouter } from "./routes/repositories";
import { topicsRouter } from "./routes/topics";
import { userRouter } from "./routes/user";
import { recommendationsRouter } from "./routes/recommendations-routes";
import { githubBrowseRouter } from "./routes/github-browse";
import { aiRouter } from "./routes/ai";
import { devAuthRouter } from "./routes/dev-auth";
import customViewsRouter from "./routes/custom-views";
import { type AppType } from "./types";
import { scheduler } from "./services/scheduler";

// AppType context adds user and session to the context, will be null if the user or session is null
const app = new Hono<AppType>();

console.log("🔧 Initializing Hono application...");
app.use("*", logger());
app.use("/*", cors());

// Log API key configuration status
const githubTokenConfigured = !!(process.env.GITHUB_TOKEN || process.env.EXPO_PUBLIC_GITHUB_TOKEN);
const anthropicKeyConfigured = !!(process.env.ANTHROPIC_API_KEY || process.env.EXPO_PUBLIC_VIBECODE_ANTHROPIC_API_KEY);

console.log(`🔑 GitHub Token: ${githubTokenConfigured ? "✅ Configured" : "⚠️  Not configured (will hit rate limits)"}`);
console.log(`🤖 Anthropic API Key: ${anthropicKeyConfigured ? "✅ Configured" : "⚠️  Not configured (AI features disabled)"}`);

// Better Auth handler
// Mount using .use() to catch all HTTP methods and nested paths
console.log("🔐 Mounting Better Auth handler at /api/auth with .use()");
app.use("/api/auth/*", (c) => {
  console.log(`🔐 [Better Auth] Handling ${c.req.method} ${c.req.path}`);
  return auth.handler(c.req.raw);
});

/** Authentication middleware
 * Extracts session from request headers and attaches user/session to context
 * All routes can access c.get("user") and c.get("session")
 * Skip for /api/auth and /api/dev-auth routes
 */
app.use("*", async (c, next) => {
  // Skip auth middleware for Better Auth and dev-auth routes
  if (c.req.path.startsWith("/api/auth") || c.req.path.startsWith("/api/dev-auth")) {
    return next();
  }

  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  c.set("user", session?.user ?? null); // type: typeof auth.$Infer.Session.user | null
  c.set("session", session?.session ?? null); // type: typeof auth.$Infer.Session.session | null
  return next();
});

// Serve uploaded images statically
// Files in uploads/ directory are accessible at /uploads/* URLs
console.log("📁 Serving static files from uploads/ directory");
app.use("/uploads/*", serveStatic({ root: "./" }));

// Mount route modules
console.log("📦 Mounting repository routes at /api/repos");
app.route("/api/repos", repositoryRouter);

console.log("🏷️  Mounting topics routes at /api/topics");
app.route("/api/topics", topicsRouter);

console.log("👤 Mounting user routes at /api/user");
app.route("/api/user", userRouter);

console.log("📤 Mounting upload routes at /api/upload");
app.route("/api/upload", uploadRouter);

console.log("📝 Mounting sample routes at /api/sample");
app.route("/api/sample", sampleRouter);

console.log("🎯 Mounting recommendations routes at /api/recommendations");
app.route("/api/recommendations", recommendationsRouter);

console.log("🔍 Mounting GitHub browse routes at /api/github-browse");
app.route("/api/github-browse", githubBrowseRouter);

console.log("🤖 Mounting AI routes at /api/ai");
app.route("/api/ai", aiRouter);

console.log("🔧 Mounting dev-auth routes at /api/dev-auth");
app.route("/api/dev-auth", devAuthRouter);

console.log("👁️  Mounting custom views routes at /api/custom-views");
app.route("/api/custom-views", customViewsRouter);

// Health check endpoint
// Used by load balancers and monitoring tools to verify service is running
app.get("/health", (c) => {
  console.log("💚 Health check requested");
  return c.json({ status: "ok" });
});

// API Documentation / Root endpoint
app.get("/", (c) => {
  return c.html(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Topic Nexus API</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #000;
      color: #fff;
      padding: 2rem;
      line-height: 1.6;
    }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #7c0051; font-size: 2.5rem; margin-bottom: 0.5rem; }
    h2 { color: #7c0051; font-size: 1.8rem; margin: 2rem 0 1rem; border-bottom: 2px solid #242424; padding-bottom: 0.5rem; }
    h3 { color: #a4a4a4; font-size: 1.2rem; margin: 1.5rem 0 0.5rem; }
    .subtitle { color: #a4a4a4; font-size: 1.1rem; margin-bottom: 2rem; }
    .status { display: inline-block; background: #0f7c3f; color: #fff; padding: 0.3rem 0.8rem; border-radius: 0.25rem; font-size: 0.9rem; font-weight: bold; }
    .endpoint {
      background: #0a0a0f;
      border: 1px solid #242424;
      border-radius: 0.5rem;
      padding: 1rem;
      margin: 0.5rem 0;
      cursor: pointer;
      transition: border-color 0.2s;
    }
    .endpoint:hover { border-color: #7c0051; }
    .method {
      display: inline-block;
      padding: 0.2rem 0.6rem;
      border-radius: 0.25rem;
      font-weight: bold;
      font-size: 0.85rem;
      margin-right: 0.5rem;
    }
    .get { background: #0f7c3f; color: #fff; }
    .post { background: #7c0051; color: #fff; }
    .endpoint-path { color: #71f426; font-family: 'Courier New', monospace; }
    .description { color: #a4a4a4; margin-top: 0.5rem; font-size: 0.9rem; }
    .auth-required { color: #ff6b6b; font-size: 0.85rem; margin-top: 0.3rem; }
    .test-btn {
      background: #7c0051;
      color: #fff;
      border: none;
      padding: 0.5rem 1rem;
      border-radius: 0.25rem;
      cursor: pointer;
      margin-top: 0.5rem;
      font-size: 0.9rem;
    }
    .test-btn:hover { background: #9c0061; }
    .result {
      background: #000;
      border: 1px solid #242424;
      border-radius: 0.25rem;
      padding: 0.8rem;
      margin-top: 0.5rem;
      font-family: 'Courier New', monospace;
      font-size: 0.85rem;
      max-height: 300px;
      overflow: auto;
      display: none;
    }
    .result.show { display: block; }
    a { color: #7c0051; text-decoration: none; }
    a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔥 Topic Nexus API</h1>
    <p class="subtitle">GitHub Topic Discovery Platform REST API</p>
    <p><span class="status">✅ OPERATIONAL</span></p>

    <h2>🚀 Quick Test Endpoints</h2>

    <div class="endpoint" onclick="testEndpoint('/health', 'health-result')">
      <span class="method get">GET</span>
      <span class="endpoint-path">/health</span>
      <p class="description">Health check endpoint - Returns system status</p>
      <button class="test-btn">Test Endpoint</button>
      <div id="health-result" class="result"></div>
    </div>

    <div class="endpoint" onclick="testEndpoint('/api/topics/trending?timeframe=daily&limit=5', 'trending-result')">
      <span class="method get">GET</span>
      <span class="endpoint-path">/api/topics/trending</span>
      <p class="description">Get trending GitHub topics with real-time data</p>
      <button class="test-btn">Test Endpoint</button>
      <div id="trending-result" class="result"></div>
    </div>

    <div class="endpoint" onclick="testEndpoint('/api/topics/search?q=react&limit=3', 'search-result')">
      <span class="method get">GET</span>
      <span class="endpoint-path">/api/topics/search?q=react</span>
      <p class="description">Search for topics by name</p>
      <button class="test-btn">Test Endpoint</button>
      <div id="search-result" class="result"></div>
    </div>

    <div class="endpoint" onclick="testEndpoint('/api/topics/react/repositories?limit=3&sort=stars', 'repos-result')">
      <span class="method get">GET</span>
      <span class="endpoint-path">/api/topics/:name/repositories</span>
      <p class="description">Get repositories for a specific topic</p>
      <button class="test-btn">Test Endpoint</button>
      <div id="repos-result" class="result"></div>
    </div>

    <h2>📚 Documentation</h2>
    <p>Complete API documentation available in the repository:</p>
    <ul style="margin-left: 2rem; color: #a4a4a4;">
      <li><a href="https://github.com/your-repo/SYSTEM_DOCUMENTATION.md" target="_blank">System Documentation</a> - Complete technical reference</li>
      <li><a href="https://github.com/your-repo/README.md" target="_blank">README</a> - User guide and setup instructions</li>
    </ul>

    <h2>🔑 Authentication Endpoints</h2>
    <div class="endpoint">
      <span class="method post">POST</span>
      <span class="endpoint-path">/api/auth/sign-in/email</span>
      <p class="description">Sign in with email and password</p>
    </div>

    <div class="endpoint">
      <span class="method get">GET</span>
      <span class="endpoint-path">/api/auth/sign-in/github</span>
      <p class="description">Sign in with GitHub OAuth (redirects to GitHub)</p>
    </div>

    <h2>📱 Mobile App</h2>
    <p style="color: #a4a4a4;">This API powers the <strong>Topic Nexus</strong> mobile app built with React Native and Expo.</p>
    <p style="color: #a4a4a4; margin-top: 0.5rem;">Open the Vibecode mobile app to interact with the full application experience.</p>

    <h2>🛠️ Technology Stack</h2>
    <ul style="margin-left: 2rem; color: #a4a4a4;">
      <li><strong>Runtime:</strong> Bun 1.0+</li>
      <li><strong>Framework:</strong> Hono (lightweight web framework)</li>
      <li><strong>Database:</strong> SQLite with Prisma ORM</li>
      <li><strong>Authentication:</strong> Better Auth with GitHub OAuth</li>
      <li><strong>Validation:</strong> Zod schemas</li>
    </ul>
  </div>

  <script>
    async function testEndpoint(path, resultId) {
      event.stopPropagation();
      const resultEl = document.getElementById(resultId);
      resultEl.textContent = 'Loading...';
      resultEl.classList.add('show');

      try {
        const response = await fetch(path);
        const data = await response.json();
        resultEl.textContent = JSON.stringify(data, null, 2);
      } catch (error) {
        resultEl.textContent = 'Error: ' + error.message;
      }
    }
  </script>
</body>
</html>
  `);
});

// Start the server
console.log("⚙️  Starting server...");
serve({ fetch: app.fetch, port: Number(env.PORT) }, () => {
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log(`📍 Environment: ${env.NODE_ENV}`);
  console.log(`🚀 Server is running on port ${env.PORT}`);
  console.log(`🔗 Base URL: http://localhost:${env.PORT}`);
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("\n📚 Available endpoints:");
  console.log("  🔐 Auth:        /api/auth/*");
  console.log("  🏷️  Topics:      GET /api/topics/trending");
  console.log("                 GET /api/topics/search");
  console.log("                 GET /api/topics/:name");
  console.log("                 GET /api/topics/:name/repositories");
  console.log("                 POST /api/topics/:name/follow");
  console.log("  📦 Repos:       GET /api/repos/trending");
  console.log("                 GET /api/repos/search");
  console.log("                 GET /api/repos/:id");
  console.log("                 POST /api/repos/:id/star");
  console.log("  👤 User:        GET /api/user/profile");
  console.log("                 GET /api/user/followed-topics");
  console.log("                 GET /api/user/starred-repos");
  console.log("                 GET /api/user/highlights");
  console.log("                 POST /api/user/sync-github");
  console.log("  🎯 Recommendations: GET /api/recommendations/topics");
  console.log("  🔍 GitHub Browse:");
  console.log("                 GET /api/github-browse/topics/popular");
  console.log("                 GET /api/github-browse/topics/search");
  console.log("                 GET /api/github-browse/topics/:name/metadata");
  console.log("                 GET /api/github-browse/topics/:name/repositories-enhanced");
  console.log("                 GET /api/github-browse/starred/paginated");
  console.log("                 GET /api/github-browse/starred/by-topic");
  console.log("  🤖 AI:          POST /api/ai/chat");
  console.log("                 POST /api/ai/summarize-repo");
  console.log("                 POST /api/ai/explain-trend");
  console.log("                 POST /api/ai/smart-search");
  console.log("  📤 Upload:      POST /api/upload/image");
  console.log("  📝 Sample:      GET/POST /api/sample");
  console.log("  💚 Health:      GET /health");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

  // Start the scheduler for hourly trending updates
  scheduler.start();
});
