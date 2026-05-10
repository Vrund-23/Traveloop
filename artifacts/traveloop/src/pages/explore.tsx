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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MapPin, Search, Loader2, Zap, Star } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

export default function Explore() {
  const [search, setSearch] = useState("");
  const [actSearch, setActSearch] = useState("");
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

  const { data: actResults = [], isLoading: isLoadingActs } = useSearchActivities(
    { q: debouncedActSearch || undefined },
    { query: { queryKey: ["activities-explore", debouncedActSearch] } }
  );

  const { data: tripsData } = useListTrips({}, {
    query: { queryKey: getListTripsQueryKey({}) },
  });
  const trips = tripsData?.trips || [];

  // Add to Trip dialog state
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

        <TabsContent value="activities" className="space-y-6">
          <div className="relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              placeholder="Search activities, sightseeing, food tours..."
              value={actSearch}
              onChange={e => setActSearch(e.target.value)}
              className="pl-12 h-12 rounded-xl bg-card shadow-sm border-border/50"
            />
          </div>

          {isLoadingActs ? (
            <div className="flex items-center justify-center h-32"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : actResults.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
              {actResults.map((act: any, i: number) => (
                <motion.div key={act.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="h-full border-border/50 hover:shadow-md transition-all">
                    {act.imageUrl && (
                      <div className="h-36 overflow-hidden rounded-t-xl">
                        <img src={act.imageUrl} alt={act.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <CardContent className="p-4">
                      <h3 className="font-semibold text-sm mb-1">{act.name}</h3>
                      {act.category && <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full mb-2"><Zap className="h-2.5 w-2.5" />{act.category}</span>}
                      {act.description && <p className="text-xs text-muted-foreground line-clamp-2">{act.description}</p>}
                      <div className="flex items-center justify-between mt-3">
                        {act.averageCost != null && <span className="text-xs text-muted-foreground">~${act.averageCost}/person</span>}
                        {act.durationHours != null && <span className="text-xs text-muted-foreground">{act.durationHours}h</span>}
                        {act.popularityScore != null && (
                          <span className="text-xs flex items-center gap-0.5 text-amber-500"><Star className="h-3 w-3 fill-current" />{act.popularityScore}</span>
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
              <p>{debouncedActSearch ? `No activities found for "${debouncedActSearch}"` : "Search for activities to explore"}</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Add to Trip Dialog */}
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
        </div>
        <CardContent className="p-4">
          <div className="flex justify-between text-xs text-muted-foreground mb-3">
            <span>Popularity: {dest.popularityScore}/100</span>
            <span>Cost index: {dest.costIndex}/100</span>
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
