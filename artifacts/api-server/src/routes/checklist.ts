import { Router, type IRouter } from "express";
import { eq, and, isNull } from "drizzle-orm";
import { db, tripsTable, checklistItemsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { ListChecklistItemsParams, CreateChecklistItemParams, CreateChecklistItemBody, UpdateChecklistItemParams, UpdateChecklistItemBody, DeleteChecklistItemParams, ResetChecklistParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatItem(item: typeof checklistItemsTable.$inferSelect) {
  return {
    id: item.id, tripId: item.tripId, category: item.category,
    itemName: item.itemName, isPacked: item.isPacked,
    suggestedByAi: item.suggestedByAi, createdAt: item.createdAt,
  };
}

async function checkTripOwner(tripId: number, userId: number): Promise<boolean> {
  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, tripId));
  return !!(trip && trip.ownerId === userId);
}

router.get("/v1/trips/:tripId/checklist", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ListChecklistItemsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!await checkTripOwner(params.data.tripId, req.userId!)) { res.status(403).json({ error: "Forbidden" }); return; }

  const items = await db.select().from(checklistItemsTable)
    .where(and(eq(checklistItemsTable.tripId, params.data.tripId), isNull(checklistItemsTable.deletedAt)));
  res.json(items.map(formatItem));
});

router.post("/v1/trips/:tripId/checklist", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = CreateChecklistItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = CreateChecklistItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  if (!await checkTripOwner(params.data.tripId, req.userId!)) { res.status(403).json({ error: "Forbidden" }); return; }

  const [item] = await db.insert(checklistItemsTable).values({
    tripId: params.data.tripId, itemName: parsed.data.itemName, category: parsed.data.category,
  }).returning();
  res.status(201).json(formatItem(item));
});

router.post("/v1/trips/:tripId/checklist/reset", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ResetChecklistParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  if (!await checkTripOwner(params.data.tripId, req.userId!)) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(checklistItemsTable).set({ isPacked: false })
    .where(and(eq(checklistItemsTable.tripId, params.data.tripId), isNull(checklistItemsTable.deletedAt)));
  res.status(204).send();
});

router.patch("/v1/checklist/:itemId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateChecklistItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateChecklistItemBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(checklistItemsTable).where(eq(checklistItemsTable.id, params.data.itemId));
  if (!existing) { res.status(404).json({ error: "Item not found" }); return; }
  if (!await checkTripOwner(existing.tripId, req.userId!)) { res.status(403).json({ error: "Forbidden" }); return; }

  const [item] = await db.update(checklistItemsTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(checklistItemsTable.id, params.data.itemId)).returning();
  res.json(formatItem(item));
});

router.delete("/v1/checklist/:itemId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteChecklistItemParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select().from(checklistItemsTable).where(eq(checklistItemsTable.id, params.data.itemId));
  if (!existing) { res.status(404).json({ error: "Item not found" }); return; }
  if (!await checkTripOwner(existing.tripId, req.userId!)) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(checklistItemsTable).set({ deletedAt: new Date() }).where(eq(checklistItemsTable.id, params.data.itemId));
  res.status(204).send();
});

export default router;
