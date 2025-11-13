-- CreateTable
CREATE TABLE "topic_repository" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "topicId" TEXT NOT NULL,
    "repositoryId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "topic_repository_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "topic" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "topic_repository_repositoryId_fkey" FOREIGN KEY ("repositoryId") REFERENCES "repository" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "topic_repository_topicId_idx" ON "topic_repository"("topicId");

-- CreateIndex
CREATE INDEX "topic_repository_repositoryId_idx" ON "topic_repository"("repositoryId");

-- CreateIndex
CREATE UNIQUE INDEX "topic_repository_topicId_repositoryId_key" ON "topic_repository"("topicId", "repositoryId");
