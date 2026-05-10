import { useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, MapPin, Loader2, Trash2, ChevronDown, ChevronUp, Clock, ArrowUp, ArrowDown, Calendar, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetItinerary, getGetItineraryQueryKey,
  useListStops, getListStopsQueryKey,
  useCreateStop, useDeleteStop, useReorderStops,
  useCreateDay,
  useAddDayActivity, useDeleteDayActivity,
  useSearchDestinations, useSearchActivities,
} from "@workspace/api-client-react";
import { useMutation } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";
import type { Stop, ItineraryDay } from "@workspace/api-client-react";

export default function TripItinerary() {
  const [, params] = useRoute("/trips/:id/itinerary");
  const tripId = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: itinerary = [], isLoading: loadingDays } = useGetItinerary(tripId, {
    query: { enabled: !!tripId, queryKey: getGetItineraryQueryKey(tripId) },
  });
  const { data: stops = [], isLoading: loadingStops } = useListStops(tripId, {
    query: { enabled: !!tripId, queryKey: getListStopsQueryKey(tripId) },
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: getListStopsQueryKey(tripId) });
    qc.invalidateQueries({ queryKey: getGetItineraryQueryKey(tripId) });
  };

  // Add Stop dialog
  const [addStopOpen, setAddStopOpen] = useState(false);
  const [destSearch, setDestSearch] = useState("");
  const debouncedDestSearch = useDebounce(destSearch, 400);
  const [selectedDestId, setSelectedDestId] = useState<number | null>(null);
  const [selectedDestName, setSelectedDestName] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const createStop = useCreateStop();

  const { data: destResults = [] } = useSearchDestinations(
    { q: debouncedDestSearch },
    { query: { enabled: debouncedDestSearch.length > 1, queryKey: ["dest-search", debouncedDestSearch] } }
  );

  const handleAddStop = async () => {
    if (!arrivalDate || !departureDate) {
      toast({ title: "Please fill arrival and departure dates", variant: "destructive" }); return;
    }
    try {
      await createStop.mutateAsync({ tripId, data: { destinationId: selectedDestId || undefined, arrivalDate, departureDate } });
      toast({ title: "Stop added!" });
      setAddStopOpen(false);
      setDestSearch(""); setSelectedDestId(null); setSelectedDestName("");
      setArrivalDate(""); setDepartureDate("");
      invalidate();
    } catch {
      toast({ title: "Failed to add stop", variant: "destructive" });
    }
  };

  // Add Day dialog
  const [addDayStop, setAddDayStop] = useState<Stop | null>(null);
  const [dayDate, setDayDate] = useState("");
  const [dayTheme, setDayTheme] = useState("");
  const createDay = useCreateDay();

  const handleAddDay = async () => {
    if (!dayDate) { toast({ title: "Please choose a date", variant: "destructive" }); return; }
    const stopDays = itinerary.filter(d => d.stopId === addDayStop?.id);
    const dayNumber = stopDays.length + 1;
    try {
      await createDay.mutateAsync({ data: { tripId, stopId: addDayStop?.id, dayNumber, date: dayDate, theme: dayTheme || undefined } });
      toast({ title: "Day added!" });
      setAddDayStop(null); setDayDate(""); setDayTheme("");
      invalidate();
    } catch {
      toast({ title: "Failed to add day", variant: "destructive" });
    }
  };

  // Add Activity dialog
  const [addActivityDay, setAddActivityDay] = useState<ItineraryDay | null>(null);
  const [actSearch, setActSearch] = useState("");
  const debouncedActSearch = useDebounce(actSearch, 400);
  const [selectedActId, setSelectedActId] = useState<number | null>(null);
  const [selectedActName, setSelectedActName] = useState("");
  const [actStartTime, setActStartTime] = useState("");
  const [actNotes, setActNotes] = useState("");
  const addActivity = useAddDayActivity();

  const { data: actResults = [] } = useSearchActivities(
    { q: debouncedActSearch },
    { query: { enabled: debouncedActSearch.length > 1, queryKey: ["act-search", debouncedActSearch] } }
  );

  const handleAddActivity = async () => {
    if (!selectedActId) { toast({ title: "Please select an activity", variant: "destructive" }); return; }
    const dayActs = addActivityDay?.activities || [];
    try {
      await addActivity.mutateAsync({
        data: { itineraryDayId: addActivityDay!.id, activityId: selectedActId, startTime: actStartTime || undefined, customNotes: actNotes || undefined, sortOrder: dayActs.length },
      });
      toast({ title: "Activity added!" });
      setAddActivityDay(null); setActSearch(""); setSelectedActId(null); setSelectedActName(""); setActStartTime(""); setActNotes("");
      invalidate();
    } catch {
      toast({ title: "Failed to add activity", variant: "destructive" });
    }
  };

  const deleteStop = useDeleteStop();
  const handleDeleteStop = async (stopId: number) => {
    try {
      await deleteStop.mutateAsync({ stopId });
      toast({ title: "Stop removed" });
      invalidate();
    } catch { toast({ title: "Failed to remove stop", variant: "destructive" }); }
  };

  const deleteDay = useMutation({
    mutationFn: (dayId: number) => customFetch(`/api/v1/days/${dayId}`, { method: "DELETE" }),
  });
  const handleDeleteDay = async (dayId: number) => {
    try {
      await deleteDay.mutateAsync(dayId);
      toast({ title: "Day removed" });
      invalidate();
    } catch { toast({ title: "Failed to remove day", variant: "destructive" }); }
  };

  const deleteActivity = useDeleteDayActivity();
  const handleDeleteActivity = async (id: number) => {
    try {
      await deleteActivity.mutateAsync({ id });
      toast({ title: "Activity removed" });
      invalidate();
    } catch { toast({ title: "Failed to remove activity", variant: "destructive" }); }
  };

  // Stop reorder
  const reorderStops = useReorderStops();
  const handleMoveStop = async (idx: number, direction: "up" | "down") => {
    const newStops = [...stops];
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= newStops.length) return;
    [newStops[idx], newStops[targetIdx]] = [newStops[targetIdx], newStops[idx]];
    try {
      await reorderStops.mutateAsync({ tripId, data: { stopIds: newStops.map(s => s.id) } });
      invalidate();
    } catch { toast({ title: "Failed to reorder stops", variant: "destructive" }); }
  };

  const [expandedStops, setExpandedStops] = useState<Record<number, boolean>>({});
  const toggleStop = (id: number) => setExpandedStops(p => ({ ...p, [id]: !p[id] }));

  // View mode
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  const loading = loadingDays || loadingStops;

  // Calendar view helpers
  const calendarDays = [...itinerary].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/trips/${tripId}`}><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">Itinerary Builder</h1>
          <p className="text-sm text-muted-foreground">{stops.length} stop{stops.length !== 1 ? "s" : ""} · {itinerary.length} days planned</p>
        </div>
        <div className="flex gap-2">
          <Button variant={viewMode === "list" ? "default" : "outline"} size="sm" onClick={() => setViewMode("list")}>
            <List className="h-4 w-4" />
          </Button>
          <Button variant={viewMode === "calendar" ? "default" : "outline"} size="sm" onClick={() => setViewMode("calendar")}>
            <Calendar className="h-4 w-4" />
          </Button>
          <Button onClick={() => setAddStopOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Stop
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
      ) : stops.length === 0 ? (
        <div className="p-12 text-center border-2 border-dashed rounded-xl bg-muted/20">
          <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-3 opacity-50" />
          <h3 className="font-semibold text-lg mb-1">No stops yet</h3>
          <p className="text-muted-foreground mb-4">Add your first destination to start building your itinerary.</p>
          <Button onClick={() => setAddStopOpen(true)}><Plus className="h-4 w-4 mr-2" /> Add First Stop</Button>
        </div>
      ) : viewMode === "calendar" ? (
        // -- Calendar View --
        <div className="space-y-3">
          <h2 className="text-base font-semibold text-muted-foreground">Calendar View &mdash; {calendarDays.length} days planned</h2>
          {calendarDays.length === 0 ? (
            <div className="p-8 text-center border border-dashed rounded-xl text-muted-foreground text-sm">
              No days planned yet. Switch to List view to add days.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {calendarDays.map(day => {
                const stop = stops.find(s => s.id === day.stopId);
                return (
                  <Card key={day.id} className="border-border/50">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="text-xs font-bold text-primary uppercase tracking-wider">
                            {new Date(day.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                          </p>
                          <p className="text-sm font-semibold mt-0.5">
                            Day {day.dayNumber} {day.theme && <span className="text-muted-foreground font-normal"> - {day.theme}</span>}
                          </p>
                          {stop?.destination && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <MapPin className="h-3 w-3" />{stop.destination.cityName}
                            </p>
                          )}
                        </div>
                        <Badge variant="secondary" className="text-xs">{day.activities?.length || 0} acts</Badge>
                      </div>
                      {day.activities && day.activities.length > 0 ? (
                        <ul className="space-y-1 mt-2">
                          {day.activities.map(act => (
                            <li key={act.id} className="text-xs text-muted-foreground flex items-center gap-1.5">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                              {act.activity?.title || "Custom activity"}
                              {act.startTime && <span className="ml-auto text-[10px] opacity-60">{act.startTime}</span>}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted-foreground italic mt-1">No activities</p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        // -- List View --
        <div className="space-y-4">
          {stops.map((stop, idx) => {
            const stopDays = itinerary.filter(d => d.stopId === stop.id);
            const isOpen = expandedStops[stop.id] !== false;
            return (
              <Card key={stop.id} className="border-border/60">
                <CardHeader className="p-4 pb-0">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold shrink-0">
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-base">{stop.destination?.cityName || "Unknown City"}</h3>
                      <p className="text-xs text-muted-foreground">
                        {new Date(stop.arrivalDate).toLocaleDateString()} → {new Date(stop.departureDate).toLocaleDateString()}
                        {stop.destination?.countryName && ` · ${stop.destination.countryName}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Move up" disabled={idx === 0} onClick={() => handleMoveStop(idx, "up")}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7" title="Move down" disabled={idx === stops.length - 1} onClick={() => handleMoveStop(idx, "down")}>
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => setAddDayStop(stop)}>
                        <Plus className="h-3 w-3 mr-1" /> Day
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleStop(stop.id)}>
                        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDeleteStop(stop.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {isOpen && (
                  <CardContent className="p-4 pt-3">
                    {stopDays.length === 0 ? (
                      <div className="text-sm text-muted-foreground text-center py-4 border border-dashed rounded-lg">
                        No days planned for this stop. <button className="text-primary underline" onClick={() => setAddDayStop(stop)}>Add a day</button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {stopDays.map(day => (
                          <div key={day.id} className="rounded-lg border bg-muted/20 p-3">
                            <div className="flex items-center justify-between mb-2">
                              <div>
                                <span className="text-sm font-semibold">Day {day.dayNumber} — {new Date(day.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}</span>
                                {day.theme && <span className="ml-2 text-xs text-primary">✦ {day.theme}</span>}
                              </div>
                              <div className="flex gap-1">
                                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setAddActivityDay(day)}>
                                  <Plus className="h-3 w-3 mr-1" /> Activity
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => handleDeleteDay(day.id)}>
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                            {day.activities && day.activities.length > 0 ? (
                              <div className="space-y-1.5 mt-2">
                                {day.activities.map(act => (
                                  <div key={act.id} className="flex items-center gap-2 bg-background rounded-md px-3 py-2 border text-sm group">
                                    <div className="flex-1">
                                      <span className="font-medium">{act.activity?.title || "Custom activity"}</span>
                                      {act.startTime && <span className="ml-2 text-xs text-muted-foreground flex-inline items-center"><Clock className="inline h-3 w-3 mr-0.5" />{act.startTime}</span>}
                                      {act.customNotes && <p className="text-xs text-muted-foreground mt-0.5">{act.customNotes}</p>}
                                    </div>
                                    {act.customCost != null && <span className="text-xs font-medium text-primary">${act.customCost}</span>}
                                    <Button variant="ghost" size="icon" className="h-6 w-6 opacity-0 group-hover:opacity-100 text-destructive" onClick={() => handleDeleteActivity(act.id)}>
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-muted-foreground italic">No activities yet.</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Stop Dialog */}
      <Dialog open={addStopOpen} onOpenChange={setAddStopOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add a Stop</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Search Destination</Label>
              <Input placeholder="Paris, Tokyo, Bali..." value={destSearch} onChange={e => { setDestSearch(e.target.value); setSelectedDestId(null); setSelectedDestName(""); }} className="mt-1" />
              {selectedDestName && <p className="text-sm text-primary mt-1 font-medium">✓ {selectedDestName}</p>}
              {destResults.length > 0 && !selectedDestId && (
                <div className="mt-2 border rounded-lg max-h-40 overflow-y-auto">
                  {destResults.map(d => (
                    <button key={d.id} className="w-full text-left px-3 py-2 hover:bg-muted text-sm flex items-center gap-2" onClick={() => { setSelectedDestId(d.id); setSelectedDestName(`${d.cityName}, ${d.countryName}`); setDestSearch(`${d.cityName}, ${d.countryName}`); }}>
                      <MapPin className="h-3 w-3 text-muted-foreground" />{d.cityName}, {d.countryName}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Arrival Date</Label>
                <Input type="date" value={arrivalDate} onChange={e => setArrivalDate(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Departure Date</Label>
                <Input type="date" value={departureDate} onChange={e => setDepartureDate(e.target.value)} className="mt-1" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddStopOpen(false)}>Cancel</Button>
            <Button onClick={handleAddStop} disabled={createStop.isPending}>
              {createStop.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add Stop
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Day Dialog */}
      <Dialog open={!!addDayStop} onOpenChange={v => !v && setAddDayStop(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Add Day — {addDayStop?.destination?.cityName || "Stop"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Date</Label>
              <Input type="date" value={dayDate} onChange={e => setDayDate(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label>Theme <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input placeholder="e.g. Beach Day, Museums & Art..." value={dayTheme} onChange={e => setDayTheme(e.target.value)} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDayStop(null)}>Cancel</Button>
            <Button onClick={handleAddDay} disabled={createDay.isPending}>
              {createDay.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add Day
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Activity Dialog */}
      <Dialog open={!!addActivityDay} onOpenChange={v => !v && setAddActivityDay(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Add Activity — Day {addActivityDay?.dayNumber}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Search Activity</Label>
              <Input placeholder="Sightseeing, food tour, museum..." value={actSearch} onChange={e => { setActSearch(e.target.value); setSelectedActId(null); setSelectedActName(""); }} className="mt-1" />
              {selectedActName && <p className="text-sm text-primary mt-1 font-medium">✓ {selectedActName}</p>}
              {actResults.length > 0 && !selectedActId && (
                <div className="mt-2 border rounded-lg max-h-40 overflow-y-auto">
                  {actResults.map((a: any) => (
                    <button key={a.id} className="w-full text-left px-3 py-2 hover:bg-muted text-sm" onClick={() => { setSelectedActId(a.id); setSelectedActName(a.name); setActSearch(a.name); }}>
                      {a.name} {a.category && <span className="text-xs text-muted-foreground">· {a.category}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Start Time <span className="text-muted-foreground text-xs">(optional)</span></Label>
                <Input type="time" value={actStartTime} onChange={e => setActStartTime(e.target.value)} className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Notes <span className="text-muted-foreground text-xs">(optional)</span></Label>
              <Input placeholder="Any notes..." value={actNotes} onChange={e => setActNotes(e.target.value)} className="mt-1" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddActivityDay(null)}>Cancel</Button>
            <Button onClick={handleAddActivity} disabled={addActivity.isPending}>
              {addActivity.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Add Activity
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
