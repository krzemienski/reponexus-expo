// contracts.ts
// Shared API contracts (schemas and types) used by both the server and the app.
// Import in the app as: `import { type GetTrendingReposResponse } from "@/shared/contracts"`
// Import in the server as: `import { getTrendingReposQuerySchema } from "@/shared/contracts"`

import { z } from "zod";

// =============================================================================
// REPOSITORY CONTRACTS
// =============================================================================

export const repositorySchema = z.object({
  id: z.string(),
  githubId: z.string(),
  nameWithOwner: z.string(),
  name: z.string(),
  ownerLogin: z.string(),
  description: z.string().nullable(),
  isPrivate: z.boolean(),
  isFork: z.boolean(),
  isArchived: z.boolean(),
  stargazerCount: z.number(),
  watcherCount: z.number(),
  forkCount: z.number(),
  openIssuesCount: z.number(),
  primaryLanguage: z.string().nullable(),
  languages: z.record(z.string(), z.number()).nullable(),
  topics: z.array(z.string()).nullable(),
  htmlUrl: z.string(),
  apiUrl: z.string(),
  cloneUrl: z.string().nullable(),
  homepageUrl: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  pushedAt: z.string().nullable(),
  trendingScore: z.number(),
  velocityScore: z.number(),
  qualityScore: z.number(),
});

export type Repository = z.infer<typeof repositorySchema>;

// GET /api/repos/trending
export const getTrendingReposQuerySchema = z.object({
  timeframe: z.enum(["daily", "weekly", "monthly"]).optional().default("daily"),
  language: z.string().optional(),
  limit: z.string().optional().default("30"),
});

export type GetTrendingReposQuery = z.infer<typeof getTrendingReposQuerySchema>;

export const getTrendingReposResponseSchema = z.object({
  repositories: z.array(repositorySchema),
  cached: z.boolean(),
  calculatedAt: z.string(),
});

export type GetTrendingReposResponse = z.infer<typeof getTrendingReposResponseSchema>;

// GET /api/repos/search
export const searchReposQuerySchema = z.object({
  q: z.string(),
  language: z.string().optional(),
  sort: z.enum(["stars", "forks", "updated", "trending"]).optional(),
  limit: z.string().optional().default("20"),
  offset: z.string().optional().default("0"),
});

export type SearchReposQuery = z.infer<typeof searchReposQuerySchema>;

export const searchReposResponseSchema = z.object({
  repositories: z.array(repositorySchema),
  total: z.number(),
  hasMore: z.boolean(),
});

export type SearchReposResponse = z.infer<typeof searchReposResponseSchema>;

// GET /api/repos/:id
export const getRepoDetailResponseSchema = z.object({
  repository: repositorySchema,
  analytics: z.array(z.object({
    date: z.string(),
    stars: z.number(),
    forks: z.number(),
    issues: z.number(),
    starsGrowth: z.number(),
    forksGrowth: z.number(),
  })),
  isStarred: z.boolean(),
});

export type GetRepoDetailResponse = z.infer<typeof getRepoDetailResponseSchema>;

// POST /api/repos/:id/star
export const starRepoResponseSchema = z.object({
  success: z.boolean(),
  isStarred: z.boolean(),
});

export type StarRepoResponse = z.infer<typeof starRepoResponseSchema>;

// GET /api/repos/:owner/:repo/contents/*
export const repoFileSchema = z.object({
  type: z.literal("file"),
  name: z.string(),
  path: z.string(),
  size: z.number(),
  content: z.string(),
  sha: z.string(),
  downloadUrl: z.string(),
});

export const repoDirectoryItemSchema = z.object({
  name: z.string(),
  path: z.string(),
  type: z.enum(["file", "dir"]),
  size: z.number(),
  sha: z.string(),
});

export const repoDirectorySchema = z.object({
  type: z.literal("dir"),
  items: z.array(repoDirectoryItemSchema),
});

export const repoContentsResponseSchema = z.union([repoFileSchema, repoDirectorySchema]);

export type RepoFile = z.infer<typeof repoFileSchema>;
export type RepoDirectoryItem = z.infer<typeof repoDirectoryItemSchema>;
export type RepoDirectory = z.infer<typeof repoDirectorySchema>;
export type RepoContentsResponse = z.infer<typeof repoContentsResponseSchema>;

