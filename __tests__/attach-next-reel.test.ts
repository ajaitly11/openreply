import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(),
  updateMany: vi.fn(),
  getUserMedia: vi.fn(),
}));

vi.mock("@/lib/db/client", () => ({
  prisma: { automation: { findMany: mocks.findMany, updateMany: mocks.updateMany } },
}));
vi.mock("@/lib/instagram/provider", () => ({
  createInstagramContext: vi.fn(),
  hasInstagramCredentials: () => true,
  getUserMedia: mocks.getUserMedia,
}));

import { attachPendingNextReels } from "@/lib/automation/attach-next-reel";

describe("next reel attachment", () => {
  it("uses the arming time and returns only campaigns successfully attached", async () => {
    const createdAt = new Date("2026-12-08T12:00:00Z");
    const armedAt = new Date("2026-12-08T15:00:00Z");
    const account = { id: "account" };
    const campaign = {
      id: "project",
      instagramAccountId: account.id,
      instagramAccount: account,
      createdAt,
      updatedAt: armedAt,
      nextReelArmedAt: armedAt,
    };
    mocks.findMany.mockResolvedValue([campaign, { ...campaign, id: "changed" }]);
    mocks.getUserMedia.mockResolvedValue([
      { id: "later", timestamp: "2026-12-08T17:00:00Z", media_product_type: "REELS" },
      { id: "earliest", timestamp: "2026-12-08T16:00:00Z", media_product_type: "REELS" },
      { id: "photo", timestamp: "2026-12-08T15:30:00Z", media_product_type: "FEED" },
      { id: "before-arming", timestamp: "2026-12-08T13:00:00Z", media_product_type: "REELS" },
    ]);
    mocks.updateMany.mockResolvedValueOnce({ count: 1 }).mockResolvedValueOnce({ count: 0 });

    await expect(attachPendingNextReels()).resolves.toEqual({
      checked: 2, bound: 1, boundIds: ["project"], failedAccounts: 0,
    });
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { pendingNextReel: true, isActive: true },
    }));
    expect(mocks.getUserMedia).toHaveBeenCalledOnce();
    expect(mocks.updateMany).toHaveBeenCalledWith({
      where: { id: "project", updatedAt: armedAt, pendingNextReel: true, isActive: true },
      data: { postId: "earliest", postUrl: null, pendingNextReel: false, nextReelArmedAt: null },
    });
  });
});
