import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetBudget, getGetBudgetQueryKey, useListExpenses, getListExpensesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export default function TripBudget() {
  const [, params] = useRoute("/trips/:id/budget");
  const tripId = Number(params?.id);

  const { data: budget, isLoading: isLoadingBudget } = useGetBudget(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getGetBudgetQueryKey(tripId)
    }
  });

  const { data: expenses, isLoading: isLoadingExpenses } = useListExpenses(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getListExpensesQueryKey(tripId)
    }
  });

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}>
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Budget Tracker</h1>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Add Expense
        </Button>
      </div>

      {(isLoadingBudget || isLoadingExpenses) ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Total Budget</span>
                  <span className="font-semibold">${budget?.totalBudget || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Spent</span>
                  <span className="font-semibold text-destructive">${budget?.totalSpent || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Remaining</span>
                  <span className="font-semibold text-primary">${budget?.remainingBudget || 0}</span>
                </div>
                <Progress value={budget ? (budget.totalSpent / budget.totalBudget) * 100 : 0} className="mt-4" />
              </div>
            </CardContent>
          </Card>

          <div>
            <h2 className="text-xl font-bold mb-4">Expenses</h2>
            {expenses && expenses.length > 0 ? (
              <div className="space-y-4">
                {expenses.map((expense) => (
                  <Card key={expense.id}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="font-medium">{expense.category}</p>
                        <p className="text-sm text-muted-foreground">{new Date(expense.expenseDate).toLocaleDateString()}</p>
                        {expense.note && <p className="text-sm mt-1">{expense.note}</p>}
                      </div>
                      <div className="font-bold text-lg">
                        ${expense.amount} {expense.currency}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
                <Wallet className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-muted-foreground">No expenses recorded yet.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