// =============================================================================
// COLLECTION CONTRACTS
// =============================================================================

export const collectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  icon: z.string().nullable(),
  color: z.string().nullable(),
  isPublic: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  repositoryCount: z.number().optional(),
});

export type Collection = z.infer<typeof collectionSchema>;

// GET /api/collections
export const getCollectionsResponseSchema = z.object({
  collections: z.array(collectionSchema),
});

export type GetCollectionsResponse = z.infer<typeof getCollectionsResponseSchema>;

// POST /api/collections
export const createCollectionRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  icon: z.string().optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  isPublic: z.boolean().optional().default(false),
});

export type CreateCollectionRequest = z.infer<typeof createCollectionRequestSchema>;

export const createCollectionResponseSchema = z.object({
  collection: collectionSchema,
});

export type CreateCollectionResponse = z.infer<typeof createCollectionResponseSchema>;

// POST /api/collections/:id/add-repo
export const addRepoToCollectionRequestSchema = z.object({
  repositoryId: z.string(),
  note: z.string().optional(),
});

export type AddRepoToCollectionRequest = z.infer<typeof addRepoToCollectionRequestSchema>;

export const addRepoToCollectionResponseSchema = z.object({
  success: z.boolean(),
});

export type AddRepoToCollectionResponse = z.infer<typeof addRepoToCollectionResponseSchema>;

// GET /api/collections/:id/repos
export const getCollectionReposResponseSchema = z.object({
  repositories: z.array(repositorySchema.extend({
    note: z.string().nullable(),
    addedAt: z.string(),
  })),
});

export type GetCollectionReposResponse = z.infer<typeof getCollectionReposResponseSchema>;

// =============================================================================
// TOPIC CONTRACTS
// =============================================================================

export const topicSchema = z.object({
  id: z.string(),
  name: z.string(),
  displayName: z.string(),
  description: z.string().nullable(),
  repoCount: z.number(),
  trendingScore: z.number(),
});

export type Topic = z.infer<typeof topicSchema>;

// GET /api/topics/trending
export const getTrendingTopicsQuerySchema = z.object({
  timeframe: z.enum(["daily", "weekly", "monthly"]).optional().default("daily"),
  limit: z.string().optional().default("30"),
});

export type GetTrendingTopicsQuery = z.infer<typeof getTrendingTopicsQuerySchema>;

export const getTrendingTopicsResponseSchema = z.object({
  topics: z.array(topicSchema),
});

export type GetTrendingTopicsResponse = z.infer<typeof getTrendingTopicsResponseSchema>;

// GET /api/topics/search
export const searchTopicsQuerySchema = z.object({
  q: z.string().min(1),
  limit: z.string().optional().default("20"),
});

export type SearchTopicsQuery = z.infer<typeof searchTopicsQuerySchema>;

export const searchTopicsResponseSchema = z.object({
  topics: z.array(topicSchema),
});

export type SearchTopicsResponse = z.infer<typeof searchTopicsResponseSchema>;

// GET /api/topics/:name
export const getTopicDetailResponseSchema = z.object({
  topic: topicSchema,
});

export type GetTopicDetailResponse = z.infer<typeof getTopicDetailResponseSchema>;

// GET /api/topics/:name/repositories
export const getTopicRepositoriesQuerySchema = z.object({
  sort: z.enum(["stars", "forks", "updated"]).optional().default("stars"),
  limit: z.string().optional().default("20"),
  page: z.string().optional().default("1"),
});

export type GetTopicRepositoriesQuery = z.infer<typeof getTopicRepositoriesQuerySchema>;

export const getTopicRepositoriesResponseSchema = z.object({
  repositories: z.array(repositorySchema),
  total: z.number(),
  hasMore: z.boolean(),
});

export type GetTopicRepositoriesResponse = z.infer<typeof getTopicRepositoriesResponseSchema>;

// POST /api/topics/:name/follow
export const followTopicResponseSchema = z.object({
  success: z.boolean(),
  isFollowing: z.boolean(),
});

export type FollowTopicResponse = z.infer<typeof followTopicResponseSchema>;

