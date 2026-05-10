import { Router, type IRouter } from "express";
import { isNull, count, desc, eq, gte } from "drizzle-orm";
import { db, usersTable, tripsTable, destinationsTable } from "@workspace/db";
import { requireAuth, requireAdmin, type AuthRequest } from "../middlewares/auth";
import { ListAdminUsersQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/v1/admin/analytics", requireAuth, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalUsers, totalTrips, activeUsers, topDests, recentSignups] = await Promise.all([
    db.select({ cnt: count() }).from(usersTable).where(isNull(usersTable.deletedAt)),
    db.select({ cnt: count() }).from(tripsTable).where(isNull(tripsTable.deletedAt)),
    db.select({ cnt: count() }).from(usersTable).where(gte(usersTable.createdAt, thirtyDaysAgo)),
    db.select().from(destinationsTable).orderBy(desc(destinationsTable.popularityScore)).limit(5),
    db.select({ cnt: count() }).from(usersTable).where(gte(usersTable.createdAt, sevenDaysAgo)),
  ]);

  const tripStatuses = await db.select({ status: tripsTable.status, cnt: count() })
    .from(tripsTable).where(isNull(tripsTable.deletedAt))
    .groupBy(tripsTable.status);

  res.json({
    totalUsers: totalUsers[0]?.cnt ?? 0,
    totalTrips: totalTrips[0]?.cnt ?? 0,
    activeUsersThisMonth: activeUsers[0]?.cnt ?? 0,
    topDestinations: topDests.map(d => ({
      ...d,
      popularityScore: d.popularityScore ? parseFloat(d.popularityScore) : null,
      costIndex: d.costIndex ? parseFloat(d.costIndex) : null,
      isSaved: false,
    })),
    tripsByStatus: tripStatuses.map(t => ({ status: t.status, count: t.cnt })),
    recentSignups: recentSignups[0]?.cnt ?? 0,
  });
});

router.get("/v1/admin/users", requireAuth, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const qp = ListAdminUsersQueryParams.safeParse(req.query);
  if (!qp.success) { res.status(400).json({ error: qp.error.message }); return; }
  const { page = 1, limit = 20 } = qp.data;

  const users = await db.select().from(usersTable)
    .where(isNull(usersTable.deletedAt))
    .orderBy(desc(usersTable.createdAt))
    .limit(limit).offset((page - 1) * limit);

  res.json(users.map(u => ({
    id: u.id, name: u.name, email: u.email, role: u.role,
    avatarUrl: u.avatarUrl, preferredCurrency: u.preferredCurrency,
    preferredLanguage: u.preferredLanguage, createdAt: u.createdAt,
  })));
});

router.get("/v1/admin/destinations/top", requireAuth, requireAdmin, async (req: AuthRequest, res): Promise<void> => {
  const dests = await db.select().from(destinationsTable)
    .orderBy(desc(destinationsTable.popularityScore)).limit(10);

  res.json(dests.map(d => ({
    ...d,
    popularityScore: d.popularityScore ? parseFloat(d.popularityScore) : null,
    costIndex: d.costIndex ? parseFloat(d.costIndex) : null,
    isSaved: false,
  })));
});

export default router;
