import { useAuth } from "@/context/AuthContext";
import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, CalendarDays, Wallet, Plus, MoveRight, Compass, ArrowRight, Loader2, Rocket } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { user } = useAuth();
  
  const { data: dashboard, isLoading } = useGetDashboard({
    query: {
      queryKey: getGetDashboardQueryKey()
    }
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  // Countdown to next trip
  const nextTrip = dashboard?.upcomingTrips?.[0];
  const countdownDays = nextTrip
    ? Math.max(0, Math.ceil((new Date(nextTrip.startDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;
  const showCountdown = countdownDays !== null && countdownDays <= 60;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 md:pb-0">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'Traveler'}
          </h1>
          <p className="text-muted-foreground mt-1">
            Ready for your next adventure?
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/explore">
            <Button variant="outline" className="w-full md:w-auto" data-testid="button-explore">
              <Compass className="mr-2 h-4 w-4" />
              Explore Destinations
            </Button>
          </Link>
          <Link href="/trips/new">
            <Button className="w-full md:w-auto" data-testid="button-create-trip">
              <Plus className="mr-2 h-4 w-4" />
              Create Trip
            </Button>
          </Link>
        </div>
      </div>

      {/* Countdown Banner */}
      {showCountdown && nextTrip && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Link href={`/trips/${nextTrip.id}`}>
            <Card className="bg-gradient-to-r from-primary/20 via-primary/10 to-violet-500/10 border-primary/30 cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0">
                  <Rocket className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">
                    {countdownDays === 0
                      ? "✈️ Your trip starts TODAY!"
                      : `🗓 ${countdownDays} day${countdownDays !== 1 ? "s" : ""} until your next trip`}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{nextTrip.title}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </CardContent>
            </Card>
          </Link>
        </motion.div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Trips</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.totalTrips || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Planned & completed
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Destinations</CardTitle>
            <Compass className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.totalDestinations || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Cities you've explored
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Intl.NumberFormat(user?.preferredLanguage || 'en-US', {
                style: 'currency',
                currency: user?.preferredCurrency || 'USD'
              }).format(dashboard?.totalSpent || 0)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Across all completed trips
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Upcoming Trips */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Upcoming Trips</h2>
            <Link href="/trips" className="text-sm text-primary hover:underline flex items-center">
              View all <ArrowRight className="ml-1 h-3 w-3" />
            </Link>
          </div>

          {dashboard?.upcomingTrips && dashboard.upcomingTrips.length > 0 ? (
            <div className="grid gap-4">
              {dashboard.upcomingTrips.map((trip, index) => (
                <motion.div
                  key={trip.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Link href={`/trips/${trip.id}`}>
                    <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow cursor-pointer overflow-hidden group">
                      <div className="flex flex-col sm:flex-row h-full">
                        <div className="sm:w-48 h-32 sm:h-auto relative overflow-hidden bg-muted">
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
                        </div>
                        <div className="p-5 flex-1 flex flex-col justify-between">
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                                {trip.status.replace('_', ' ')}
                              </span>
                              <span className="text-sm text-muted-foreground flex items-center">
                                <CalendarDays className="mr-1 h-3 w-3" />
                                {new Date(trip.startDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                              </span>
                            </div>
                            <h3 className="text-lg font-bold group-hover:text-primary transition-colors">{trip.title}</h3>
                            <p className="text-sm text-muted-foreground line-clamp-1 mt-1">
                              {trip.description || "No description provided."}
                            </p>
                          </div>
                          <div className="flex items-center justify-between mt-4">
                            <div className="text-sm text-muted-foreground flex items-center">
                              <MapPin className="mr-1 h-3 w-3" />
                              {trip.stopCount || 0} stops
                            </div>
                            <Button variant="ghost" size="sm" className="h-8 px-2 text-primary" asChild>
                              <span>View Itinerary <MoveRight className="ml-1 h-3 w-3" /></span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <Card className="border-dashed border-border flex flex-col items-center justify-center p-12 text-center bg-muted/20">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-medium mb-2">No upcoming trips</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-6">
                You don't have any trips planned right now. Time to start dreaming about your next destination!
              </p>
              <Link href="/trips/new">
                <Button>Create a Trip</Button>
              </Link>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight">Trending</h2>
          </div>
          
          <Card className="border-border/50 shadow-sm overflow-hidden">
            <div className="divide-y">
              {dashboard?.trendingDestinations && dashboard.trendingDestinations.length > 0 ? (
                dashboard.trendingDestinations.map((dest) => (
                  <Link key={dest.id} href={`/explore?q=${encodeURIComponent(dest.cityName)}`}>
                    <div className="p-4 flex items-center gap-4 hover:bg-muted/50 transition-colors cursor-pointer group">
                      <div className="w-16 h-16 rounded-md overflow-hidden bg-muted shrink-0">
                        {dest.imageUrl ? (
                          <img 
                            src={dest.imageUrl} 
                            alt={dest.cityName} 
                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-primary/5 text-primary">
                            <MapPin className="h-6 w-6 opacity-50" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium group-hover:text-primary transition-colors truncate">
                          {dest.cityName}
                        </h4>
                        <p className="text-xs text-muted-foreground truncate">{dest.countryName}</p>
                      </div>
                      <div className="shrink-0 text-muted-foreground group-hover:text-primary transition-colors">
                        <ArrowRight className="h-4 w-4" />
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  Trending destinations are updating...
                </div>
              )}
            </div>
            <div className="p-3 bg-muted/30 border-t text-center">
              <Link href="/explore">
                <Button variant="ghost" size="sm" className="w-full text-xs font-medium text-muted-foreground hover:text-primary">
                  Explore More
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