// GET /api/user/followed-topics
export const getFollowedTopicsResponseSchema = z.object({
  topics: z.array(topicSchema),
});

export type GetFollowedTopicsResponse = z.infer<typeof getFollowedTopicsResponseSchema>;

// GET /api/user/starred-repos
export const getUserStarredReposQuerySchema = z.object({
  limit: z.string().optional().default("100"),
  page: z.string().optional().default("1"),
});

export type GetUserStarredReposQuery = z.infer<typeof getUserStarredReposQuerySchema>;

export const getUserStarredReposResponseSchema = z.object({
  repositories: z.array(repositorySchema),
  total: z.number(),
  hasMore: z.boolean(),
});

export type GetUserStarredReposResponse = z.infer<typeof getUserStarredReposResponseSchema>;

// GET /api/user/highlights
export const getUserHighlightsQuerySchema = z.object({
  timeframe: z.enum(["today", "week", "month"]).optional().default("week"),
  limit: z.string().optional().default("20"),
});

export type GetUserHighlightsQuery = z.infer<typeof getUserHighlightsQuerySchema>;

export const highlightSchema = z.object({
  type: z.enum(["new_repo", "trending_repo", "topic_activity"]),
  repository: repositorySchema,
  topic: topicSchema.optional(),
  reason: z.string(),
  score: z.number(),
  createdAt: z.string(),
});

export type Highlight = z.infer<typeof highlightSchema>;

export const getUserHighlightsResponseSchema = z.object({
  highlights: z.array(highlightSchema),
});

export type GetUserHighlightsResponse = z.infer<typeof getUserHighlightsResponseSchema>;

// GET /api/user/recommended-topics
export const getUserRecommendedTopicsQuerySchema = z.object({
  limit: z.string().optional().default("10"),
});

export type GetUserRecommendedTopicsQuery = z.infer<typeof getUserRecommendedTopicsQuerySchema>;

export const topicRecommendationSchema = z.object({
  name: z.string(),
  displayName: z.string(),
  description: z.string().nullable(),
  repoCount: z.number(),
  score: z.number(),
  reason: z.string(),
  relatedTo: z.array(z.string()),
});

export type TopicRecommendation = z.infer<typeof topicRecommendationSchema>;

export const getUserRecommendedTopicsResponseSchema = z.object({
  topics: z.array(topicSchema),
  recommendations: z.array(topicRecommendationSchema),
});

export type GetUserRecommendedTopicsResponse = z.infer<typeof getUserRecommendedTopicsResponseSchema>;

// POST /api/user/sync-starred-repos
export const syncStarredReposResponseSchema = z.object({
  success: z.boolean(),
  syncedCount: z.number(),
  totalFromGitHub: z.number(),
});

export type SyncStarredReposResponse = z.infer<typeof syncStarredReposResponseSchema>;

// =============================================================================
// USER CONTRACTS
// =============================================================================

