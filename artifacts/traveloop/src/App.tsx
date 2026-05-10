import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { Loader2 } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";

import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Dashboard from "@/pages/dashboard";
import TripsList from "@/pages/trips";
import CreateTrip from "@/pages/trips/new";
import TripDetail from "@/pages/trips/detail";
import TripItinerary from "@/pages/trips/itinerary";
import TripBudget from "@/pages/trips/budget";
import TripChecklist from "@/pages/trips/checklist";
import TripNotes from "@/pages/trips/notes";
import Explore from "@/pages/explore";
import Profile from "@/pages/profile";
import Admin from "@/pages/admin";
import SharedTrip from "@/pages/shared";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!user) {
    return <Redirect to="/login" />;
  }
  
  return (
    <AppLayout>
      <Component {...rest} />
    </AppLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route path="/shared/:token" component={SharedTrip} />
      
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/explore">
        {() => <ProtectedRoute component={Explore} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={Profile} />}
      </Route>
      <Route path="/admin">
        {() => <ProtectedRoute component={Admin} />}
      </Route>

      <Route path="/trips">
        {() => <ProtectedRoute component={TripsList} />}
      </Route>
      <Route path="/trips/new">
        {() => <ProtectedRoute component={CreateTrip} />}
      </Route>
      <Route path="/trips/:id">
        {() => <ProtectedRoute component={TripDetail} />}
      </Route>
      <Route path="/trips/:id/itinerary">
        {() => <ProtectedRoute component={TripItinerary} />}
      </Route>
      <Route path="/trips/:id/budget">
        {() => <ProtectedRoute component={TripBudget} />}
      </Route>
      <Route path="/trips/:id/checklist">
        {() => <ProtectedRoute component={TripChecklist} />}
      </Route>
      <Route path="/trips/:id/notes">
        {() => <ProtectedRoute component={TripNotes} />}
      </Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
