-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "paddleTransactionId" TEXT,
ADD COLUMN     "paidAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "orders_paddleTransactionId_key" ON "orders"("paddleTransactionId");

