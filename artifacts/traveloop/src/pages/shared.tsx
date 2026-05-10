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

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = (trip as any)?.title ? `Check out my trip: ${(trip as any).title}` : "Check out this trip on Traveloop!";
  const handleShareTwitter = () => window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`, "_blank");
  const handleShareWhatsApp = () => window.open(`https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`, "_blank");
  const handleShareEmail = () => window.open(`mailto:?subject=${encodeURIComponent(shareText)}&body=${encodeURIComponent(shareUrl)}`, "_blank");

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
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <Button variant="ghost" size="sm" onClick={handleShareTwitter} title="Share on X / Twitter" className="text-muted-foreground hover:text-foreground">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.261 5.636 5.903-5.636zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleShareWhatsApp} title="Share on WhatsApp" className="text-muted-foreground hover:text-green-600">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z M12 0C5.373 0 0 5.373 0 12c0 2.173.58 4.21 1.592 5.966L.057 24l6.233-1.635A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0z"/></svg>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleShareEmail} title="Share via Email" className="text-muted-foreground hover:text-foreground">
              <ExternalLink className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleCopyLink}>
              {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
              {copied ? "Copied!" : "Copy Link"}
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
