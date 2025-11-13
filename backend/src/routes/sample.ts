import { Hono } from "hono";
import { type AppType } from "../types";

// Sample routes demonstrating common patterns
const sampleRouter = new Hono<AppType>();

// GET /api/sample - Public endpoint
sampleRouter.get("/", (c) => {
  console.log("📝 [Sample] Public GET request received");
  return c.json({ message: "Hello, world!" });
});

// GET /api/sample/protected - Protected endpoint
sampleRouter.get("/protected", (c) => {
  const user = c.get("user");
  console.log("🔒 [Sample] Protected GET request received");

  if (!user) {
    console.log("❌ [Sample] Unauthorized access attempt - no user session");
    return c.json({ message: "Unauthorized" }, 401);
  }

  console.log(`✅ [Sample] Authorized access by user: ${user.email || user.id}`);
  return c.json({ message: "Hello, world!" });
});

// POST /api/sample - Sample POST with validation
sampleRouter.post("/", async (c) => {
  const body = await c.req.json();
  const value = body.value;
  console.log(`📝 [Sample] POST request received with value: "${value}"`);

  if (value === "ping") {
    console.log("🏓 [Sample] Ping-pong response triggered");
    return c.json({ message: "pong" });
  }

  console.log("📤 [Sample] Returning default response");
  return c.json({ message: "Hello, world!" });
});

export { sampleRouter };
