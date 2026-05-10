import { useRoute, Link, useLocation } from "wouter";
import { PlaneTakeoff, Loader2, MapPin, CalendarDays, Users, Copy, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useGetSharedTrip, getGetSharedTripQueryKey, useCopySharedTrip } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

export default function SharedTrip() {
  const [, params] = useRoute("/shared/:token");
  const token = params?.token || "";
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [copied, setCopied] = useState(false);

  const { data: trip, isLoading } = useGetSharedTrip(token, {
    query: { enabled: !!token, queryKey: getGetSharedTripQueryKey(token) },
  });

  const copyTrip = useCopySharedTrip();

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: "Link copied to clipboard!" });
  };

  const handleCopyTrip = async () => {
    if (!user) { setLocation("/login"); return; }
    try {
      const newTrip = await copyTrip.mutateAsync({ token });
      toast({ title: "Trip copied to your account!" });
      setLocation(`/trips/${(newTrip as any).id}`);
    } catch {
      toast({ title: "Failed to copy trip", variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-muted/30 p-4 text-center">
        <div className="h-16 w-16 bg-muted rounded-full flex items-center justify-center mb-4 text-muted-foreground">
          <PlaneTakeoff className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold mb-2">Trip Not Found</h1>
        <p className="text-muted-foreground max-w-sm mb-6">This shared link is invalid or has expired.</p>
        <Button asChild><Link href="/">Back to Traveloop</Link></Button>
      </div>
    );
  }

  const t = trip as any;
  const stops = t.stops || [];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between mx-auto px-4">
          <Link href="/" className="flex items-center gap-2 text-primary font-bold text-xl">
            <PlaneTakeoff className="h-5 w-5" /> Traveloop
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
              {copied ? "Copied!" : "Share Link"}
            </Button>
            <Button size="sm" onClick={handleCopyTrip} disabled={copyTrip.isPending}>
              {copyTrip.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
              {user ? "Copy This Trip" : "Sign in to Copy"}
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8 max-w-4xl">
        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden h-56 md:h-72 mb-8 bg-primary/10">
          {t.coverImageUrl ? (
            <img src={t.coverImageUrl} alt={t.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <PlaneTakeoff className="h-16 w-16 text-primary opacity-30" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6">
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-white/20 text-white border-white/30 capitalize">{t.status?.replace("_", " ") || "draft"}</Badge>
              {t.travelType && <Badge variant="outline" className="border-white/30 text-white capitalize">{t.travelType}</Badge>}
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white">{t.title}</h1>
            <div className="flex flex-wrap gap-4 mt-3 text-white/80 text-sm">
              {t.startDate && (
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {new Date(t.startDate).toLocaleDateString()} – {new Date(t.endDate).toLocaleDateString()}
                </span>
              )}
              {t.travelerCount && (
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" />
                  {t.travelerCount} traveler{t.travelerCount !== 1 ? "s" : ""}
                </span>
              )}
              {stops.length > 0 && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {stops.length} stop{stops.length !== 1 ? "s" : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        {t.description && (
          <Card className="mb-8 border-border/50">
            <CardContent className="p-5">
              <p className="text-muted-foreground leading-relaxed">{t.description}</p>
            </CardContent>
          </Card>
        )}

        {/* Stops */}
        {stops.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-xl font-bold">Itinerary — {stops.length} stop{stops.length !== 1 ? "s" : ""}</h2>
            {stops.map((stop: any, i: number) => (
              <Card key={stop.id} className="border-border/50">
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="h-9 w-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base">{stop.destination?.cityName || "Unknown City"}</h3>
                      {stop.destination?.countryName && (
                        <p className="text-sm text-muted-foreground">{stop.destination.countryName}</p>
                      )}
                      {stop.arrivalDate && (
                        <p className="text-xs text-muted-foreground mt-1">
                          <CalendarDays className="h-3 w-3 inline mr-1" />
                          {new Date(stop.arrivalDate).toLocaleDateString()} → {new Date(stop.departureDate).toLocaleDateString()}
                        </p>
                      )}
                      {stop.notes && <p className="text-sm mt-2 italic text-muted-foreground">{stop.notes}</p>}
                    </div>
                    {stop.destination?.imageUrl && (
                      <div className="w-20 h-16 rounded-lg overflow-hidden shrink-0">
                        <img src={stop.destination.imageUrl} alt={stop.destination.cityName} className="w-full h-full object-cover" />
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {stops.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <MapPin className="h-10 w-10 mx-auto mb-3 opacity-30" />
            <p>No stops added to this trip yet.</p>
          </div>
        )}

        {/* Budget info */}
        {(t.estimatedBudget || t.budgetMin) && (
          <Card className="mt-6 border-border/50">
            <CardContent className="p-5">
              <h3 className="font-semibold mb-2">Budget</h3>
              <div className="flex gap-6 text-sm text-muted-foreground">
                {t.budgetMin && t.budgetMax && <span>Range: ${t.budgetMin.toLocaleString()} – ${t.budgetMax.toLocaleString()}</span>}
                {t.estimatedBudget && <span>Estimated: ${t.estimatedBudget.toLocaleString()}</span>}
              </div>
            </CardContent>
          </Card>
        )}

        {/* CTA */}
        <div className="mt-10 text-center">
          <p className="text-muted-foreground mb-4">Like this itinerary? Copy it to start customizing for your own trip.</p>
          <Button size="lg" onClick={handleCopyTrip} disabled={copyTrip.isPending}>
            {copyTrip.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {user ? "Copy This Trip to My Account" : "Sign In to Copy This Trip"}
          </Button>
        </div>
      </main>
    </div>
  );
}
