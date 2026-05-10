import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, CheckSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useListChecklistItems, getListChecklistItemsQueryKey } from "@workspace/api-client-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";

export default function TripChecklist() {
  const [, params] = useRoute("/trips/:id/checklist");
  const tripId = Number(params?.id);

  const { data: items, isLoading } = useListChecklistItems(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getListChecklistItemsQueryKey(tripId)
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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Packing Checklist</h1>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Add Item
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {items && items.length > 0 ? (
            items.map(item => (
              <Card key={item.id}>
                <CardContent className="p-4 flex items-center gap-3">
                  <Checkbox checked={item.isPacked} />
                  <div className="flex-1">
                    <p className={`font-medium ${item.isPacked ? 'line-through text-muted-foreground' : ''}`}>
                      {item.itemName}
                    </p>
                    <p className="text-xs text-muted-foreground">{item.category}</p>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
              <CheckSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">Your checklist is empty.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
