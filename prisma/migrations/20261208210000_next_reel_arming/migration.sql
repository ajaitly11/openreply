ALTER TABLE "Automation" ADD COLUMN "nextReelArmedAt" TIMESTAMP(3);
CREATE UNIQUE INDEX "Automation_one_armed_edit_desk_project"
  ON "Automation"("instagramAccountId")
  WHERE "editDeskProject" IS NOT NULL AND "pendingNextReel" AND "isActive";
