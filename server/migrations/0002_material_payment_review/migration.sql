-- Review applies to subsequent material changes. Preserve historical balances.
ALTER TABLE "Sale" ADD COLUMN "paymentReview" BOOLEAN NOT NULL DEFAULT false;
