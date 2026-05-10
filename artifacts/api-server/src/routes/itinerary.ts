import { Router, type IRouter } from "express";
import { eq, and, asc } from "drizzle-orm";
import { db, tripsTable, itineraryDaysTable, dayActivitiesTable, activitiesTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { GetItineraryParams, CreateDayBody, UpdateDayParams, UpdateDayBody, AddDayActivityBody, UpdateDayActivityParams, UpdateDayActivityBody, DeleteDayActivityParams } from "@workspace/api-zod";

const router: IRouter = Router();

async function getDayWithActivities(dayId: number) {
  const [day] = await db.select().from(itineraryDaysTable).where(eq(itineraryDaysTable.id, dayId));
  if (!day) return null;
  const acts = await db.select({ da: dayActivitiesTable, activity: activitiesTable })
    .from(dayActivitiesTable)
    .leftJoin(activitiesTable, eq(dayActivitiesTable.activityId, activitiesTable.id))
    .where(eq(dayActivitiesTable.itineraryDayId, dayId))
    .orderBy(asc(dayActivitiesTable.sortOrder));
  return {
    ...day,
    activities: acts.map(({ da, activity }) => ({
      id: da.id, itineraryDayId: da.itineraryDayId, activityId: da.activityId,
      startTime: da.startTime, endTime: da.endTime, customNotes: da.customNotes,
      customCost: da.customCost ? parseFloat(da.customCost) : null,
      sortOrder: da.sortOrder, createdAt: da.createdAt,
      activity: activity ? {
        id: activity.id, destinationId: activity.destinationId, title: activity.title,
        category: activity.category, description: activity.description,
        estimatedCost: activity.estimatedCost ? parseFloat(activity.estimatedCost) : null,
        estimatedDurationMinutes: activity.estimatedDurationMinutes,
        rating: activity.rating ? parseFloat(activity.rating) : null,
        imageUrl: activity.imageUrl,
      } : null,
    })),
  };
}

router.get("/v1/trips/:tripId/itinerary", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = GetItineraryParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const days = await db.select().from(itineraryDaysTable)
    .where(eq(itineraryDaysTable.tripId, params.data.tripId))
    .orderBy(asc(itineraryDaysTable.dayNumber));

  const daysWithActivities = await Promise.all(days.map(d => getDayWithActivities(d.id)));
  res.json(daysWithActivities.filter(Boolean));
});

router.post("/v1/days", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = CreateDayBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, parsed.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [day] = await db.insert(itineraryDaysTable).values({
    tripId: parsed.data.tripId, stopId: parsed.data.stopId,
    dayNumber: parsed.data.dayNumber, date: parsed.data.date,
    theme: parsed.data.theme, summary: parsed.data.summary,
  }).returning();

  const result = await getDayWithActivities(day.id);
  res.status(201).json(result);
});

router.patch("/v1/days/:dayId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateDayParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateDayBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select({ tripId: itineraryDaysTable.tripId })
    .from(itineraryDaysTable).where(eq(itineraryDaysTable.id, params.data.dayId));
  if (!existing) { res.status(404).json({ error: "Day not found" }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(itineraryDaysTable).set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(itineraryDaysTable.id, params.data.dayId));
  const result = await getDayWithActivities(params.data.dayId);
  res.json(result);
});

router.post("/v1/day-activities", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = AddDayActivityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [day] = await db.select({ tripId: itineraryDaysTable.tripId })
    .from(itineraryDaysTable).where(eq(itineraryDaysTable.id, parsed.data.itineraryDayId));
  if (!day) { res.status(404).json({ error: "Day not found" }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, day.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [da] = await db.insert(dayActivitiesTable).values({
    itineraryDayId: parsed.data.itineraryDayId,
    activityId: parsed.data.activityId,
    startTime: parsed.data.startTime, endTime: parsed.data.endTime,
    customNotes: parsed.data.customNotes,
    customCost: parsed.data.customCost?.toString(),
    sortOrder: parsed.data.sortOrder,
  }).returning();

  let activity = null;
  if (da.activityId) {
    const [a] = await db.select().from(activitiesTable).where(eq(activitiesTable.id, da.activityId));
    activity = a ? { ...a, estimatedCost: a.estimatedCost ? parseFloat(a.estimatedCost) : null, rating: a.rating ? parseFloat(a.rating) : null } : null;
  }
  res.status(201).json({ ...da, customCost: da.customCost ? parseFloat(da.customCost) : null, activity });
});

router.patch("/v1/day-activities/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateDayActivityParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateDayActivityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [da] = await db.update(dayActivitiesTable)
    .set({ ...parsed.data, customCost: parsed.data.customCost?.toString(), updatedAt: new Date() })
    .where(eq(dayActivitiesTable.id, params.data.id)).returning();

  let activity = null;
  if (da.activityId) {
    const [a] = await db.select().from(activitiesTable).where(eq(activitiesTable.id, da.activityId));
    activity = a ? { ...a, estimatedCost: a.estimatedCost ? parseFloat(a.estimatedCost) : null, rating: a.rating ? parseFloat(a.rating) : null } : null;
  }
  res.json({ ...da, customCost: da.customCost ? parseFloat(da.customCost) : null, activity });
});

router.delete("/v1/day-activities/:id", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteDayActivityParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  await db.delete(dayActivitiesTable).where(eq(dayActivitiesTable.id, params.data.id));
  res.status(204).send();
});

router.delete("/v1/days/:dayId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const dayId = parseInt(String(req.params.dayId));
  if (isNaN(dayId)) { res.status(400).json({ error: "Invalid dayId" }); return; }

  const [existing] = await db.select({ tripId: itineraryDaysTable.tripId })
    .from(itineraryDaysTable).where(eq(itineraryDaysTable.id, dayId));
  if (!existing) { res.status(404).json({ error: "Day not found" }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  // Delete all activities in the day first
  await db.delete(dayActivitiesTable).where(eq(dayActivitiesTable.itineraryDayId, dayId));
  // Then delete the day
  await db.delete(itineraryDaysTable).where(eq(itineraryDaysTable.id, dayId));
  res.status(204).send();
});

export default router;
