import { Router, type IRouter } from "express";
import { eq, and, isNull, asc } from "drizzle-orm";
import { db, tripsTable, itineraryStopsTable, destinationsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { ListStopsParams, CreateStopParams, CreateStopBody, UpdateStopParams, UpdateStopBody, DeleteStopParams, ReorderStopsParams, ReorderStopsBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatStop(stop: typeof itineraryStopsTable.$inferSelect, destination?: typeof destinationsTable.$inferSelect | null) {
  return {
    id: stop.id, tripId: stop.tripId, destinationId: stop.destinationId,
    stopOrder: stop.stopOrder, arrivalDate: stop.arrivalDate, departureDate: stop.departureDate,
    notes: stop.notes, createdAt: stop.createdAt,
    destination: destination ? {
      ...destination,
      popularityScore: destination.popularityScore ? parseFloat(destination.popularityScore) : null,
      costIndex: destination.costIndex ? parseFloat(destination.costIndex) : null,
      isSaved: false,
    } : null,
  };
}

router.get("/v1/trips/:tripId/stops", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ListStopsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { tripId } = params.data;

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const stops = await db.select({ stop: itineraryStopsTable, destination: destinationsTable })
    .from(itineraryStopsTable)
    .leftJoin(destinationsTable, eq(itineraryStopsTable.destinationId, destinationsTable.id))
    .where(and(eq(itineraryStopsTable.tripId, tripId), isNull(itineraryStopsTable.deletedAt)))
    .orderBy(asc(itineraryStopsTable.stopOrder));

  res.json(stops.map(({ stop, destination }) => formatStop(stop, destination)));
});

router.post("/v1/trips/:tripId/stops", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = CreateStopParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = CreateStopBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const existingStops = await db.select({ id: itineraryStopsTable.id })
    .from(itineraryStopsTable).where(and(eq(itineraryStopsTable.tripId, params.data.tripId), isNull(itineraryStopsTable.deletedAt)));

  const [stop] = await db.insert(itineraryStopsTable).values({
    tripId: params.data.tripId,
    destinationId: parsed.data.destinationId,
    arrivalDate: parsed.data.arrivalDate,
    departureDate: parsed.data.departureDate,
    notes: parsed.data.notes,
    stopOrder: existingStops.length,
  }).returning();

  let destination = null;
  if (stop.destinationId) {
    const [dest] = await db.select().from(destinationsTable).where(eq(destinationsTable.id, stop.destinationId));
    destination = dest;
  }

  res.status(201).json(formatStop(stop, destination));
});

router.patch("/v1/trips/:tripId/stops/reorder", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ReorderStopsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = ReorderStopsBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await Promise.all(parsed.data.stopIds.map((stopId, idx) =>
    db.update(itineraryStopsTable).set({ stopOrder: idx }).where(eq(itineraryStopsTable.id, stopId))
  ));

  const stops = await db.select({ stop: itineraryStopsTable, destination: destinationsTable })
    .from(itineraryStopsTable)
    .leftJoin(destinationsTable, eq(itineraryStopsTable.destinationId, destinationsTable.id))
    .where(and(eq(itineraryStopsTable.tripId, params.data.tripId), isNull(itineraryStopsTable.deletedAt)))
    .orderBy(asc(itineraryStopsTable.stopOrder));

  res.json(stops.map(({ stop, destination }) => formatStop(stop, destination)));
});

router.patch("/v1/stops/:stopId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateStopParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateStopBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select({ tripId: itineraryStopsTable.tripId })
    .from(itineraryStopsTable).where(eq(itineraryStopsTable.id, params.data.stopId));
  if (!existing) { res.status(404).json({ error: "Stop not found" }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [stop] = await db.update(itineraryStopsTable)
    .set({ ...parsed.data, updatedAt: new Date() }).where(eq(itineraryStopsTable.id, params.data.stopId)).returning();

  let destination = null;
  if (stop.destinationId) {
    const [dest] = await db.select().from(destinationsTable).where(eq(destinationsTable.id, stop.destinationId));
    destination = dest;
  }
  res.json(formatStop(stop, destination));
});

router.delete("/v1/stops/:stopId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteStopParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select({ tripId: itineraryStopsTable.tripId })
    .from(itineraryStopsTable).where(eq(itineraryStopsTable.id, params.data.stopId));
  if (!existing) { res.status(404).json({ error: "Stop not found" }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(itineraryStopsTable).set({ deletedAt: new Date() }).where(eq(itineraryStopsTable.id, params.data.stopId));
  res.status(204).send();
});

export default router;
