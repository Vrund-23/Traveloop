import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, Loader2, CheckSquare, Trash2, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useListChecklistItems, getListChecklistItemsQueryKey,
  useCreateChecklistItem,
  useUpdateChecklistItem,
  useDeleteChecklistItem,
  useResetChecklist,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

const CATEGORIES = ["clothing", "documents", "electronics", "toiletries", "medications", "food", "gear", "other"];

const TEMPLATES: Record<string, { itemName: string; category: string }[]> = {
  "🏖️ Beach Trip": [
    { itemName: "Passport / ID", category: "documents" },
    { itemName: "Sunscreen SPF 50", category: "toiletries" },
    { itemName: "Sunglasses", category: "clothing" },
    { itemName: "Swimsuit", category: "clothing" },
    { itemName: "Beach towel", category: "gear" },
    { itemName: "Flip flops", category: "clothing" },
    { itemName: "Waterproof phone case", category: "electronics" },
    { itemName: "After-sun lotion", category: "toiletries" },
    { itemName: "Insect repellent", category: "toiletries" },
  ],
  "🏙️ City Break": [
    { itemName: "Passport / ID", category: "documents" },
    { itemName: "Travel insurance", category: "documents" },
    { itemName: "Comfortable walking shoes", category: "clothing" },
    { itemName: "City map / guidebook", category: "other" },
    { itemName: "Portable charger", category: "electronics" },
    { itemName: "Earphones", category: "electronics" },
    { itemName: "Light jacket", category: "clothing" },
    { itemName: "Reusable water bottle", category: "gear" },
    { itemName: "Credit card & cash", category: "documents" },
  ],
  "🏕️ Adventure": [
    { itemName: "Passport / ID", category: "documents" },
    { itemName: "First aid kit", category: "medications" },
    { itemName: "Hiking boots", category: "clothing" },
    { itemName: "Thermal layers", category: "clothing" },
    { itemName: "Rain jacket", category: "clothing" },
    { itemName: "Headlamp + batteries", category: "gear" },
    { itemName: "Trekking poles", category: "gear" },
    { itemName: "Water purification tablets", category: "food" },
    { itemName: "Emergency whistle", category: "gear" },
    { itemName: "Sunscreen", category: "toiletries" },
  ],
};

export default function TripChecklist() {
  const [, params] = useRoute("/trips/:id/checklist");
  const tripId = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: items = [], isLoading } = useListChecklistItems(tripId, {
    query: { enabled: !!tripId, queryKey: getListChecklistItemsQueryKey(tripId) },
  });

  const invalidate = () => qc.invalidateQueries({ queryKey: getListChecklistItemsQueryKey(tripId) });

  const createItem = useCreateChecklistItem();
  const updateItem = useUpdateChecklistItem();
  const deleteItem = useDeleteChecklistItem();
  const resetChecklist = useResetChecklist();

  const [open, setOpen] = useState(false);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("clothing");

  const handleAdd = async () => {
    if (!itemName.trim()) { toast({ title: "Please enter an item name", variant: "destructive" }); return; }
    try {
      await createItem.mutateAsync({ tripId, data: { itemName: itemName.trim(), category } });
      toast({ title: "Item added!" });
      setOpen(false); setItemName(""); setCategory("clothing");
      invalidate();
    } catch {
      toast({ title: "Failed to add item", variant: "destructive" });
    }
  };

  const handleToggle = async (id: number, isPacked: boolean) => {
    try {
      await updateItem.mutateAsync({ itemId: id, data: { isPacked: !isPacked } });
      invalidate();
    } catch {
      toast({ title: "Failed to update item", variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteItem.mutateAsync({ itemId: id });
      invalidate();
    } catch {
      toast({ title: "Failed to delete item", variant: "destructive" });
    }
  };

  const handleReset = async () => {
    try {
      await resetChecklist.mutateAsync({ tripId });
      toast({ title: "Checklist reset — all items unpacked" });
      invalidate();
    } catch {
      toast({ title: "Failed to reset checklist", variant: "destructive" });
    }
  };

  const [loadingTemplate, setLoadingTemplate] = useState(false);
  const handleLoadTemplate = async (templateName: string) => {
    setLoadingTemplate(true);
    try {
      const templateItems = TEMPLATES[templateName];
      const existingNames = new Set(items.map(i => i.itemName.toLowerCase()));
      const toAdd = templateItems.filter(t => !existingNames.has(t.itemName.toLowerCase()));
      await Promise.all(toAdd.map(item => createItem.mutateAsync({ tripId, data: item })));
      toast({ title: `${templateName} template loaded!`, description: `Added ${toAdd.length} items.` });
      invalidate();
    } catch {
      toast({ title: "Failed to load template", variant: "destructive" });
    } finally {
      setLoadingTemplate(false);
    }
  };

  const packedCount = items.filter(i => i.isPacked).length;
  const grouped = CATEGORIES.reduce<Record<string, typeof items>>((acc, cat) => {
    const catItems = items.filter(i => i.category === cat);
    if (catItems.length > 0) acc[cat] = catItems;
    return acc;
  }, {});
  const otherItems = items.filter(i => !CATEGORIES.includes(i.category));
  if (otherItems.length > 0) grouped["other"] = [...(grouped["other"] || []), ...otherItems];

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Packing Checklist</h1>
          {items.length > 0 && (
            <p className="text-sm text-muted-foreground">{packedCount} of {items.length} packed</p>
          )}
        </div>
        <div className="flex gap-2">
          {items.length > 0 && (
            <Button variant="outline" size="sm" onClick={handleReset} disabled={resetChecklist.isPending}>
              <RotateCcw className="h-4 w-4 mr-1" /> Reset
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" disabled={loadingTemplate}>
                {loadingTemplate ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
                Templates
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {Object.keys(TEMPLATES).map(name => (
                <DropdownMenuItem key={name} onClick={() => handleLoadTemplate(name)}>
                  {name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Item
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : items.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
          <CheckSquare className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="font-semibold text-lg mb-1">Checklist empty</h3>
          <p className="text-muted-foreground mb-4">Add items you need to pack for this trip.</p>
          <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add First Item</Button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Progress bar */}
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium">{packedCount} packed</span>
                <span className="text-muted-foreground">{items.length - packedCount} remaining</span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div className="bg-primary rounded-full h-2 transition-all" style={{ width: `${items.length ? (packedCount / items.length) * 100 : 0}%` }} />
              </div>
            </CardContent>
          </Card>

          {Object.entries(grouped).map(([cat, catItems]) => (
            <Card key={cat}>
              <CardHeader className="p-4 pb-2">
                <CardTitle className="text-sm flex items-center gap-2 capitalize">
                  {cat}
                  <Badge variant="secondary" className="text-xs">{catItems.filter(i => i.isPacked).length}/{catItems.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-1">
                {catItems.map(item => (
                  <div key={item.id} className="flex items-center gap-3 py-2 group">
                    <Checkbox
                      checked={item.isPacked}
                      onCheckedChange={() => handleToggle(item.id, item.isPacked)}
                      className="shrink-0"
                    />
                    <span className={`flex-1 text-sm ${item.isPacked ? "line-through text-muted-foreground" : ""}`}>
                      {item.itemName}
                    </span>
                    <Button
                      variant="ghost" size="icon"
                      className="h-7 w-7 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                      onClick={() => handleDelete(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Item Dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Checklist Item</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Item Name</Label>
              <Input placeholder="e.g. Passport, Sunscreen..." value={itemName} onChange={e => setItemName(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAdd()} className="mt-1" autoFocus />
            </div>
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={createItem.isPending}>
              {createItem.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
