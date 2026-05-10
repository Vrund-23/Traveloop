import { Router, type IRouter } from "express";
import { eq, and, isNull, desc } from "drizzle-orm";
import { db, tripsTable, notesTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { ListNotesParams, CreateNoteParams, CreateNoteBody, UpdateNoteParams, UpdateNoteBody, DeleteNoteParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatNote(n: typeof notesTable.$inferSelect) {
  return {
    id: n.id, tripId: n.tripId, stopId: n.stopId, itineraryDayId: n.itineraryDayId,
    content: n.content, attachmentUrl: n.attachmentUrl,
    createdAt: n.createdAt, updatedAt: n.updatedAt,
  };
}

router.get("/v1/trips/:tripId/notes", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ListNotesParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const notes = await db.select().from(notesTable)
    .where(and(eq(notesTable.tripId, params.data.tripId), isNull(notesTable.deletedAt)))
    .orderBy(desc(notesTable.createdAt));
  res.json(notes.map(formatNote));
});

router.post("/v1/trips/:tripId/notes", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = CreateNoteParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = CreateNoteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [note] = await db.insert(notesTable).values({
    tripId: params.data.tripId, userId: req.userId!,
    content: parsed.data.content, stopId: parsed.data.stopId,
    itineraryDayId: parsed.data.itineraryDayId, attachmentUrl: parsed.data.attachmentUrl,
  }).returning();
  res.status(201).json(formatNote(note));
});

router.patch("/v1/notes/:noteId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateNoteParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateNoteBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(notesTable).where(eq(notesTable.id, params.data.noteId));
  if (!existing || existing.userId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [note] = await db.update(notesTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(notesTable.id, params.data.noteId)).returning();
  res.json(formatNote(note));
});

router.delete("/v1/notes/:noteId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteNoteParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select().from(notesTable).where(eq(notesTable.id, params.data.noteId));
  if (!existing || existing.userId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(notesTable).set({ deletedAt: new Date() }).where(eq(notesTable.id, params.data.noteId));
  res.status(204).send();
});

export default router;
