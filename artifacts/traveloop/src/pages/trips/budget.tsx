import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, Wallet, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetBudget, getGetBudgetQueryKey,
  useListExpenses, getListExpensesQueryKey,
  useCreateExpense, useDeleteExpense,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

const CATEGORIES = ["accommodation", "transport", "food", "activities", "shopping", "health", "other"];
const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f97316", "#eab308", "#22c55e", "#06b6d4"];

export default function TripBudget() {
  const [, params] = useRoute("/trips/:id/budget");
  const tripId = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: budget, isLoading: isLoadingBudget } = useGetBudget(tripId, {
    query: { enabled: !!tripId, queryKey: getGetBudgetQueryKey(tripId) },
  });
  const { data: expenses = [], isLoading: isLoadingExpenses } = useListExpenses(tripId, {
    query: { enabled: !!tripId, queryKey: getListExpensesQueryKey(tripId) },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getGetBudgetQueryKey(tripId) });
    qc.invalidateQueries({ queryKey: getListExpensesQueryKey(tripId) });
  };

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("food");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState("");
  const createExpense = useCreateExpense();
  const deleteExpense = useDeleteExpense();

  const handleAdd = async () => {
    if (!amount || isNaN(Number(amount))) {
      toast({ title: "Please enter a valid amount", variant: "destructive" }); return;
    }
    try {
      await createExpense.mutateAsync({ tripId, data: { category, amount: Number(amount), currency, expenseDate, note: note || undefined } });
      toast({ title: "Expense added!" });
      setOpen(false);
      setCategory("food"); setAmount(""); setCurrency("USD"); setExpenseDate(new Date().toISOString().split("T")[0]); setNote("");
      invalidate();
    } catch {
      toast({ title: "Failed to add expense", variant: "destructive" });
    }
  };

  const handleDelete = async (expenseId: number) => {
    try {
      await deleteExpense.mutateAsync({ expenseId });
      toast({ title: "Expense deleted" });
      invalidate();
    } catch {
      toast({ title: "Failed to delete expense", variant: "destructive" });
    }
  };

  const totalBudget = budget?.totalBudget || 0;
  const totalSpent = budget?.totalSpent || 0;
  const remaining = budget?.remainingBudget ?? (totalBudget - totalSpent);
  const pct = totalBudget > 0 ? Math.min((totalSpent / totalBudget) * 100, 100) : 0;

  // Build pie chart data from budget categories
  const pieData: { name: string; value: number; pct: number }[] = budget?.byCategory?.map((c) => ({ name: c.category, value: c.amount, pct: c.percentage })) || [];

  // Build bar chart data by date
  const barData = Object.entries(
    expenses.reduce((acc: Record<string, number>, e) => {
      const d = new Date(e.expenseDate).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      acc[d] = (acc[d] || 0) + Number(e.amount);
      return acc;
    }, {})
  ).map(([date, amount]) => ({ date, amount }));

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Budget Tracker</h1>
        </div>
        <Button onClick={() => setOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Expense
        </Button>
      </div>

      {(isLoadingBudget || isLoadingExpenses) ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : (
        <div className="space-y-6">
          {/* Overview */}
          <Card>
            <CardHeader><CardTitle className="text-base">Budget Overview</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">Total Budget</p>
                  <p className="text-xl font-bold">${totalBudget.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Spent</p>
                  <p className="text-xl font-bold text-destructive">${totalSpent.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Remaining</p>
                  <p className={`text-xl font-bold ${remaining >= 0 ? "text-primary" : "text-destructive"}`}>${remaining.toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Avg / Day</p>
                  <p className="text-xl font-bold text-violet-500">${(budget?.dailyAverage ?? 0).toFixed(0)}</p>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1 text-muted-foreground">
                  <span>{pct.toFixed(0)}% used</span>
                  {pct >= 90 && <span className="text-destructive font-medium">⚠ Over budget alert</span>}
                </div>
                <Progress value={pct} className={pct >= 90 ? "[&>div]:bg-destructive" : ""} />
              </div>
            </CardContent>
          </Card>


          {/* Charts */}
          {expenses.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pieData.length > 0 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Spending by Category</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, pct }) => `${name} ${pct?.toFixed(0)}%`} labelLine={false}>
                          {pieData.map((_entry, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: any) => [`$${v}`, ""]} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
              {barData.length > 1 && (
                <Card>
                  <CardHeader><CardTitle className="text-sm">Daily Spending</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={barData}>
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip formatter={(v: any) => [`$${v}`, "Spent"]} />
                        <Bar dataKey="amount" fill="#6366f1" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* Expense List */}
          <div>
            <h2 className="text-lg font-bold mb-3">Expense Log</h2>
            {expenses.length > 0 ? (
              <div className="space-y-2">
                {expenses.map(e => (
                  <Card key={e.id} className="border-border/50">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: COLORS[CATEGORIES.indexOf(e.category) % COLORS.length] + "20" }}>
                        <span className="text-xs font-bold" style={{ color: COLORS[CATEGORIES.indexOf(e.category) % COLORS.length] }}>
                          {e.category.slice(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium capitalize">{e.category}</p>
                        <p className="text-xs text-muted-foreground">{new Date(e.expenseDate).toLocaleDateString()}{e.note && ` · ${e.note}`}</p>
                      </div>
                      <div className="font-bold text-base">${Number(e.amount).toLocaleString()} <span className="text-xs text-muted-foreground font-normal">{e.currency}</span></div>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(e.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="p-10 text-center border border-dashed rounded-xl bg-muted/20">
                <Wallet className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-50" />
                <p className="font-medium mb-1">No expenses yet</p>
                <p className="text-sm text-muted-foreground">Start tracking your spending to see charts and insights.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Expense Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Expense</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Amount</Label>
                <Input type="number" min="0" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Currency</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["USD", "EUR", "GBP", "JPY", "INR", "AUD", "CAD"].map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={expenseDate} onChange={e => setExpenseDate(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Note <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input placeholder="Hotel stay, dinner, taxi..." value={note} onChange={e => setNote(e.target.value)} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={createExpense.isPending}>
              {createExpense.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
