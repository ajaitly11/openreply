import CampaignBuilder from "@/components/campaign-builder";
import { getCurrentWorkspaceId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { redirect } from "next/navigation";

export default async function NewCampaignPage({
  searchParams,
}: {
  searchParams: Promise<{ editDeskProject?: string }>;
}) {
  const { editDeskProject } = await searchParams;
  const name = typeof editDeskProject === "string" ? editDeskProject.trim() : "";
  if (!name || name.length > 120) return <CampaignBuilder mode="new" />;

  const workspaceId = await getCurrentWorkspaceId();
  if (!workspaceId) redirect(`/login?callbackUrl=${encodeURIComponent(`/campaigns/new?editDeskProject=${encodeURIComponent(name)}`)}`);

  const existing = await prisma.automation.findUnique({
    where: { workspaceId_editDeskProject: { workspaceId, editDeskProject: name } },
    select: { id: true },
  });
  if (existing) redirect(`/campaigns/${existing.id}/edit`);

  return <CampaignBuilder mode="new" projectName={name} />;
}
