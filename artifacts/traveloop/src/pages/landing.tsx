import { Link, useLocation } from "wouter";
import { PlaneTakeoff, Compass, MapPin, CalendarDays, Wallet, MoveRight, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";

export default function Landing() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) {
      setLocation("/dashboard");
    }
  }, [user, isLoading, setLocation]);

  if (isLoading) return null;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between mx-auto px-4">
          <div className="flex items-center gap-2 text-primary">
            <PlaneTakeoff className="h-6 w-6" />
            <span className="text-xl font-bold tracking-tighter">Traveloop</span>
          </div>
          <nav className="hidden md:flex gap-6">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#destinations" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Destinations</a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login">
              <Button variant="ghost" className="hidden sm:flex">Log in</Button>
            </Link>
            <Link href="/signup">
              <Button>Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 md:py-32 bg-muted/30">
          <div className="absolute inset-0 bg-grid-slate-200/[0.04] bg-[bottom_1px_center] dark:bg-grid-slate-800/[0.04] dark:bg-bottom"></div>
          <div className="container mx-auto px-4 relative">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto space-y-8">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-6">
                  <span className="flex h-2 w-2 rounded-full bg-primary mr-2"></span>
                  AI-Powered Travel Planning
                </div>
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold tracking-tighter mb-6 text-foreground">
                  Plan your next <span className="text-primary italic">adventure</span> with elegance
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
                  The structured, beautiful, and deeply personal way to plan multi-city trips.
                  Leave the spreadsheets behind and start crafting stories worth telling.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/signup">
                    <Button size="lg" className="h-12 px-8 text-base">
                      Start Planning <MoveRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                  <Link href="/explore">
                    <Button variant="outline" size="lg" className="h-12 px-8 text-base">
                      Explore Destinations
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 md:py-32 container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Everything you need for the perfect trip</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We've rethought the entire travel planning experience to give you power without the clutter.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-border/50 shadow-md">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center text-primary mb-6">
                  <Compass className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Visual Itineraries</h3>
                <p className="text-muted-foreground">
                  Build day-by-day schedules with intuitive drag-and-drop timelines. Never lose track of where you need to be.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-md">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-chart-2/10 flex items-center justify-center text-chart-2 mb-6">
                  <Wallet className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Smart Budgeting</h3>
                <p className="text-muted-foreground">
                  Track expenses across multiple currencies, categorize spending, and stay within your limits automatically.
                </p>
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-md">
              <CardContent className="pt-6">
                <div className="h-12 w-12 rounded-lg bg-chart-3/10 flex items-center justify-center text-chart-3 mb-6">
                  <MapPin className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-2">Discover Magic</h3>
                <p className="text-muted-foreground">
                  Find hidden gems and popular attractions with our curated database of destinations and activities.
                </p>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t bg-muted/20 py-12">
        <div className="container mx-auto px-4 grid md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 text-primary mb-4">
              <PlaneTakeoff className="h-6 w-6" />
              <span className="text-xl font-bold tracking-tighter">Traveloop</span>
            </div>
            <p className="text-muted-foreground max-w-xs">
              The modern way to plan, track, and remember your travels.
            </p>
          </div>
          <div>
            <h4 className="font-medium mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#" className="hover:text-foreground">Features</a></li>
              <li><a href="#" className="hover:text-foreground">Pricing</a></li>
              <li><a href="#" className="hover:text-foreground">Destinations</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#" className="hover:text-foreground">About</a></li>
              <li><a href="#" className="hover:text-foreground">Blog</a></li>
              <li><a href="#" className="hover:text-foreground">Contact</a></li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-12 pt-8 border-t text-sm text-muted-foreground text-center">
          &copy; {new Date().getFullYear()} Traveloop. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
