import { useState } from "react";
import { useSearchDestinations, getSearchDestinationsQueryKey, useGetTrendingDestinations, getGetTrendingDestinationsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { MapPin, Search, Loader2, ArrowRight } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { motion } from "framer-motion";

export default function Explore() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);

  const { data: trending, isLoading: isLoadingTrending } = useGetTrendingDestinations({
    query: { queryKey: getGetTrendingDestinationsQueryKey() }
  });

  const { data: searchResults, isLoading: isLoadingSearch } = useSearchDestinations(
    { q: debouncedSearch },
    { 
      query: { 
        enabled: debouncedSearch.length > 0,
        queryKey: getSearchDestinationsQueryKey({ q: debouncedSearch }) 
      } 
    }
  );

  return (
    <div className="space-y-8 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Explore</h1>
          <p className="text-muted-foreground mt-1">Discover your next destination</p>
        </div>
      </div>

      <div className="relative max-w-2xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input
          placeholder="Search cities, countries, or regions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-12 h-14 text-lg rounded-full bg-card shadow-sm border-border/50"
        />
      </div>

      {debouncedSearch ? (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Search Results</h2>
          {isLoadingSearch ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : searchResults?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {searchResults.map((dest, index) => (
                <DestinationCard key={dest.id} dest={dest} index={index} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              No destinations found for "{debouncedSearch}"
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">Trending Destinations</h2>
          {isLoadingTrending ? (
            <div className="flex items-center justify-center h-32">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : trending?.length ? (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {trending.map((dest, index) => (
                <DestinationCard key={dest.id} dest={dest} index={index} />
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function DestinationCard({ dest, index }: { dest: any, index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.05 }}
    >
      <Card className="overflow-hidden h-full border-border/50 hover:shadow-md transition-all group cursor-pointer">
        <div className="h-48 relative overflow-hidden bg-muted">
          {dest.imageUrl ? (
            <img src={dest.imageUrl} alt={dest.cityName} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-muted-foreground">
              <MapPin className="h-8 w-8" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <h3 className="font-bold text-lg leading-tight">{dest.cityName}</h3>
            <p className="text-white/80 text-sm">{dest.countryName}</p>
          </div>
        </div>
        <CardContent className="p-4">
          <div className="flex justify-between items-center text-sm mb-4">
            <span className="text-muted-foreground">Score: {dest.popularityScore}/100</span>
            <span className="font-medium text-primary">Cost: {dest.costIndex}/100</span>
          </div>
          <Button className="w-full" variant="secondary">
            Add to Trip
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
