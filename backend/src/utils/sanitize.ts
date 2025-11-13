/**
 * Data Sanitization Utilities
 * Provides comprehensive data sanitization and validation
 */

/**
 * Sanitize string input by removing potentially dangerous characters
 */
export function sanitizeString(input: string | null | undefined): string | null {
  if (!input) return null;

  // Remove null bytes, control characters, and trim
  return input
    .replace(/\0/g, "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .trim()
    .slice(0, 10000); // Limit length to prevent DOS
}

/**
 * Sanitize HTML to plain text (remove tags)
 */
export function sanitizeHtml(input: string | null | undefined): string | null {
  if (!input) return null;

  // Remove HTML tags
  const withoutTags = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");

  return sanitizeString(withoutTags);
}

/**
 * Sanitize URL to ensure it's valid and safe
 */
export function sanitizeUrl(input: string | null | undefined): string | null {
  if (!input) return null;

  try {
    const url = new URL(input);

    // Only allow http, https, and github schemes
    if (!["http:", "https:", "git:"].includes(url.protocol)) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

/**
 * Sanitize GitHub repository name
 */
export function sanitizeRepoName(input: string | null | undefined): string | null {
  if (!input) return null;

  // GitHub repo names can only contain alphanumeric, dash, underscore, and period
  const sanitized = input
    .trim()
    .replace(/[^a-zA-Z0-9\-_.\/]/g, "")
    .slice(0, 255);

  // Must match owner/repo format
  if (!/^[a-zA-Z0-9\-_.]+\/[a-zA-Z0-9\-_.]+$/.test(sanitized)) {
    return null;
  }

  return sanitized;
}

/**
 * Sanitize topic name
 */
export function sanitizeTopicName(input: string | null | undefined): string | null {
  if (!input) return null;

  // GitHub topics are lowercase alphanumeric with dashes
  const sanitized = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\-]/g, "")
    .slice(0, 50);

  if (sanitized.length === 0) return null;

  return sanitized;
}

/**
 * Sanitize integer
 */
export function sanitizeInt(
  input: string | number | null | undefined,
  options?: { min?: number; max?: number; default?: number }
): number {
  const { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, default: defaultValue = 0 } = options || {};

  if (input === null || input === undefined) return defaultValue;

  const num = typeof input === "string" ? parseInt(input, 10) : input;

  if (isNaN(num) || !isFinite(num)) return defaultValue;

  return Math.max(min, Math.min(max, num));
}

/**
 * Sanitize float
 */
export function sanitizeFloat(
  input: string | number | null | undefined,
  options?: { min?: number; max?: number; default?: number }
): number {
  const { min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER, default: defaultValue = 0 } = options || {};

  if (input === null || input === undefined) return defaultValue;

  const num = typeof input === "string" ? parseFloat(input) : input;

  if (isNaN(num) || !isFinite(num)) return defaultValue;

  return Math.max(min, Math.min(max, num));
}

/**
 * Sanitize boolean
 */
export function sanitizeBoolean(input: any): boolean {
  if (typeof input === "boolean") return input;
  if (typeof input === "string") {
    return input.toLowerCase() === "true" || input === "1";
  }
  if (typeof input === "number") {
    return input !== 0;
  }
  return false;
}

/**
 * Sanitize enum value
 */
export function sanitizeEnum<T extends string>(
  input: string | null | undefined,
  allowedValues: readonly T[],
  defaultValue: T
): T {
  if (!input) return defaultValue;

  const sanitized = input.trim().toLowerCase();

  if (allowedValues.includes(sanitized as T)) {
    return sanitized as T;
  }

  return defaultValue;
}

/**
 * Sanitize array of strings
 */
export function sanitizeStringArray(input: any): string[] {
  if (!Array.isArray(input)) return [];

  return input
    .filter((item) => typeof item === "string")
    .map((item) => sanitizeString(item))
    .filter((item): item is string => item !== null)
    .slice(0, 100); // Limit array size
}

/**
 * Sanitize JSON object
 */
export function sanitizeJson(input: any): any {
  if (input === null || input === undefined) return null;

  // If string, try to parse
  if (typeof input === "string") {
    try {
      input = JSON.parse(input);
    } catch {
      return null;
    }
  }

  // Recursively sanitize object
  if (typeof input === "object" && !Array.isArray(input)) {
    const sanitized: any = {};

    for (const [key, value] of Object.entries(input)) {
      const sanitizedKey = sanitizeString(key);
      if (!sanitizedKey) continue;

      if (typeof value === "string") {
        sanitized[sanitizedKey] = sanitizeString(value);
      } else if (typeof value === "number") {
        sanitized[sanitizedKey] = sanitizeFloat(value);
      } else if (typeof value === "boolean") {
        sanitized[sanitizedKey] = value;
      } else if (value === null) {
        sanitized[sanitizedKey] = null;
      } else if (Array.isArray(value)) {
        sanitized[sanitizedKey] = sanitizeStringArray(value);
      } else if (typeof value === "object") {
        sanitized[sanitizedKey] = sanitizeJson(value);
      }
    }

    return sanitized;
  }

  return null;
}

/**
 * Sanitize repository data from GitHub API
 */
export function sanitizeRepository(repo: any): any {
  return {
    id: sanitizeString(repo.id?.toString()),
    githubId: sanitizeString(repo.githubId || repo.nodeId),
    nameWithOwner: sanitizeRepoName(repo.nameWithOwner),
    name: sanitizeString(repo.name),
    ownerLogin: sanitizeString(repo.ownerLogin || repo.owner?.login),
    description: sanitizeHtml(repo.description),
    isPrivate: sanitizeBoolean(repo.isPrivate),
    isFork: sanitizeBoolean(repo.isFork),
    isArchived: sanitizeBoolean(repo.isArchived),
    stargazerCount: sanitizeInt(repo.stargazerCount, { min: 0, default: 0 }),
    watcherCount: sanitizeInt(repo.watcherCount, { min: 0, default: 0 }),
    forkCount: sanitizeInt(repo.forkCount, { min: 0, default: 0 }),
    openIssuesCount: sanitizeInt(repo.openIssuesCount, { min: 0, default: 0 }),
    primaryLanguage: sanitizeString(repo.primaryLanguage),
    languages: sanitizeJson(repo.languages),
    topics: sanitizeStringArray(repo.topics),
    htmlUrl: sanitizeUrl(repo.htmlUrl || repo.url),
    apiUrl: sanitizeUrl(repo.apiUrl),
    cloneUrl: sanitizeUrl(repo.cloneUrl),
    homepageUrl: sanitizeUrl(repo.homepageUrl),
    createdAt: sanitizeString(repo.createdAt),
    updatedAt: sanitizeString(repo.updatedAt),
    pushedAt: sanitizeString(repo.pushedAt),
    trendingScore: sanitizeFloat(repo.trendingScore, { min: 0, default: 0 }),
    velocityScore: sanitizeFloat(repo.velocityScore, { min: 0, default: 0 }),
    qualityScore: sanitizeFloat(repo.qualityScore, { min: 0, default: 0 }),
  };
}

/**
 * Sanitize topic data
 */
export function sanitizeTopic(topic: any): any {
  return {
    id: sanitizeString(topic.id),
    name: sanitizeTopicName(topic.name),
    displayName: sanitizeString(topic.displayName),
    description: sanitizeHtml(topic.description),
    repoCount: sanitizeInt(topic.repoCount, { min: 0, default: 0 }),
    trendingScore: sanitizeFloat(topic.trendingScore, { min: 0, default: 0 }),
  };
}

/**
 * Sanitize user profile data
 */
export function sanitizeUserProfile(user: any): any {
  return {
    id: sanitizeString(user.id),
    email: sanitizeString(user.email),
    name: sanitizeString(user.name),
    image: sanitizeUrl(user.image),
    githubId: sanitizeString(user.githubId),
    githubLogin: sanitizeString(user.githubLogin),
    bio: sanitizeHtml(user.bio),
    company: sanitizeString(user.company),
    location: sanitizeString(user.location),
    blog: sanitizeUrl(user.blog),
    twitterUsername: sanitizeString(user.twitterUsername),
    publicRepos: sanitizeInt(user.publicRepos, { min: 0, default: 0 }),
    publicGists: sanitizeInt(user.publicGists, { min: 0, default: 0 }),
    followers: sanitizeInt(user.followers, { min: 0, default: 0 }),
    following: sanitizeInt(user.following, { min: 0, default: 0 }),
    lastSyncedAt: sanitizeString(user.lastSyncedAt),
  };
}

/**
 * Rate limit key sanitization (for preventing DOS)
 */
export function sanitizeRateLimitKey(identifier: string): string {
  return sanitizeString(identifier)?.replace(/[^a-zA-Z0-9\-_]/g, "_").slice(0, 100) || "unknown";
}
