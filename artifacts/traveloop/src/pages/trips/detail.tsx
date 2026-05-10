import { useState, useEffect } from "react";
import {
  useGetTrip, getGetTripQueryKey,
  useGetTripSummary, getGetTripSummaryQueryKey,
  useShareTrip, useDeleteTrip,
} from "@workspace/api-client-react";
import { useMutation } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { useRoute, Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  CalendarDays, MapPin, Wallet, Users, CheckSquare, ArrowLeft,
  Loader2, FileText, Share2, Copy, Check, Trash2, CopyPlus, QrCode,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";

export default function TripDetail() {
  const [, params] = useRoute("/trips/:id");
  const tripId = Number(params?.id);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data: trip, isLoading: isLoadingTrip } = useGetTrip(tripId, {
    query: { enabled: !!tripId, queryKey: getGetTripQueryKey(tripId) },
  });
  const { data: summary, isLoading: isLoadingSummary } = useGetTripSummary(tripId, {
    query: { enabled: !!tripId, queryKey: getGetTripSummaryQueryKey(tripId) },
  });

  const shareTrip = useShareTrip();
  const deleteTrip = useDeleteTrip();

  // Duplicate trip
  const duplicateTrip = useMutation({
    mutationFn: (tripId: number) =>
      customFetch<{ id: number }>(`/api/v1/trips/${tripId}/duplicate`, { method: "POST" }),
  });
  const handleDuplicate = async () => {
    try {
      const newTrip = await duplicateTrip.mutateAsync(tripId);
      toast({ title: "Trip duplicated! Opening copy..." });
      qc.invalidateQueries({ queryKey: ["trips"] });
      setLocation(`/trips/${newTrip.id}`);
    } catch {
      toast({ title: "Failed to duplicate trip", variant: "destructive" });
    }
  };

  const [shareOpen, setShareOpen] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [allowCopy, setAllowCopy] = useState(true);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);

  useEffect(() => {
    if (shareToken) {
      const url = `${window.location.origin}/shared/${shareToken}`;
      QRCode.toDataURL(url, { width: 200, margin: 2 }).then(setQrCodeUrl);
    } else {
      setQrCodeUrl(null);
    }
  }, [shareToken]);

  const handleShare = async () => {
    setSharingLoading(true);
    try {
      const result = await shareTrip.mutateAsync({ tripId, data: { isPublic: true, allowCopy } });
      setShareToken(result.publicToken);
    } catch {
      toast({ title: "Failed to generate share link", variant: "destructive" });
    } finally {
      setSharingLoading(false);
    }
  };

  const shareUrl = shareToken ? `${window.location.origin}/shared/${shareToken}` : null;

  const handleCopyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
    toast({ title: "Share link copied!" });
  };

  const handleDelete = async () => {
    try {
      await deleteTrip.mutateAsync({ tripId });
      toast({ title: "Trip deleted" });
      qc.invalidateQueries({ queryKey: ["trips"] });
      setLocation("/trips");
    } catch {
      toast({ title: "Failed to delete trip", variant: "destructive" });
    }
  };

  if (isLoadingTrip || isLoadingSummary) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!trip) return <div className="p-8 text-center text-muted-foreground">Trip not found.</div>;

  const checklistPct = summary?.checklistTotal
    ? Math.round((summary.checklistPacked / summary.checklistTotal) * 100)
    : 0;

  const statusColors: Record<string, string> = {
    draft: "bg-slate-100 text-slate-700",
    planning: "bg-indigo-100 text-indigo-700",
    upcoming: "bg-purple-100 text-purple-700",
    in_progress: "bg-orange-100 text-orange-700",
    completed: "bg-green-100 text-green-700",
    cancelled: "bg-red-100 text-red-700",
  };

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      {/* Top bar */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/trips"><ArrowLeft className="h-5 w-5" /></Link>
        </Button>
        <div className="flex-1 flex items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${statusColors[trip.status] || "bg-muted text-muted-foreground"}`}>
            {trip.status.replace("_", " ")}
          </span>
          {trip.travelType && <span className="text-sm text-muted-foreground capitalize">{trip.travelType}</span>}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleDuplicate} disabled={duplicateTrip.isPending}>
            {duplicateTrip.isPending ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <CopyPlus className="h-4 w-4 mr-1.5" />}
            Duplicate
          </Button>
          <Button variant="outline" size="sm" onClick={() => { setShareOpen(true); setShareToken(null); }}>
            <Share2 className="h-4 w-4 mr-1.5" /> Share
          </Button>
          <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Hero */}
      <div className="relative h-56 md:h-72 rounded-2xl overflow-hidden bg-muted">
        {trip.coverImageUrl ? (
          <img src={trip.coverImageUrl} alt={trip.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
            <MapPin className="h-14 w-14 opacity-30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 md:p-8">
          <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">{trip.title}</h1>
          <div className="flex flex-wrap items-center gap-4 mt-3 text-white/80 text-sm">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" />
              {new Date(trip.startDate).toLocaleDateString()} – {new Date(trip.endDate).toLocaleDateString()}
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4" />
              {trip.travelerCount} traveler{trip.travelerCount !== 1 ? "s" : ""}
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {trip.stops?.length || 0} stops
            </div>
          </div>
        </div>
      </div>

      {trip.description && (
        <Card className="border-border/50">
          <CardContent className="p-5">
            <p className="text-muted-foreground leading-relaxed">{trip.description}</p>
          </CardContent>
        </Card>
      )}

      {/* Feature cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href={`/trips/${trip.id}/itinerary`}>
          <Card className="hover:shadow-md transition-all cursor-pointer group h-full border-border/50">
            <CardContent className="p-5">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-3">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="font-semibold group-hover:text-primary transition-colors">Itinerary</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {summary?.totalDays || 0} days · {summary?.totalActivities || 0} activities
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/budget`}>
          <Card className="hover:shadow-md transition-all cursor-pointer group h-full border-border/50">
            <CardContent className="p-5">
              <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 mb-3">
                <Wallet className="h-5 w-5" />
              </div>
              <h3 className="font-semibold group-hover:text-primary transition-colors">Budget</h3>
              <p className="text-xs text-muted-foreground mt-1">
                ${summary?.totalSpent?.toLocaleString() || 0} of ${summary?.estimatedBudget?.toLocaleString() || 0}
              </p>
              <Progress value={summary?.budgetUsedPercent || 0} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/checklist`}>
          <Card className="hover:shadow-md transition-all cursor-pointer group h-full border-border/50">
            <CardContent className="p-5">
              <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-3">
                <CheckSquare className="h-5 w-5" />
              </div>
              <h3 className="font-semibold group-hover:text-primary transition-colors">Checklist</h3>
              <p className="text-xs text-muted-foreground mt-1">
                {summary?.checklistPacked || 0}/{summary?.checklistTotal || 0} packed
              </p>
              <Progress value={checklistPct} className="h-1 mt-2" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/notes`}>
          <Card className="hover:shadow-md transition-all cursor-pointer group h-full border-border/50">
            <CardContent className="p-5">
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 mb-3">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="font-semibold group-hover:text-primary transition-colors">Notes</h3>
              <p className="text-xs text-muted-foreground mt-1">Journal & reminders</p>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Share Dialog */}
      <Dialog open={shareOpen} onOpenChange={setShareOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Share This Trip</DialogTitle>
            <DialogDescription>Generate a public link anyone can view.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label htmlFor="allow-copy">Allow others to copy this trip</Label>
              <Switch id="allow-copy" checked={allowCopy} onCheckedChange={setAllowCopy} />
            </div>

            {!shareToken ? (
              <Button className="w-full" onClick={handleShare} disabled={sharingLoading}>
                {sharingLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Generate Share Link
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <Input value={shareUrl || ""} readOnly className="text-xs" />
                  <Button variant="outline" size="icon" onClick={handleCopyLink}>
                    {linkCopied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
                {qrCodeUrl && (
                  <div className="flex flex-col items-center gap-2 py-2">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <QrCode className="h-3.5 w-3.5" /> Scan to open
                    </p>
                    <img src={qrCodeUrl} alt="QR Code" className="w-40 h-40 rounded-lg border" />
                  </div>
                )}
                <Button variant="outline" className="w-full" asChild>
                  <Link href={`/shared/${shareToken}`} target="_blank">Preview Public Page</Link>
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Trip?</DialogTitle>
            <DialogDescription>This will permanently delete "{trip.title}" and all its data. This cannot be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={deleteTrip.isPending}>
              {deleteTrip.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete Trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
