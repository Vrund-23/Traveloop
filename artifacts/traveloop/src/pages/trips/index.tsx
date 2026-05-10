import { useState } from "react";
import { Link } from "wouter";
import { useListTrips, getListTripsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MapPin, CalendarDays, Wallet, Plus, Search, Loader2, LayoutGrid, List } from "lucide-react";
import { motion } from "framer-motion";
import { useDebounce } from "@/hooks/use-debounce";

export default function TripsList() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);
  const [status, setStatus] = useState<string>("ALL");
  const [view, setView] = useState<"grid" | "list">("grid");

  const { data, isLoading } = useListTrips(
    { 
      status: status !== "ALL" ? status : undefined,
      search: debouncedSearch || undefined,
    },
    { 
      query: { 
        queryKey: getListTripsQueryKey({ 
          status: status !== "ALL" ? status : undefined,
          search: debouncedSearch || undefined,
        }) 
      } 
    }
  );

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">My Trips</h1>
          <p className="text-muted-foreground mt-1">Manage all your past, present, and future adventures.</p>
        </div>
        <Link href="/trips/new">
          <Button data-testid="button-create-trip">
            <Plus className="mr-2 h-4 w-4" />
            Create Trip
          </Button>
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-card p-4 rounded-xl border border-border/50 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search trips..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 w-full bg-background"
            data-testid="input-search-trips"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-[140px] bg-background" data-testid="select-status-filter">
              <SelectValue placeholder="All Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Status</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
              <SelectItem value="PLANNED">Planned</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="ARCHIVED">Archived</SelectItem>
            </SelectContent>
          </Select>

          <Tabs value={view} onValueChange={(v) => setView(v as "grid" | "list")} className="hidden sm:block">
            <TabsList className="grid w-full grid-cols-2 bg-background">
              <TabsTrigger value="grid" data-testid="tab-grid-view">
                <LayoutGrid className="h-4 w-4" />
              </TabsTrigger>
              <TabsTrigger value="list" data-testid="tab-list-view">
                <List className="h-4 w-4" />
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : data?.trips.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-xl border border-dashed">
          <div className="h-16 w-16 mx-auto bg-muted rounded-full flex items-center justify-center mb-4">
            <MapPin className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-semibold mb-2">No trips found</h3>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            {search || status !== "ALL" 
              ? "We couldn't find any trips matching your current filters."
              : "You haven't created any trips yet. Start planning your next adventure today!"}
          </p>
          {(search || status !== "ALL") ? (
            <Button variant="outline" onClick={() => { setSearch(""); setStatus("ALL"); }}>
              Clear Filters
            </Button>
          ) : (
            <Link href="/trips/new">
              <Button>Create your first trip</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className={view === "grid" 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" 
          : "flex flex-col gap-4"
        }>
          {data?.trips.map((trip, index) => (
            <motion.div
              key={trip.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link href={`/trips/${trip.id}`}>
                <Card className={`border-border/50 shadow-sm hover:shadow-md transition-all cursor-pointer overflow-hidden group h-full flex ${view === 'grid' ? 'flex-col' : 'flex-col sm:flex-row'}`}>
                  <div className={`relative bg-muted ${view === 'grid' ? 'h-48 w-full' : 'h-48 sm:h-auto sm:w-64 shrink-0'}`}>
                    {trip.coverImageUrl ? (
                      <img 
                        src={trip.coverImageUrl} 
                        alt={trip.title} 
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                        <MapPin className="h-8 w-8 opacity-50" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex gap-2">
                      <span className="inline-flex items-center rounded-full bg-background/90 backdrop-blur-sm px-2.5 py-0.5 text-xs font-semibold text-foreground shadow-sm">
                        {trip.status.replace('_', ' ')}
                      </span>
                    </div>
                  </div>
                  
                  <CardContent className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-xl font-bold group-hover:text-primary transition-colors mb-1 line-clamp-1">{trip.title}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-4 h-10">
                        {trip.description || "No description provided."}
                      </p>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <CalendarDays className="mr-2 h-4 w-4 shrink-0" />
                        <span className="truncate">
                          {new Date(trip.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          {' - '}
                          {new Date(trip.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center text-muted-foreground">
                          <MapPin className="mr-2 h-4 w-4" />
                          {trip.stopCount || 0} destinations
                        </div>
                        {trip.estimatedBudget && (
                          <div className="flex items-center font-medium">
                            <Wallet className="mr-1.5 h-4 w-4 text-muted-foreground" />
                            ${trip.estimatedBudget.toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

// Add empty useDebounce hook to make compilation pass, we should write it later
