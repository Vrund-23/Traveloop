import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq, and, isNull } from "drizzle-orm";
import { db, usersTable, savedDestinationsTable, destinationsTable, refreshTokensTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { UpdateUserProfileBody, ChangePasswordBody, SaveDestinationParams, UnsaveDestinationParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/v1/users/profile", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id, name: user.name, email: user.email, role: user.role,
    avatarUrl: user.avatarUrl, preferredCurrency: user.preferredCurrency,
    preferredLanguage: user.preferredLanguage, createdAt: user.createdAt,
  });
});

router.patch("/v1/users/profile", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = UpdateUserProfileBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [user] = await db.update(usersTable)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(usersTable.id, req.userId!))
    .returning();

  res.json({
    id: user.id, name: user.name, email: user.email, role: user.role,
    avatarUrl: user.avatarUrl, preferredCurrency: user.preferredCurrency,
    preferredLanguage: user.preferredLanguage, createdAt: user.createdAt,
  });
});

router.patch("/v1/users/password", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const parsed = ChangePasswordBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { currentPassword, newPassword } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));
  if (!user || !await bcrypt.compare(currentPassword, user.passwordHash)) {
    res.status(400).json({ error: "Current password is incorrect" }); return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  await db.update(usersTable).set({ passwordHash, updatedAt: new Date() }).where(eq(usersTable.id, req.userId!));
  res.status(204).send();
});

router.get("/v1/users/saved-destinations", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const saved = await db.select({ destination: destinationsTable })
    .from(savedDestinationsTable)
    .innerJoin(destinationsTable, eq(savedDestinationsTable.destinationId, destinationsTable.id))
    .where(eq(savedDestinationsTable.userId, req.userId!));

  res.json(saved.map(s => ({ ...s.destination, isSaved: true })));
});

router.post("/v1/users/saved-destinations/:destinationId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = SaveDestinationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const existing = await db.select().from(savedDestinationsTable)
    .where(and(eq(savedDestinationsTable.userId, req.userId!), eq(savedDestinationsTable.destinationId, params.data.destinationId)));
  if (!existing.length) {
    await db.insert(savedDestinationsTable).values({ userId: req.userId!, destinationId: params.data.destinationId });
  }
  res.status(204).send();
});

router.delete("/v1/users/saved-destinations/:destinationId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UnsaveDestinationParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  await db.delete(savedDestinationsTable)
    .where(and(eq(savedDestinationsTable.userId, req.userId!), eq(savedDestinationsTable.destinationId, params.data.destinationId)));
  res.status(204).send();
});

router.delete("/v1/users/me", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const userId = req.userId!;
  // Revoke all refresh tokens
  await db.delete(refreshTokensTable).where(eq(refreshTokensTable.userId, userId));
  // Soft-delete the user
  await db.update(usersTable).set({ deletedAt: new Date() }).where(eq(usersTable.id, userId));
  res.status(204).send();
});

export default router;