export const userProfileSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  image: z.string().nullable(),
  githubId: z.string().nullable(),
  githubLogin: z.string().nullable(),
  bio: z.string().nullable(),
  company: z.string().nullable(),
  location: z.string().nullable(),
  blog: z.string().nullable(),
  twitterUsername: z.string().nullable(),
  publicRepos: z.number(),
  publicGists: z.number(),
  followers: z.number(),
  following: z.number(),
  lastSyncedAt: z.string().nullable(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

// GET /api/user/profile
export const getUserProfileResponseSchema = z.object({
  profile: userProfileSchema,
  stats: z.object({
    starredCount: z.number(),
    collectionsCount: z.number(),
  }),
});

export type GetUserProfileResponse = z.infer<typeof getUserProfileResponseSchema>;

// POST /api/user/sync-github
export const syncGithubResponseSchema = z.object({
  success: z.boolean(),
  profile: userProfileSchema,
});

export type SyncGithubResponse = z.infer<typeof syncGithubResponseSchema>;

// =============================================================================
// NOTIFICATION CONTRACTS
// =============================================================================

export const notificationSchema = z.object({
  id: z.string(),
  type: z.string(),
  title: z.string(),
  message: z.string(),
  data: z.record(z.string(), z.any()).nullable(),
  isRead: z.boolean(),
  createdAt: z.string(),
});

export type Notification = z.infer<typeof notificationSchema>;

// GET /api/notifications
export const getNotificationsResponseSchema = z.object({
  notifications: z.array(notificationSchema),
  unreadCount: z.number(),
});

export type GetNotificationsResponse = z.infer<typeof getNotificationsResponseSchema>;

// POST /api/notifications/:id/read
export const markNotificationReadResponseSchema = z.object({
  success: z.boolean(),
});

export type MarkNotificationReadResponse = z.infer<typeof markNotificationReadResponseSchema>;

// =============================================================================
// ANALYTICS CONTRACTS
// =============================================================================

// POST /api/analytics/track
export const trackAnalyticsRequestSchema = z.object({
  eventType: z.string(),
  eventData: z.record(z.string(), z.any()).optional(),
  repositoryId: z.string().optional(),
  topicName: z.string().optional(),
});

export type TrackAnalyticsRequest = z.infer<typeof trackAnalyticsRequestSchema>;

export const trackAnalyticsResponseSchema = z.object({
  success: z.boolean(),
});

export type TrackAnalyticsResponse = z.infer<typeof trackAnalyticsResponseSchema>;

// =============================================================================
// UPLOAD CONTRACTS
// =============================================================================

// POST /api/upload/image
export const uploadImageRequestSchema = z.object({
  image: z.instanceof(File),
});

export type UploadImageRequest = z.infer<typeof uploadImageRequestSchema>;

export const uploadImageResponseSchema = z.object({
  success: z.boolean(),
  message: z.string(),
  url: z.string(),
  filename: z.string(),
});

export type UploadImageResponse = z.infer<typeof uploadImageResponseSchema>;

// =============================================================================
// SAMPLE/EXAMPLE CONTRACTS
// =============================================================================

// GET /api/sample
export const getSampleResponseSchema = z.object({
  message: z.string(),
});
export type GetSampleResponse = z.infer<typeof getSampleResponseSchema>;

// POST /api/sample
export const postSampleRequestSchema = z.object({
  value: z.string(),
});
export type PostSampleRequest = z.infer<typeof postSampleRequestSchema>;

export const postSampleResponseSchema = z.object({
  message: z.string(),
});
export type PostSampleResponse = z.infer<typeof postSampleResponseSchema>;

// =============================================================================
// AI ASSISTANT CONTRACTS
// =============================================================================

// POST /api/ai/chat
export const aiChatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
  context: z.object({
    followedTopics: z.array(z.string()).optional(),
    currentRepo: z.string().optional(),
    currentTopic: z.string().optional(),
  }).optional(),
  conversationHistory: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string(),
  })).optional(),
});
export type AIChatRequest = z.infer<typeof aiChatRequestSchema>;

export const aiChatResponseSchema = z.object({
  message: z.string(),
  conversationId: z.string(),
});
export type AIChatResponse = z.infer<typeof aiChatResponseSchema>;

// POST /api/ai/summarize-repo
export const aiSummarizeRepoRequestSchema = z.object({
  owner: z.string(),
  repo: z.string(),
});
export type AISummarizeRepoRequest = z.infer<typeof aiSummarizeRepoRequestSchema>;

export const aiSummarizeRepoResponseSchema = z.object({
  summary: z.string(),
  repository: z.object({
    nameWithOwner: z.string(),
    stars: z.number(),
    language: z.string().nullable(),
  }),
});
export type AISummarizeRepoResponse = z.infer<typeof aiSummarizeRepoResponseSchema>;

// POST /api/ai/explain-trend
export const aiExplainTrendRequestSchema = z.object({
  topicName: z.string(),
});
export type AIExplainTrendRequest = z.infer<typeof aiExplainTrendRequestSchema>;

export const aiExplainTrendResponseSchema = z.object({
  explanation: z.string(),
  topicName: z.string(),
  topRepositories: z.array(z.object({
    nameWithOwner: z.string(),
    stars: z.number(),
    description: z.string().nullable(),
  })),
});
export type AIExplainTrendResponse = z.infer<typeof aiExplainTrendResponseSchema>;

// POST /api/ai/smart-search
export const aiSmartSearchRequestSchema = z.object({
  query: z.string().min(1).max(200),
});
export type AISmartSearchRequest = z.infer<typeof aiSmartSearchRequestSchema>;

