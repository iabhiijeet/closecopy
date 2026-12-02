-- Track lifetime artifact creation per workspace so deleting an artifact does
-- not reset the free-plan quota.
ALTER TABLE "Workspace"
    ADD COLUMN "artifactCount" INTEGER NOT NULL DEFAULT 0;

UPDATE "Workspace" AS w
SET "artifactCount" = (
    SELECT COUNT(*)::int
    FROM learning_artifact AS a
    WHERE a."workspaceId" = w.id
);
