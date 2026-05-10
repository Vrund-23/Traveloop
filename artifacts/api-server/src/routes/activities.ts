import { Router, type IRouter } from "express";
import { eq, and, ilike, or, desc } from "drizzle-orm";
import { db, activitiesTable } from "@workspace/db";
import { SearchActivitiesQueryParams, GetActivityParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatActivity(a: typeof activitiesTable.$inferSelect) {
  return {
    id: a.id, destinationId: a.destinationId, title: a.title, category: a.category,
    description: a.description,
    estimatedCost: a.estimatedCost ? parseFloat(a.estimatedCost) : null,
    estimatedDurationMinutes: a.estimatedDurationMinutes,
    rating: a.rating ? parseFloat(a.rating) : null,
    imageUrl: a.imageUrl,
  };
}

router.get("/v1/activities/search", async (req, res): Promise<void> => {
  const qp = SearchActivitiesQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }
  const { q, destinationId, category, page = 1, limit = 20 } = qp.data;

  let query = db.select().from(activitiesTable).$dynamic();
  const conditions = [];
  if (q) conditions.push(or(ilike(activitiesTable.title, `%${q}%`), ilike(activitiesTable.description, `%${q}%`)));
  if (destinationId) conditions.push(eq(activitiesTable.destinationId, destinationId));
  if (category) conditions.push(eq(activitiesTable.category, category));
  if (conditions.length) query = query.where(and(...conditions));
  query = query.orderBy(desc(activitiesTable.rating)).limit(limit).offset((page - 1) * limit);

  const acts = await query;
  res.json(acts.map(formatActivity));
});

router.get("/v1/activities/:id", async (req, res): Promise<void> => {
  const params = GetActivityParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [a] = await db.select().from(activitiesTable).where(eq(activitiesTable.id, params.data.id));
  if (!a) { res.status(404).json({ error: "Activity not found" }); return; }
  res.json(formatActivity(a));
});

export default router;
