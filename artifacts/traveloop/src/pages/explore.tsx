import { useState } from "react";
import {
  useSearchDestinations, getSearchDestinationsQueryKey,
  useGetTrendingDestinations, getGetTrendingDestinationsQueryKey,
  useSearchActivities,
  useListTrips, getListTripsQueryKey,
  useCreateStop,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { MapPin, Search, Loader2, Zap, Star, Clock, DollarSign, Info, X } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const ACTIVITY_CATEGORIES = [
  "sightseeing", "food", "adventure", "culture",
  "shopping", "nature", "nightlife", "sports", "wellness",
];

// ── Star Rating Display ────────────────────────────────────────────────────────
function StarRating({ rating, max = 5 }: { rating: number; max?: number }) {
  const filled = Math.round(rating);
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < filled ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"}`}
        />
      ))}
      <span className="text-xs text-muted-foreground ml-1">{rating.toFixed(1)}</span>
    </div>
  );
}

// ── Activity Detail Modal ──────────────────────────────────────────────────────
function ActivityDetailModal({ act, open, onClose }: { act: any; open: boolean; onClose: () => void }) {
  if (!act) return null;
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg">{act.title}</DialogTitle>
          <DialogDescription>Activity details</DialogDescription>
        </DialogHeader>
        {act.imageUrl && (
          <div className="h-48 rounded-lg overflow-hidden -mx-1">
            <img src={act.imageUrl} alt={act.title} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="space-y-4">
          {/* Category + Rating */}
          <div className="flex items-center gap-3 flex-wrap">
            {act.category && (
              <Badge variant="secondary" className="gap-1 capitalize">
                <Zap className="h-3 w-3" />{act.category}
              </Badge>
            )}
            {act.rating != null && <StarRating rating={Number(act.rating)} />}
          </div>

          {/* Description */}
          {act.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">{act.description}</p>
          )}

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            {act.estimatedCost != null && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                <DollarSign className="h-4 w-4 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Est. Cost</p>
                  <p className="text-sm font-semibold">${Number(act.estimatedCost).toFixed(0)}/person</p>
                </div>
              </div>
            )}
            {act.estimatedDurationMinutes != null && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-muted/50">
                <Clock className="h-4 w-4 text-blue-500 shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Duration</p>
                  <p className="text-sm font-semibold">
                    {act.estimatedDurationMinutes >= 60
                      ? `${(act.estimatedDurationMinutes / 60).toFixed(1)}h`
                      : `${act.estimatedDurationMinutes}min`}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} className="gap-1">
            <X className="h-4 w-4" /> Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────
export default function Explore() {
  const [search, setSearch] = useState("");
  const [actSearch, setActSearch] = useState("");
  const [actCategory, setActCategory] = useState("");
  const [maxCost, setMaxCost] = useState<number>(500);
  const [maxDuration, setMaxDuration] = useState<number>(480); // minutes
  const [showCostFilter, setShowCostFilter] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<any>(null);

  const debouncedSearch = useDebounce(search, 500);
  const debouncedActSearch = useDebounce(actSearch, 500);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: trending, isLoading: isLoadingTrending } = useGetTrendingDestinations({
    query: { queryKey: getGetTrendingDestinationsQueryKey() },
  });

  const { data: searchResults, isLoading: isLoadingSearch } = useSearchDestinations(
    { q: debouncedSearch },
    { query: { enabled: debouncedSearch.length > 0, queryKey: getSearchDestinationsQueryKey({ q: debouncedSearch }) } }
  );

  const { data: actResultsRaw = [], isLoading: isLoadingActs } = useSearchActivities(
    { q: debouncedActSearch || undefined, category: actCategory === "all" ? undefined : actCategory || undefined },
    { query: { queryKey: ["activities-explore", debouncedActSearch, actCategory] } }
  );

  // Client-side cost + duration filter
  const actResults = (actResultsRaw as any[]).filter((a: any) => {
    if (showCostFilter && a.estimatedCost != null && Number(a.estimatedCost) > maxCost) return false;
    if (showCostFilter && a.estimatedDurationMinutes != null && Number(a.estimatedDurationMinutes) > maxDuration) return false;
    return true;
  });

  const { data: tripsData } = useListTrips({}, { query: { queryKey: getListTripsQueryKey({}) } });
  const trips = tripsData?.trips || [];

  const [addToTripDest, setAddToTripDest] = useState<{ id: number; cityName: string } | null>(null);
  const [selectedTripId, setSelectedTripId] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const createStop = useCreateStop();

  const handleAddToTrip = async () => {
    if (!selectedTripId || !arrivalDate || !departureDate) {
      toast({ title: "Please fill all fields", variant: "destructive" }); return;
    }
    try {
      await createStop.mutateAsync({
        tripId: Number(selectedTripId),
        data: { destinationId: addToTripDest!.id, arrivalDate, departureDate },
      });
      toast({ title: `${addToTripDest?.cityName} added to your trip!` });
      setAddToTripDest(null); setSelectedTripId(""); setArrivalDate(""); setDepartureDate("");
      qc.invalidateQueries({ queryKey: getListTripsQueryKey({}) });
    } catch {
      toast({ title: "Failed to add to trip", variant: "destructive" });
    }
  };

  const destinations = debouncedSearch ? (searchResults || []) : (trending || []);
  const destLoading = debouncedSearch ? isLoadingSearch : isLoadingTrending;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Explore</h1>
        <p className="text-muted-foreground mt-1">Discover destinations and activities for your next adventure</p>
      </div>

      <Tabs defaultValue="destinations">
        <TabsList className="mb-4">
          <TabsTrigger value="destinations">Destinations</TabsTrigger>
          <TabsTrigger value="activities">Activities</TabsTrigger>
        </TabsList>

        {/* ── Destinations Tab ── */}
        <TabsContent value="destinations" className="space-y-6">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search cities, countries..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-12 h-12 rounded-xl bg-card shadow-sm border-border/50"
            />
          </div>

          <div>
            <h2 className="text-lg font-bold mb-4">{debouncedSearch ? "Search Results" : "Trending Destinations"}</h2>
            {destLoading ? (
              <div className="flex items-center justify-center h-32"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : destinations.length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {destinations.map((dest, i) => (
                  <DestinationCard key={dest.id} dest={dest} index={i} onAddToTrip={() => setAddToTripDest({ id: dest.id, cityName: dest.cityName })} />
                ))}
              </div>
            ) : debouncedSearch ? (
              <div className="text-center py-12 text-muted-foreground">No destinations found for "{debouncedSearch}"</div>
            ) : null}
          </div>
        </TabsContent>

        {/* ── Activities Tab ── */}
        <TabsContent value="activities" className="space-y-5">
          {/* Search + Category filter row */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-3xl">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search activities, sightseeing, food tours..."
                value={actSearch}
                onChange={e => setActSearch(e.target.value)}
                className="pl-12 h-12 rounded-xl bg-card shadow-sm border-border/50"
              />
            </div>
            <Select value={actCategory || "all"} onValueChange={v => setActCategory(v === "all" ? "" : v)}>
              <SelectTrigger className="h-12 w-full sm:w-44 rounded-xl bg-card border-border/50">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {ACTIVITY_CATEGORIES.map(c => (
                  <SelectItem key={c} value={c} className="capitalize">{c.charAt(0).toUpperCase() + c.slice(1)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant={showCostFilter ? "default" : "outline"}
              className="h-12 gap-2 shrink-0"
              onClick={() => setShowCostFilter(v => !v)}
            >
              <DollarSign className="h-4 w-4" />
              {showCostFilter ? "Filters On" : "More Filters"}
            </Button>
          </div>

          {/* Cost + Duration sliders */}
          {showCostFilter && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              className="p-4 rounded-xl border bg-card/60 grid sm:grid-cols-2 gap-6 max-w-3xl">
              <div>
                <Label className="flex items-center gap-1 mb-3 text-sm">
                  <DollarSign className="h-3.5 w-3.5" /> Max Cost: <span className="font-bold text-primary ml-1">${maxCost}</span>
                </Label>
                <Slider min={0} max={500} step={10} value={[maxCost]} onValueChange={([v]) => setMaxCost(v)} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>$0</span><span>$500+</span></div>
              </div>
              <div>
                <Label className="flex items-center gap-1 mb-3 text-sm">
                  <Clock className="h-3.5 w-3.5" /> Max Duration: <span className="font-bold text-primary ml-1">
                    {maxDuration >= 60 ? `${(maxDuration / 60).toFixed(0)}h` : `${maxDuration}min`}
                  </span>
                </Label>
                <Slider min={30} max={480} step={30} value={[maxDuration]} onValueChange={([v]) => setMaxDuration(v)} className="w-full" />
                <div className="flex justify-between text-xs text-muted-foreground mt-1"><span>30min</span><span>8h+</span></div>
              </div>
            </motion.div>
          )}

          {/* Results */}
          {isLoadingActs ? (
            <div className="flex items-center justify-center h-32"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : actResults.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {actResults.map((act: any, i: number) => (
                <motion.div key={act.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card
                    className="h-full border-border/50 hover:shadow-md transition-all cursor-pointer group"
                    onClick={() => setSelectedActivity(act)}
                  >
                    {act.imageUrl ? (
                      <div className="h-36 overflow-hidden rounded-t-xl">
                        <img src={act.imageUrl} alt={act.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                      </div>
                    ) : (
                      <div className="h-24 rounded-t-xl bg-gradient-to-br from-primary/10 to-violet-500/10 flex items-center justify-center">
                        <Zap className="h-8 w-8 text-primary/30" />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors">{act.title}</h3>
                        <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                      </div>

                      {/* Category badge */}
                      {act.category && (
                        <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full mb-2 capitalize">
                          <Zap className="h-2.5 w-2.5" />{act.category}
                        </span>
                      )}

                      {/* Description */}
                      {act.description && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{act.description}</p>
                      )}

                      {/* Star ratings */}
                      {act.rating != null && (
                        <div className="mb-2">
                          <StarRating rating={Number(act.rating)} />
                        </div>
                      )}

                      {/* Cost + Duration */}
                      <div className="flex items-center gap-3 mt-2 flex-wrap">
                        {act.estimatedCost != null && (
                          <span className="text-xs flex items-center gap-0.5 text-emerald-600 font-medium">
                            <DollarSign className="h-3 w-3" />${Number(act.estimatedCost).toFixed(0)}/person
                          </span>
                        )}
                        {act.estimatedDurationMinutes != null && (
                          <span className="text-xs flex items-center gap-0.5 text-blue-500">
                            <Clock className="h-3 w-3" />
                            {act.estimatedDurationMinutes >= 60
                              ? `${(act.estimatedDurationMinutes / 60).toFixed(0)}h`
                              : `${act.estimatedDurationMinutes}min`}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16 text-muted-foreground">
              <Zap className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>{debouncedActSearch ? `No activities found for "${debouncedActSearch}"` : "Search for activities or select a category to explore"}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Activity Detail Modal ── */}
      <ActivityDetailModal
        act={selectedActivity}
        open={!!selectedActivity}
        onClose={() => setSelectedActivity(null)}
      />

      {/* ── Add to Trip Dialog ── */}
      <Dialog open={!!addToTripDest} onOpenChange={v => !v && setAddToTripDest(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add {addToTripDest?.cityName} to a Trip</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Select Trip</Label>
              <Select value={selectedTripId} onValueChange={setSelectedTripId}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Choose a trip..." /></SelectTrigger>
                <SelectContent>
                  {trips.length === 0 && <SelectItem value="_none" disabled>No trips yet — create one first</SelectItem>}
                  {trips.map((t: any) => <SelectItem key={t.id} value={String(t.id)}>{t.title}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Arrival</Label>
                <Input type="date" value={arrivalDate} onChange={e => setArrivalDate(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Departure</Label>
                <Input type="date" value={departureDate} onChange={e => setDepartureDate(e.target.value)} className="mt-1" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddToTripDest(null)}>Cancel</Button>
            <Button onClick={handleAddToTrip} disabled={createStop.isPending}>
              {createStop.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add to Trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Destination Card ───────────────────────────────────────────────────────────
function DestinationCard({ dest, index, onAddToTrip }: { dest: any; index: number; onAddToTrip: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: index * 0.05 }}>
      <Card className="overflow-hidden h-full border-border/50 hover:shadow-md transition-all group">
        <div className="h-44 relative overflow-hidden bg-muted">
          {dest.imageUrl ? (
            <img src={dest.imageUrl} alt={dest.cityName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <MapPin className="h-8 w-8" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
          <div className="absolute bottom-3 left-3 right-3 text-white">
            <h3 className="font-bold text-base leading-tight">{dest.cityName}</h3>
            <p className="text-white/80 text-xs">{dest.countryName}</p>
          </div>
          {dest.bestSeason && (
            <div className="absolute top-2 right-2">
              <Badge className="bg-black/40 text-white border-white/20 text-xs capitalize">{dest.bestSeason}</Badge>
            </div>
          )}
        </div>
        <CardContent className="p-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-2">
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              Pop. {dest.popularityScore ?? "—"}/100
            </span>
            {dest.costIndex != null && (
              <span className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />Cost {dest.costIndex}/100
              </span>
            )}
          </div>
          {dest.description && <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{dest.description}</p>}
          <Button className="w-full" size="sm" onClick={onAddToTrip}>
            <MapPin className="h-3.5 w-3.5 mr-1" /> Add to Trip
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
