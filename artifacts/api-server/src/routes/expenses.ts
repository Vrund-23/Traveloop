import { Router, type IRouter } from "express";
import { eq, and, isNull, desc, sql } from "drizzle-orm";
import { db, tripsTable, expensesTable } from "@workspace/db";
import { requireAuth, type AuthRequest } from "../middlewares/auth";
import { ListExpensesParams, CreateExpenseParams, CreateExpenseBody, UpdateExpenseParams, UpdateExpenseBody, DeleteExpenseParams, GetBudgetParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatExpense(e: typeof expensesTable.$inferSelect) {
  return {
    id: e.id, tripId: e.tripId, category: e.category,
    amount: parseFloat(e.amount), currency: e.currency,
    expenseDate: e.expenseDate, note: e.note, createdAt: e.createdAt,
  };
}

router.get("/v1/trips/:tripId/expenses", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = ListExpensesParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const expenses = await db.select().from(expensesTable)
    .where(and(eq(expensesTable.tripId, params.data.tripId), isNull(expensesTable.deletedAt)))
    .orderBy(desc(expensesTable.expenseDate));

  res.json(expenses.map(formatExpense));
});

router.post("/v1/trips/:tripId/expenses", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = CreateExpenseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = CreateExpenseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const [expense] = await db.insert(expensesTable).values({
    tripId: params.data.tripId, userId: req.userId!,
    category: parsed.data.category, amount: parsed.data.amount.toString(),
    currency: parsed.data.currency, expenseDate: parsed.data.expenseDate, note: parsed.data.note,
  }).returning();

  // Update actualSpent on trip
  const expenses = await db.select({ amount: expensesTable.amount })
    .from(expensesTable).where(and(eq(expensesTable.tripId, params.data.tripId), isNull(expensesTable.deletedAt)));
  const total = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  await db.update(tripsTable).set({ actualSpent: total.toString() }).where(eq(tripsTable.id, params.data.tripId));

  res.status(201).json(formatExpense(expense));
});

router.get("/v1/trips/:tripId/budget", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = GetBudgetParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const [trip] = await db.select().from(tripsTable).where(eq(tripsTable.id, params.data.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const expenses = await db.select().from(expensesTable)
    .where(and(eq(expensesTable.tripId, params.data.tripId), isNull(expensesTable.deletedAt)));

  const totalBudget = trip.estimatedBudget ? parseFloat(trip.estimatedBudget) : (trip.budgetMax ? parseFloat(trip.budgetMax) : 0);
  const totalSpent = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  const remainingBudget = totalBudget - totalSpent;

  const byCategory = expenses.reduce((acc, e) => {
    acc[e.category] = (acc[e.category] ?? 0) + parseFloat(e.amount);
    return acc;
  }, {} as Record<string, number>);

  const categories = Object.entries(byCategory).map(([category, amount]) => ({
    category, amount, percentage: totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0,
  }));

  const start = new Date(trip.startDate);
  const end = new Date(trip.endDate);
  const totalDays = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
  const dailyAverage = totalDays > 0 ? totalSpent / totalDays : 0;

  res.json({
    tripId: params.data.tripId, totalBudget, totalSpent, remainingBudget,
    byCategory: categories, dailyAverage, overBudget: totalSpent > totalBudget,
  });
});

router.patch("/v1/expenses/:expenseId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = UpdateExpenseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = UpdateExpenseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [existing] = await db.select().from(expensesTable).where(eq(expensesTable.id, params.data.expenseId));
  if (!existing) { res.status(404).json({ error: "Expense not found" }); return; }
  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.category != null) updateData.category = parsed.data.category;
  if (parsed.data.amount != null) updateData.amount = parsed.data.amount.toString();
  if (parsed.data.currency != null) updateData.currency = parsed.data.currency;
  if (parsed.data.expenseDate != null) updateData.expenseDate = parsed.data.expenseDate;
  if (parsed.data.note !== undefined) updateData.note = parsed.data.note;

  const [expense] = await db.update(expensesTable).set(updateData).where(eq(expensesTable.id, params.data.expenseId)).returning();

  const expenses = await db.select({ amount: expensesTable.amount })
    .from(expensesTable).where(and(eq(expensesTable.tripId, existing.tripId), isNull(expensesTable.deletedAt)));
  const total = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  await db.update(tripsTable).set({ actualSpent: total.toString() }).where(eq(tripsTable.id, existing.tripId));

  res.json(formatExpense(expense));
});

router.delete("/v1/expenses/:expenseId", requireAuth, async (req: AuthRequest, res): Promise<void> => {
  const params = DeleteExpenseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [existing] = await db.select().from(expensesTable).where(eq(expensesTable.id, params.data.expenseId));
  if (!existing) { res.status(404).json({ error: "Expense not found" }); return; }
  const [trip] = await db.select({ ownerId: tripsTable.ownerId }).from(tripsTable).where(eq(tripsTable.id, existing.tripId));
  if (!trip || trip.ownerId !== req.userId) { res.status(403).json({ error: "Forbidden" }); return; }

  await db.update(expensesTable).set({ deletedAt: new Date() }).where(eq(expensesTable.id, params.data.expenseId));
  res.status(204).send();
});

export default router;
