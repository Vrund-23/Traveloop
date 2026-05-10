import { Router, type IRouter } from "express";
import { eq, and, desc, ilike, or } from "drizzle-orm";
import { db, destinationsTable, savedDestinationsTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { SearchDestinationsQueryParams, GetDestinationParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatDest(dest: typeof destinationsTable.$inferSelect, isSaved = false) {
  return {
    id: dest.id, cityName: dest.cityName, countryName: dest.countryName,
    regionName: dest.regionName,
    latitude: dest.latitude ? parseFloat(dest.latitude) : null,
    longitude: dest.longitude ? parseFloat(dest.longitude) : null,
    popularityScore: dest.popularityScore ? parseFloat(dest.popularityScore) : null,
    costIndex: dest.costIndex ? parseFloat(dest.costIndex) : null,
    imageUrl: dest.imageUrl, description: dest.description, bestSeason: dest.bestSeason,
    isSaved,
  };
}

router.get("/v1/destinations/search", async (req, res): Promise<void> => {
  const qp = SearchDestinationsQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }
  const { q, country, page = 1, limit = 20 } = qp.data;

  let query = db.select().from(destinationsTable).$dynamic();
  const conditions = [];
  if (q) conditions.push(or(ilike(destinationsTable.cityName, `%${q}%`), ilike(destinationsTable.countryName, `%${q}%`)));
  if (country) conditions.push(ilike(destinationsTable.countryName, `%${country}%`));
  if (conditions.length) query = query.where(and(...conditions));
  query = query.orderBy(desc(destinationsTable.popularityScore)).limit(limit).offset((page - 1) * limit);

  const dests = await query;

  let savedIds = new Set<number>();
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const { verifyAccessToken } = await import("../lib/auth");
      const payload = verifyAccessToken(authHeader.slice(7));
      const saved = await db.select({ destinationId: savedDestinationsTable.destinationId })
        .from(savedDestinationsTable).where(eq(savedDestinationsTable.userId, payload.sub));
      savedIds = new Set(saved.map(s => s.destinationId));
    } catch { /* not authenticated */ }
  }

  res.json(dests.map(d => formatDest(d, savedIds.has(d.id))));
});

router.get("/v1/destinations/trending", async (req, res): Promise<void> => {
  const dests = await db.select().from(destinationsTable)
    .orderBy(desc(destinationsTable.popularityScore)).limit(12);
  res.json(dests.map(d => formatDest(d)));
});

router.get("/v1/destinations/:id", async (req, res): Promise<void> => {
  const params = GetDestinationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [dest] = await db.select().from(destinationsTable).where(eq(destinationsTable.id, params.data.id));
  if (!dest) { res.status(404).json({ error: "Destination not found" }); return; }

  res.json(formatDest(dest));
});

export default router;
