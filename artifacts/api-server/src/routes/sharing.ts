import { Router, type IRouter } from "express";
import { eq, and, isNull, asc } from "drizzle-orm";
import { db, tripsTable, sharedTripsTable, itineraryStopsTable, destinationsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { ShareTripParams, ShareTripBody, GetSharedTripParams, CopySharedTripParams } from "@workspace/api-zod";
import { randomBytes } from "crypto";

const router: IRouter = Router();

router.post("/v1/trips/:tripId/share", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ShareTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = ShareTripBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [existing] = await db.select().from(sharedTripsTable).where(eq(sharedTripsTable.tripId, params.data.tripId));
  if (existing) {
    const [updated] = await db.update(sharedTripsTable)
      .set({ isPublic: parsed.data.isPublic ?? true, allowCopy: parsed.data.allowCopy ?? true, updatedAt: new Date() })
      .where(eq(sharedTripsTable.id, existing.id)).returning();
    res.json({ id: updated.id, tripId: updated.tripId, publicToken: updated.publicToken, isPublic: updated.isPublic, allowCopy: updated.allowCopy, createdAt: updated.createdAt });
    return;
  }

  const publicToken = randomBytes(16).toString("hex");
  const [shared] = await db.insert(sharedTripsTable).values({
    tripId: params.data.tripId, publicToken,
    isPublic: parsed.data.isPublic ?? true, allowCopy: parsed.data.allowCopy ?? true,
  }).returning();

  await db.update(tripsTable).set({ privacy: "public" }).where(eq(tripsTable.id, params.data.tripId));

  res.json({ id: shared.id, tripId: shared.tripId, publicToken: shared.publicToken, isPublic: shared.isPublic, allowCopy: shared.allowCopy, createdAt: shared.createdAt });
});

router.get("/v1/shared/:token", async (req, res): Promise<void> => {
  const params = GetSharedTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [shared] = await db.select().from(sharedTripsTable).where(eq(sharedTripsTable.publicToken, params.data.token));
  if (!shared || !shared.isPublic) { res.status(404).json({ error: "Shared trip not found" }); return; }

  const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, shared.tripId), isNull(tripsTable.deletedAt)));
  if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }

  const stops = await db.select({ stop: itineraryStopsTable, destination: destinationsTable })
    .from(itineraryStopsTable)
    .leftJoin(destinationsTable, eq(itineraryStopsTable.destinationId, destinationsTable.id))
    .where(and(eq(itineraryStopsTable.tripId, trip.id), isNull(itineraryStopsTable.deletedAt)))
    .orderBy(asc(itineraryStopsTable.stopOrder));

  const stopsFormatted = stops.map(({ stop, destination }) => ({
    id: stop.id, tripId: stop.tripId, destinationId: stop.destinationId,
    stopOrder: stop.stopOrder, arrivalDate: stop.arrivalDate, departureDate: stop.departureDate,
    notes: stop.notes, createdAt: stop.createdAt,
    destination: destination ? { ...destination, popularityScore: destination.popularityScore ? parseFloat(destination.popularityScore) : null, costIndex: destination.costIndex ? parseFloat(destination.costIndex) : null, isSaved: false } : null,
  }));

  res.json({
    id: trip.id, title: trip.title, description: trip.description,
    startDate: trip.startDate, endDate: trip.endDate,
    travelerCount: trip.travelerCount,
    budgetMin: trip.budgetMin ? parseFloat(trip.budgetMin) : null,
    budgetMax: trip.budgetMax ? parseFloat(trip.budgetMax) : null,
    estimatedBudget: trip.estimatedBudget ? parseFloat(trip.estimatedBudget) : null,
    actualSpent: trip.actualSpent ? parseFloat(trip.actualSpent) : null,
    coverImageUrl: trip.coverImageUrl, travelType: trip.travelType,
    status: trip.status, privacy: trip.privacy, slug: trip.slug,
    stops: stopsFormatted, createdAt: trip.createdAt,
  });
});

router.post("/v1/shared/:token/copy", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = CopySharedTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [shared] = await db.select().from(sharedTripsTable).where(eq(sharedTripsTable.publicToken, params.data.token));
  if (!shared || !shared.isPublic || !shared.allowCopy) { res.status(403).json({ error: "Copy not allowed" }); return; }

  const [original] = await db.select().from(tripsTable).where(eq(tripsTable.id, shared.tripId));
  if (!original) { res.status(404).json({ error: "Trip not found" }); return; }

  const slug = `${original.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-copy-${randomBytes(4).toString("hex")}`;
  const [copy] = await db.insert(tripsTable).values({
    ownerId: req.userId!, title: `${original.title} (Copy)`,
    description: original.description, startDate: original.startDate, endDate: original.endDate,
    travelerCount: original.travelerCount, budgetMin: original.budgetMin, budgetMax: original.budgetMax,
    travelType: original.travelType, privacy: "private",
    coverImageUrl: original.coverImageUrl, currency: original.currency, slug, status: "draft",
  }).returning();

  res.status(201).json({
    id: copy.id, title: copy.title, description: copy.description,
    startDate: copy.startDate, endDate: copy.endDate,
    travelerCount: copy.travelerCount, status: copy.status, privacy: copy.privacy,
    createdAt: copy.createdAt, stopCount: 0,
    budgetMin: null, budgetMax: null, estimatedBudget: null, actualSpent: null,
    coverImageUrl: copy.coverImageUrl, travelType: copy.travelType, slug: copy.slug,
  });
});

export default router;
