-- DropIndex
DROP INDEX "TransactionItem_transactionId_idx";

-- AlterTable
ALTER TABLE "TransactionItem" ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "TransactionItem_transactionId_sortOrder_idx" ON "TransactionItem"("transactionId", "sortOrder");
