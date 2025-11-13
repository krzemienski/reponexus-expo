-- CreateTable
CREATE TABLE "user_activity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entityName" TEXT,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_activity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "user_recommendation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "entityName" TEXT NOT NULL,
    "score" REAL NOT NULL DEFAULT 0,
    "reason" TEXT,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" DATETIME NOT NULL,
    CONSTRAINT "user_recommendation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "user_activity_userId_createdAt_idx" ON "user_activity"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "user_activity_activityType_idx" ON "user_activity"("activityType");

-- CreateIndex
CREATE INDEX "user_activity_entityType_entityId_idx" ON "user_activity"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "user_recommendation_userId_score_idx" ON "user_recommendation"("userId", "score");

-- CreateIndex
CREATE INDEX "user_recommendation_expiresAt_idx" ON "user_recommendation"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_recommendation_userId_entityType_entityId_key" ON "user_recommendation"("userId", "entityType", "entityId");
