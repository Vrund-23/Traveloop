import { useRoute, Link } from "wouter";
import { ArrowLeft, Plus, MapPin, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetItinerary, getGetItineraryQueryKey, useListStops, getListStopsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";

export default function TripItinerary() {
  const [, params] = useRoute("/trips/:id/itinerary");
  const tripId = Number(params?.id);

  const { data: itinerary, isLoading: isLoadingItinerary } = useGetItinerary(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getGetItineraryQueryKey(tripId)
    }
  });

  const { data: stops, isLoading: isLoadingStops } = useListStops(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getListStopsQueryKey(tripId)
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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Itinerary</h1>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Add Stop
        </Button>
      </div>

      {(isLoadingItinerary || isLoadingStops) ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-6">
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Stops</h2>
            {stops && stops.length > 0 ? (
              stops.map(stop => (
                <Card key={stop.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{stop.destination?.cityName || "Unknown City"}</h3>
                      <p className="text-sm text-muted-foreground">
                        {new Date(stop.arrivalDate).toLocaleDateString()} - {new Date(stop.departureDate).toLocaleDateString()}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
                <p className="text-muted-foreground">No stops added yet.</p>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-xl font-bold">Days</h2>
            {itinerary && itinerary.length > 0 ? (
              itinerary.map(day => (
                <Card key={day.id}>
                  <CardContent className="p-4">
                    <h3 className="font-semibold">Day {day.dayNumber}: {new Date(day.date).toLocaleDateString()}</h3>
                    {day.theme && <p className="text-sm text-primary">{day.theme}</p>}
                    <p className="text-sm mt-2">{day.summary}</p>
                  </CardContent>
                </Card>
              ))
            ) : (
              <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
                <p className="text-muted-foreground">No itinerary days planned yet.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
