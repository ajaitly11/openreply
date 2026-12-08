ALTER TABLE "Automation" ADD COLUMN "editDeskProject" TEXT;
CREATE UNIQUE INDEX "Automation_workspaceId_editDeskProject_key" ON "Automation"("workspaceId", "editDeskProject");
