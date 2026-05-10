import { useRoute, Link } from "wouter";
import { PlaneTakeoff, Loader2, MapPin, CalendarDays, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGetSharedTrip, getGetSharedTripQueryKey } from "@workspace/api-client-react";

export default function SharedTrip() {
  const [, params] = useRoute("/shared/:token");
  const token = params?.token || "";

  const { data: shared, isLoading } = useGetSharedTrip(token, {
    query: {
      enabled: !!token,
      queryKey: getGetSharedTripQueryKey(token)
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!shared) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4 text-center">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4 text-muted-foreground">
          <PlaneTakeoff className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Trip Not Found</h1>
        <p className="text-muted-foreground max-w-sm mb-6">
          This shared link is invalid or has expired.
        </p>
        <Button asChild><Link href="/">Back to Traveloop</Link></Button>
      </div>
    );
  }

  // Assuming backend populates the trip on the sharedTrip object, or we use another endpoint if available
  // Fallback UI
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between mx-auto px-4">
          <div className="flex items-center gap-2 text-primary">
            <PlaneTakeoff className="h-6 w-6" />
            <span className="text-xl font-bold tracking-tighter">Traveloop</span>
          </div>
          <Button asChild variant="outline">
            <Link href="/signup">Create your own trip</Link>
          </Button>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="text-center space-y-4">
            <h1 className="text-4xl font-bold">Shared Trip Itinerary</h1>
            <p className="text-muted-foreground">
              You've been invited to view this trip plan.
            </p>
          </div>
          
          <div className="p-8 text-center border border-dashed rounded-lg bg-muted/20">
            <p className="text-muted-foreground">
              Trip details for token: {token} will appear here.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
