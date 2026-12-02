-- Plan used for workspace and artifact quotas. Existing users start on Free.
ALTER TABLE "user" ADD COLUMN "plan" TEXT NOT NULL DEFAULT 'FREE';
