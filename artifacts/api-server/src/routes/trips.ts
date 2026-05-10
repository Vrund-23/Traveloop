import { Router, type IRouter } from "express";
import { eq, and, isNull, desc, asc, count, sql, ilike, or } from "drizzle-orm";
import { db, tripsTable, itineraryStopsTable, destinationsTable, usersTable, expensesTable, checklistItemsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { CreateTripBody, UpdateTripBody, UpdateTripParams, DeleteTripParams, DuplicateTripParams, GetTripSummaryParams, ListTripsQueryParams } from "@workspace/api-zod";
import { randomBytes } from "crypto";

const router: IRouter = Router();

function formatTrip(trip: typeof tripsTable.$inferSelect, stopCount = 0) {
  return {
    id: trip.id, title: trip.title, description: trip.description,
    startDate: trip.startDate, endDate: trip.endDate,
    travelerCount: trip.travelerCount,
    budgetMin: trip.budgetMin ? parseFloat(trip.budgetMin) : null,
    budgetMax: trip.budgetMax ? parseFloat(trip.budgetMax) : null,
    estimatedBudget: trip.estimatedBudget ? parseFloat(trip.estimatedBudget) : null,
    actualSpent: trip.actualSpent ? parseFloat(trip.actualSpent) : null,
    coverImageUrl: trip.coverImageUrl, travelType: trip.travelType,
    status: trip.status, privacy: trip.privacy, slug: trip.slug,
    stopCount, createdAt: trip.createdAt,
  };
}

router.get("/v1/dashboard", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.userId!;
  const today = new Date().toISOString().split("T")[0];

  const [allTrips, tripsWithStops] = await Promise.all([
    db.select().from(tripsTable).where(and(eq(tripsTable.ownerId, userId), isNull(tripsTable.deletedAt))).orderBy(desc(tripsTable.createdAt)),
    db.select({ tripId: itineraryStopsTable.tripId, cnt: count(itineraryStopsTable.id) }).from(itineraryStopsTable).groupBy(itineraryStopsTable.tripId),
  ]);

  const stopsByTrip = new Map(tripsWithStops.map(r => [r.tripId, r.cnt]));
  const upcomingTrips = allTrips.filter(t => t.startDate >= today).slice(0, 5);
  const recentTrips = allTrips.slice(0, 5);

  const totalSpent = allTrips.reduce((sum, t) => sum + (t.actualSpent ? parseFloat(t.actualSpent) : 0), 0);

  const trendingDests = await db.select().from(destinationsTable).orderBy(desc(destinationsTable.popularityScore)).limit(6);

  const totalDestinations = allTrips.reduce((sum, t) => sum + (stopsByTrip.get(t.id) ?? 0), 0);

  res.json({
    upcomingTrips: upcomingTrips.map(t => formatTrip(t, stopsByTrip.get(t.id) ?? 0)),
    recentTrips: recentTrips.map(t => formatTrip(t, stopsByTrip.get(t.id) ?? 0)),
    totalTrips: allTrips.length,
    totalDestinations,
    totalSpent,
    trendingDestinations: trendingDests.map(d => ({ ...d, popularityScore: d.popularityScore ? parseFloat(d.popularityScore) : null, costIndex: d.costIndex ? parseFloat(d.costIndex) : null, isSaved: false })),
  });
});

router.get("/v1/trips", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const qp = ListTripsQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }
  const { status, search, page = 1, limit = 12 } = qp.data;

  let query = db.select().from(tripsTable).$dynamic();
  const conditions: ReturnType<typeof and>[] = [eq(tripsTable.ownerId, req.userId!), isNull(tripsTable.deletedAt)];
  if (status) conditions.push(eq(tripsTable.status, status));
  if (search) conditions.push(ilike(tripsTable.title, `%${search}%`));
  query = query.where(and(...conditions)).orderBy(desc(tripsTable.updatedAt)).limit(limit).offset((page - 1) * limit);

  const [trips, totalResult] = await Promise.all([
    query,
    db.select({ total: count() }).from(tripsTable).where(and(...conditions)),
  ]);

  const stopsResult = await db.select({ tripId: itineraryStopsTable.tripId, cnt: count(itineraryStopsTable.id) })
    .from(itineraryStopsTable).groupBy(itineraryStopsTable.tripId);
  const stopsByTrip = new Map(stopsResult.map(r => [r.tripId, r.cnt]));

  res.json({
    trips: trips.map(t => formatTrip(t, stopsByTrip.get(t.id) ?? 0)),
    total: totalResult[0]?.total ?? 0,
    page, limit,
  });
});

