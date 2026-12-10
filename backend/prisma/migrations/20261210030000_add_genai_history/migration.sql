-- CreateTable
CREATE TABLE "GenAiHistory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "request" JSONB NOT NULL,
    "prompt" TEXT,
    "response" TEXT,
    "llmOutput" TEXT,
    "source" TEXT,
    "model" TEXT,
    "fallbackReason" TEXT,
    "status" TEXT NOT NULL,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GenAiHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GenAiHistory_userId_createdAt_idx" ON "GenAiHistory"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "GenAiHistory" ADD CONSTRAINT "GenAiHistory_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
