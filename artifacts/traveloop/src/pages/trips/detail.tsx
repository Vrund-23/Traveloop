import { useGetTrip, getGetTripQueryKey, useUpdateTrip, useGetTripSummary, getGetTripSummaryQueryKey } from "@workspace/api-client-react";
import { useRoute, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CalendarDays, MapPin, Wallet, Users, CheckSquare, Edit, ArrowLeft, Loader2, Plus, FileText, Share } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export default function TripDetail() {
  const [, params] = useRoute("/trips/:id");
  const tripId = Number(params?.id);

  const { data: trip, isLoading: isLoadingTrip } = useGetTrip(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getGetTripQueryKey(tripId),
    }
  });

  const { data: summary, isLoading: isLoadingSummary } = useGetTripSummary(tripId, {
    query: {
      enabled: !!tripId,
      queryKey: getGetTripSummaryQueryKey(tripId),
    }
  });

  if (isLoadingTrip || isLoadingSummary) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!trip) {
    return <div>Trip not found</div>;
  }

  const checklistProgress = summary?.checklistTotal 
    ? Math.round((summary.checklistPacked / summary.checklistTotal) * 100) 
    : 0;

  return (
    <div className="space-y-6 pb-20 md:pb-0">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/trips">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {trip.status.replace('_', ' ')}
            </span>
            <span className="text-sm text-muted-foreground capitalize">
              {trip.travelType || 'Trip'}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/shared/${trip.slug || trip.id}`}>
              <Share className="h-4 w-4 mr-2" /> Share
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative h-64 md:h-80 rounded-xl overflow-hidden bg-muted">
        {trip.coverImageUrl ? (
          <img src={trip.coverImageUrl} alt={trip.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
            <MapPin className="h-12 w-12 opacity-50" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6 md:p-8">
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight">{trip.title}</h1>
          <div className="flex flex-wrap items-center gap-4 mt-4 text-white/90">
            <div className="flex items-center">
              <CalendarDays className="mr-2 h-4 w-4" />
              {new Date(trip.startDate).toLocaleDateString()} - {new Date(trip.endDate).toLocaleDateString()}
            </div>
            <div className="flex items-center">
              <Users className="mr-2 h-4 w-4" />
              {trip.travelerCount} Traveler{trip.travelerCount !== 1 ? 's' : ''}
            </div>
            <div className="flex items-center">
              <MapPin className="mr-2 h-4 w-4" />
              {trip.stops?.length || 0} Stops
            </div>
          </div>
        </div>
      </div>

      {trip.description && (
        <Card className="border-border/50 shadow-sm">
          <CardContent className="p-6">
            <p className="text-muted-foreground">{trip.description}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href={`/trips/${trip.id}/itinerary`}>
          <Card className="border-border/50 shadow-sm hover:shadow-md transition-all cursor-pointer group h-full">
            <CardContent className="p-6">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-4">
                <MapPin className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">Itinerary</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {summary?.totalDays || 0} days, {summary?.totalActivities || 0} activities
              </p>
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/budget`}>
          <Card className="border-border/50 shadow-sm hover:shadow-md transition-all cursor-pointer group h-full">
            <CardContent className="p-6">
              <div className="h-10 w-10 rounded-lg bg-chart-2/10 flex items-center justify-center text-chart-2 mb-4">
                <Wallet className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">Budget</h3>
              <p className="text-sm text-muted-foreground mt-1">
                ${summary?.totalSpent?.toLocaleString() || 0} spent of ${summary?.estimatedBudget?.toLocaleString() || 0}
              </p>
              <Progress value={summary?.budgetUsedPercent || 0} className="h-1.5 mt-3" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/checklist`}>
          <Card className="border-border/50 shadow-sm hover:shadow-md transition-all cursor-pointer group h-full">
            <CardContent className="p-6">
              <div className="h-10 w-10 rounded-lg bg-chart-3/10 flex items-center justify-center text-chart-3 mb-4">
                <CheckSquare className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">Checklist</h3>
              <p className="text-sm text-muted-foreground mt-1">
                {summary?.checklistPacked || 0} of {summary?.checklistTotal || 0} items packed
              </p>
              <Progress value={checklistProgress} className="h-1.5 mt-3" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/trips/${trip.id}/notes`}>
          <Card className="border-border/50 shadow-sm hover:shadow-md transition-all cursor-pointer group h-full">
            <CardContent className="p-6">
              <div className="h-10 w-10 rounded-lg bg-chart-4/10 flex items-center justify-center text-chart-4 mb-4">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-lg group-hover:text-primary transition-colors">Notes</h3>
              <p className="text-sm text-muted-foreground mt-1">
                Travel journals and documents
              </p>
            </CardContent>
          </Card>
        </Link>
      </div>

    </div>
  );
}