router.post("/v1/trips", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateTripBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { title, description, startDate, endDate, travelerCount, budgetMin, budgetMax, travelType, privacy, coverImageUrl, currency } = parsed.data;

  if (endDate < startDate) { res.status(400).json({ error: "End date cannot be before start date" }); return; }
  const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${randomBytes(4).toString("hex")}`;

  const [trip] = await db.insert(tripsTable).values({
    ownerId: req.userId!, title, description, startDate, endDate,
    travelerCount: travelerCount ?? 1,
    budgetMin: budgetMin?.toString(), budgetMax: budgetMax?.toString(),
    travelType, privacy: privacy ?? "private",
    coverImageUrl, currency: currency ?? "USD", slug,
  }).returning();

  res.status(201).json(formatTrip(trip, 0));
});

router.get("/v1/trips/:tripId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const tripId = parseInt(Array.isArray(req.params.tripId) ? req.params.tripId[0] : req.params.tripId);
  if (isNaN(tripId)) { res.status(400).json({ error: "Invalid tripId" }); return; }

  const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, tripId), isNull(tripsTable.deletedAt)));
  if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }
  if (trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const stops = await db.select({ stop: itineraryStopsTable, destination: destinationsTable })
    .from(itineraryStopsTable)
    .leftJoin(destinationsTable, eq(itineraryStopsTable.destinationId, destinationsTable.id))
    .where(and(eq(itineraryStopsTable.tripId, tripId), isNull(itineraryStopsTable.deletedAt)))
    .orderBy(asc(itineraryStopsTable.stopOrder));

  const stopsFormatted = stops.map(({ stop, destination }) => ({
    id: stop.id, tripId: stop.tripId, destinationId: stop.destinationId,
    stopOrder: stop.stopOrder, arrivalDate: stop.arrivalDate, departureDate: stop.departureDate,
    notes: stop.notes, createdAt: stop.createdAt,
    destination: destination ? {
      ...destination,
      popularityScore: destination.popularityScore ? parseFloat(destination.popularityScore) : null,
      costIndex: destination.costIndex ? parseFloat(destination.costIndex) : null,
      isSaved: false,
    } : null,
  }));

  res.json({ ...formatTrip(trip, stops.length), stops: stopsFormatted });
});

router.patch("/v1/trips/:tripId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateTripBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!existing || existing.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) {
      if (k === "budgetMin" || k === "budgetMax" || k === "estimatedBudget") updateData[k] = v?.toString();
      else updateData[k] = v;
    }
  }

  const [trip] = await db.update(tripsTable).set(updateData).where(eq(tripsTable.id, params.data.tripId)).returning();
  const [stopsCount] = await db.select({ cnt: count() }).from(itineraryStopsTable).where(eq(itineraryStopsTable.tripId, trip.id));
  res.json(formatTrip(trip, stopsCount?.cnt ?? 0));
});

router.delete("/v1/trips/:tripId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select().from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!existing || existing.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(tripsTable).set({ deletedAt: new Date() }).where(eq(tripsTable.id, params.data.tripId));
  res.status(204).send();
});

router.post("/v1/trips/:tripId/duplicate", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DuplicateTripParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [original] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, params.data.tripId), isNull(tripsTable.deletedAt)));
  if (!original || original.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const slug = `${original.slug?.split("-").slice(0, -1).join("-") ?? original.title.toLowerCase()}-copy-${randomBytes(4).toString("hex")}`;
  const [dup] = await db.insert(tripsTable).values({
    ownerId: req.userId!, title: `${original.title} (Copy)`,
    description: original.description, startDate: original.startDate, endDate: original.endDate,
    travelerCount: original.travelerCount, budgetMin: original.budgetMin, budgetMax: original.budgetMax,
    travelType: original.travelType, privacy: "private",
    coverImageUrl: original.coverImageUrl, currency: original.currency, slug, status: "draft",
  }).returning();

  res.status(201).json(formatTrip(dup, 0));
});

router.get("/v1/trips/:tripId/summary", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = GetTripSummaryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const { tripId } = params.data;

  const [trip] = await db.select().from(tripsTable).where(and(eq(tripsTable.id, tripId), isNull(tripsTable.deletedAt)));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [stopsCount, checklistAll, checklistPacked, expenses] = await Promise.all([
    db.select({ cnt: count() }).from(itineraryStopsTable).where(and(eq(itineraryStopsTable.tripId, tripId), isNull(itineraryStopsTable.deletedAt))),
    db.select({ cnt: count() }).from(checklistItemsTable).where(and(eq(checklistItemsTable.tripId, tripId), isNull(checklistItemsTable.deletedAt))),
    db.select({ cnt: count() }).from(checklistItemsTable).where(and(eq(checklistItemsTable.tripId, tripId), eq(checklistItemsTable.isPacked, true), isNull(checklistItemsTable.deletedAt))),
    db.select({ amount: expensesTable.amount }).from(expensesTable).where(and(eq(expensesTable.tripId, tripId), isNull(expensesTable.deletedAt))),
  ]);

  const totalSpent = expenses.reduce((sum, e) => sum + parseFloat(e.amount ?? "0"), 0);
  const estimatedBudget = trip.estimatedBudget ? parseFloat(trip.estimatedBudget) : (trip.budgetMax ? parseFloat(trip.budgetMax) : 0);
  const budgetUsedPercent = estimatedBudget > 0 ? Math.round((totalSpent / estimatedBudget) * 100) : 0;

  const start = new Date(trip.startDate);
  const end = new Date(trip.endDate);
  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));

  res.json({
    tripId, totalDays, totalCities: stopsCount[0]?.cnt ?? 0, totalActivities: 0,
    totalSpent, estimatedBudget, budgetUsedPercent,
    checklistTotal: checklistAll[0]?.cnt ?? 0, checklistPacked: checklistPacked[0]?.cnt ?? 0,
  });
});

export default router;