export const aiSmartSearchResponseSchema = z.object({
  query: z.string(),
  keywords: z.array(z.string()),
  repositories: z.array(z.object({
    nameWithOwner: z.string(),
    description: z.string().nullable(),
    stars: z.number(),
    language: z.string().nullable(),
    topics: z.array(z.string()),
  })),
});
export type AISmartSearchResponse = z.infer<typeof aiSmartSearchResponseSchema>;

// =============================================================================
// CUSTOM VIEWS CONTRACTS
// =============================================================================

export const customViewFiltersSchema = z.object({
  topics: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  minStars: z.number().optional(),
  maxStars: z.number().optional(),
  keywords: z.array(z.string()).optional(),
  dateRange: z.enum(["day", "week", "month", "year", "all"]).optional(),
  sortOrder: z.enum(["stars", "forks", "updated", "trending"]).optional().default("stars"),
});

export type CustomViewFilters = z.infer<typeof customViewFiltersSchema>;

export const customViewSchema = z.object({
  id: z.string(),
  userId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  filters: customViewFiltersSchema,
  isDefault: z.boolean(),
  viewOrder: z.number(),
  color: z.string().nullable(),
  icon: z.string().nullable(),
  aiGenerated: z.boolean(),
  aiPrompt: z.string().nullable(),
  aiReasoning: z.string().nullable(),
  lastUsedAt: z.string().nullable(),
  usageCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CustomView = z.infer<typeof customViewSchema>;

// GET /api/custom-views
export const getCustomViewsResponseSchema = z.object({
  views: z.array(customViewSchema),
});

export type GetCustomViewsResponse = z.infer<typeof getCustomViewsResponseSchema>;

// POST /api/custom-views
export const createCustomViewRequestSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  filters: customViewFiltersSchema,
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().optional(),
});

export type CreateCustomViewRequest = z.infer<typeof createCustomViewRequestSchema>;

export const createCustomViewResponseSchema = z.object({
  view: customViewSchema,
});

export type CreateCustomViewResponse = z.infer<typeof createCustomViewResponseSchema>;

// PUT /api/custom-views/:id
export const updateCustomViewRequestSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional(),
  filters: customViewFiltersSchema.optional(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  icon: z.string().optional(),
  viewOrder: z.number().optional(),
});

export type UpdateCustomViewRequest = z.infer<typeof updateCustomViewRequestSchema>;

export const updateCustomViewResponseSchema = z.object({
  view: customViewSchema,
});

export type UpdateCustomViewResponse = z.infer<typeof updateCustomViewResponseSchema>;

// DELETE /api/custom-views/:id
export const deleteCustomViewResponseSchema = z.object({
  success: z.boolean(),
});

export type DeleteCustomViewResponse = z.infer<typeof deleteCustomViewResponseSchema>;

// GET /api/custom-views/:id/repositories
export const getCustomViewRepositoriesQuerySchema = z.object({
  limit: z.string().optional().default("30"),
  offset: z.string().optional().default("0"),
});

export type GetCustomViewRepositoriesQuery = z.infer<typeof getCustomViewRepositoriesQuerySchema>;

export const getCustomViewRepositoriesResponseSchema = z.object({
  repositories: z.array(repositorySchema),
  total: z.number(),
  hasMore: z.boolean(),
});

export type GetCustomViewRepositoriesResponse = z.infer<typeof getCustomViewRepositoriesResponseSchema>;

// POST /api/custom-views/ai-generate
export const aiGenerateViewsRequestSchema = z.object({
  limit: z.number().min(1).max(10).optional().default(3),
});

export type AIGenerateViewsRequest = z.infer<typeof aiGenerateViewsRequestSchema>;

export const aiGenerateViewsResponseSchema = z.object({
  views: z.array(customViewSchema),
  reasoning: z.string(),
});

export type AIGenerateViewsResponse = z.infer<typeof aiGenerateViewsResponseSchema>;

// POST /api/custom-views/:id/track-usage
export const trackViewUsageResponseSchema = z.object({
  success: z.boolean(),
});

export type TrackViewUsageResponse = z.infer<typeof trackViewUsageResponseSchema>;

