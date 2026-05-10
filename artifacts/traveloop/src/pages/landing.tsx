import { Link, useLocation } from "wouter";
import { PlaneTakeoff, Compass, MapPin, CalendarDays, Wallet, MoveRight, CheckSquare, Star, Users, FileText, Share2, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useEffect } from "react";
import { useGetTrendingDestinations, getGetTrendingDestinationsQueryKey } from "@workspace/api-client-react";

// ─── Static Data ──────────────────────────────────────────────────────────────
const TESTIMONIALS = [
  {
    name: "Priya Sharma",
    handle: "@priyatravels",
    avatar: "PS",
    text: "Traveloop turned my chaotic Tokyo trip into a masterpiece. The itinerary builder is incredibly intuitive and the budget tracker kept me on point the whole time!",
    rating: 5,
    trip: "Tokyo & Kyoto, Japan",
  },
  {
    name: "Marco Rivera",
    handle: "@marcoexplores",
    avatar: "MR",
    text: "I've tried every travel planning app out there. Traveloop is the only one that actually feels made for real travellers. The packing list templates alone saved me hours.",
    rating: 5,
    trip: "Backpacking SE Asia",
  },
  {
    name: "Anika Patel",
    handle: "@anikaroams",
    avatar: "AP",
    text: "Shared my Europe itinerary with friends and they could instantly copy and customise it. The collaboration feature is seamless. 10/10 would plan again!",
    rating: 5,
    trip: "8-Country Europe Tour",
  },
  {
    name: "James Okafor",
    handle: "@jamesontheroad",
    avatar: "JO",
    text: "The calendar view in the itinerary builder makes it so easy to visualize my days. Budget charts are beautiful and actually useful. This app is a game-changer.",
    rating: 5,
    trip: "East Africa Safari",
  },
];

const SHOWCASE_TRIPS = [
  {
    title: "14-Day Japan Adventure",
    stops: ["Tokyo", "Kyoto", "Osaka", "Hiroshima", "Nara"],
    days: 14,
    travellers: 2,
    coverGradient: "from-rose-500 to-pink-600",
    emoji: "🇯🇵",
  },
  {
    title: "European Grand Tour",
    stops: ["Paris", "Amsterdam", "Prague", "Vienna", "Rome"],
    days: 21,
    travellers: 4,
    coverGradient: "from-blue-500 to-indigo-600",
    emoji: "🇪🇺",
  },
  {
    title: "Southeast Asia Backpack",
    stops: ["Bangkok", "Chiang Mai", "Bali", "Singapore"],
    days: 18,
    travellers: 1,
    coverGradient: "from-emerald-500 to-teal-600",
    emoji: "🌏",
  },
];

const PRICING_PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    description: "Perfect for occasional travellers.",
    color: "border-border",
    badge: null,
    features: [
      "Up to 3 trips",
      "Basic itinerary builder",
      "Packing checklist",
      "Budget tracker",
      "Public trip sharing",
    ],
    cta: "Get Started Free",
    href: "/signup",
    variant: "outline" as const,
  },
  {
    name: "Explorer",
    price: "$6",
    period: "per month",
    description: "For the serious travel planner.",
    color: "border-primary",
    badge: "Most Popular",
    features: [
      "Unlimited trips",
      "Calendar view + export",
      "Trip duplication",
      "Priority support",
      "Advanced budget analytics",
      "Collaborate with friends",
    ],
    cta: "Start Explorer",
    href: "/signup",
    variant: "default" as const,
  },
  {
    name: "Pro",
    price: "$14",
    period: "per month",
    description: "For travel agencies & power users.",
    color: "border-violet-500",
    badge: null,
    features: [
      "Everything in Explorer",
      "Custom branding on shares",
      "Export to PDF/Print",
      "Admin analytics dashboard",
      "API access",
      "Dedicated support",
    ],
    cta: "Go Pro",
    href: "/signup",
    variant: "outline" as const,
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function Landing() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && user) setLocation("/dashboard");
  }, [user, isLoading, setLocation]);

  const { data: trendingDests } = useGetTrendingDestinations({
    query: { queryKey: getGetTrendingDestinationsQueryKey() },
  });

  if (isLoading) return null;

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-16 items-center justify-between mx-auto px-4">
          <div className="flex items-center gap-2 text-primary">
            <PlaneTakeoff className="h-6 w-6" />
            <span className="text-xl font-bold tracking-tighter">Traveloop</span>
          </div>
          <nav className="hidden md:flex gap-6">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#destinations" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Destinations</a>
            <a href="#showcase" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Showcase</a>
            <a href="#pricing" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login"><Button variant="ghost" className="hidden sm:flex">Log in</Button></Link>
            <Link href="/signup"><Button>Get Started</Button></Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── Hero ── */}
        <section className="relative overflow-hidden py-20 md:py-32 bg-muted/30">
          <div className="absolute inset-0 bg-grid-slate-200/[0.04] bg-[bottom_1px_center] dark:bg-grid-slate-800/[0.04]" />
          <div className="container mx-auto px-4 relative">
            <div className="flex flex-col items-center text-center max-w-3xl mx-auto space-y-8">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <div className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-sm font-medium text-primary mb-6">
                  <span className="flex h-2 w-2 rounded-full bg-primary mr-2" />
                  Smart Travel Planning — No Spreadsheets Needed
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
                    <Button size="lg" className="h-12 px-8 text-base">Start Planning Free <MoveRight className="ml-2 h-5 w-5" /></Button>
                  </Link>
                  <Link href="/explore">
                    <Button variant="outline" size="lg" className="h-12 px-8 text-base">Explore Destinations</Button>
                  </Link>
                </div>
                <p className="text-xs text-muted-foreground mt-4">Free forever · No credit card required</p>
              </motion.div>
            </div>
          </div>
        </section>

        {/* ── Features ── */}
        <section id="features" className="py-20 md:py-28 container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Everything you need for the perfect trip</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              We've rethought the entire travel planning experience to give you power without the clutter.
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: <Compass className="h-6 w-6" />, color: "bg-primary/10 text-primary", title: "Visual Itineraries", desc: "Build day-by-day schedules with calendar and list views. Never lose track of where you need to be." },
              { icon: <Wallet className="h-6 w-6" />, color: "bg-violet-500/10 text-violet-500", title: "Smart Budgeting", desc: "Track expenses across multiple currencies, categorize spending, and see your daily average automatically." },
              { icon: <MapPin className="h-6 w-6" />, color: "bg-emerald-500/10 text-emerald-500", title: "Discover Destinations", desc: "Find hidden gems and popular attractions with our curated global database of cities and activities." },
              { icon: <CheckSquare className="h-6 w-6" />, color: "bg-amber-500/10 text-amber-500", title: "Packing Checklists", desc: "Load pre-built templates (Beach, City, Adventure) or build your own. Never forget essentials again." },
              { icon: <Share2 className="h-6 w-6" />, color: "bg-pink-500/10 text-pink-500", title: "Share & Collaborate", desc: "Share trips with a public link, QR code, or social media. Let friends copy and personalise your itinerary." },
              { icon: <FileText className="h-6 w-6" />, color: "bg-cyan-500/10 text-cyan-500", title: "Trip Journal", desc: "Keep notes per stop, day, or the whole trip. Attach reminders and look back on every adventure." },
            ].map((f, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                <Card className="border-border/50 shadow-sm hover:shadow-md transition-shadow h-full">
                  <CardContent className="pt-6">
                    <div className={`h-12 w-12 rounded-lg flex items-center justify-center mb-4 ${f.color}`}>{f.icon}</div>
                    <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                    <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Popular Destinations (Live API) ── */}
        <section id="destinations" className="py-20 md:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Trending Destinations</h2>
              <p className="text-muted-foreground text-lg max-w-xl mx-auto">Real destinations loved by Traveloop travellers right now.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {(trendingDests || FALLBACK_DESTS).slice(0, 10).map((dest: any, i: number) => (
                <motion.div key={dest.id || i} initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.05 }}>
                  <Link href="/explore">
                    <Card className="overflow-hidden cursor-pointer group hover:shadow-lg transition-all border-border/50">
                      <div className="h-32 relative bg-muted overflow-hidden">
                        {dest.imageUrl ? (
                          <img src={dest.imageUrl} alt={dest.cityName} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-3xl bg-gradient-to-br from-primary/20 to-violet-500/20">
                            🌍
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                        <div className="absolute bottom-2 left-2 right-2 text-white">
                          <p className="font-bold text-sm leading-tight">{dest.cityName}</p>
                          <p className="text-xs text-white/75">{dest.countryName}</p>
                        </div>
                      </div>
                      <CardContent className="p-2">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Pop. {dest.popularityScore ?? "—"}/100</span>
                          {dest.bestSeason && <span className="capitalize">{dest.bestSeason}</span>}
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link href="/explore">
                <Button variant="outline" size="lg" className="gap-2">
                  Explore All Destinations <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* ── Public Itinerary Showcase ── */}
        <section id="showcase" className="py-20 md:py-28 container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">See What's Possible</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">Real itineraries created and shared by our community. Copy any trip with one click.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {SHOWCASE_TRIPS.map((trip, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <Card className="overflow-hidden border-border/50 hover:shadow-xl transition-all group cursor-pointer">
                  <div className={`h-36 bg-gradient-to-br ${trip.coverGradient} flex items-center justify-center relative`}>
                    <span className="text-6xl">{trip.emoji}</span>
                    <div className="absolute top-3 right-3">
                      <Badge className="bg-white/20 text-white border-white/30 text-xs">Community Pick</Badge>
                    </div>
                  </div>
                  <CardContent className="p-5">
                    <h3 className="font-bold text-base mb-2 group-hover:text-primary transition-colors">{trip.title}</h3>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {trip.stops.map(s => (
                        <span key={s} className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">{s}</span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><CalendarDays className="h-3 w-3" /> {trip.days} days</span>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {trip.travellers} traveller{trip.travellers !== 1 ? "s" : ""}</span>
                    </div>
                    <Link href="/signup">
                      <Button size="sm" variant="outline" className="w-full mt-4 text-xs gap-1">
                        Copy This Itinerary <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── Testimonials ── */}
        <section className="py-20 md:py-28 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Loved by Travellers Worldwide</h2>
              <p className="text-muted-foreground text-lg max-w-xl mx-auto">Join thousands of adventurers who plan smarter with Traveloop.</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
              {TESTIMONIALS.map((t, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}>
                  <Card className="border-border/50 h-full hover:shadow-md transition-shadow">
                    <CardContent className="p-5 flex flex-col h-full">
                      <div className="flex items-center gap-0.5 mb-3">
                        {Array.from({ length: t.rating }).map((_, j) => (
                          <Star key={j} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed flex-1 mb-4">"{t.text}"</p>
                      <div className="flex items-center gap-3 pt-3 border-t border-border/50">
                        <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">
                          {t.avatar}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{t.name}</p>
                          <p className="text-xs text-muted-foreground truncate">{t.trip}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Pricing ── */}
        <section id="pricing" className="py-20 md:py-28 container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">Simple, Transparent Pricing</h2>
            <p className="text-muted-foreground text-lg max-w-xl mx-auto">Start free. Upgrade when you're ready for more adventures.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {PRICING_PLANS.map((plan, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <Card className={`relative border-2 ${plan.color} h-full ${plan.badge ? "shadow-lg shadow-primary/10" : ""}`}>
                  {plan.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge className="bg-primary text-primary-foreground px-3">{plan.badge}</Badge>
                    </div>
                  )}
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className="mb-6">
                      <h3 className="text-lg font-bold mb-1">{plan.name}</h3>
                      <p className="text-muted-foreground text-sm mb-4">{plan.description}</p>
                      <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-bold">{plan.price}</span>
                        <span className="text-muted-foreground text-sm">/ {plan.period}</span>
                      </div>
                    </div>
                    <ul className="space-y-3 mb-8 flex-1">
                      {plan.features.map((f, j) => (
                        <li key={j} className="flex items-start gap-2 text-sm">
                          <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                    <Link href={plan.href}>
                      <Button variant={plan.variant} className="w-full">{plan.cta}</Button>
                    </Link>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* ── CTA Banner ── */}
        <section className="py-20 bg-primary">
          <div className="container mx-auto px-4 text-center text-primary-foreground">
            <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Your next trip starts here.</h2>
              <p className="text-primary-foreground/80 text-lg mb-8 max-w-lg mx-auto">
                Join Traveloop and plan your first trip in under 5 minutes — completely free.
              </p>
              <Link href="/signup">
                <Button size="lg" variant="secondary" className="h-12 px-10 text-base font-semibold">
                  Get Started for Free <MoveRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t bg-muted/20 py-12">
        <div className="container mx-auto px-4 grid md:grid-cols-4 gap-8">
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center gap-2 text-primary mb-4">
              <PlaneTakeoff className="h-6 w-6" />
              <span className="text-xl font-bold tracking-tighter">Traveloop</span>
            </div>
            <p className="text-muted-foreground max-w-xs text-sm">The modern way to plan, track, and remember your travels. Built for real adventurers.</p>
          </div>
          <div>
            <h4 className="font-medium mb-4">Product</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#features" className="hover:text-foreground transition-colors">Features</a></li>
              <li><a href="#pricing" className="hover:text-foreground transition-colors">Pricing</a></li>
              <li><a href="#destinations" className="hover:text-foreground transition-colors">Destinations</a></li>
              <li><a href="#showcase" className="hover:text-foreground transition-colors">Showcase</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-medium mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><a href="#" className="hover:text-foreground transition-colors">About</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Blog</a></li>
              <li><a href="#" className="hover:text-foreground transition-colors">Contact</a></li>
            </ul>
          </div>
        </div>
        <div className="container mx-auto px-4 mt-10 pt-8 border-t text-sm text-muted-foreground text-center">
          &copy; {new Date().getFullYear()} Traveloop. All rights reserved. Made with ❤️ for travellers.
        </div>
      </footer>
    </div>
  );
}

// Fallback when API hasn't loaded yet
const FALLBACK_DESTS = [
  { id: 1, cityName: "Paris", countryName: "France", popularityScore: 98, bestSeason: "Spring", imageUrl: null },
  { id: 2, cityName: "Tokyo", countryName: "Japan", popularityScore: 96, bestSeason: "Autumn", imageUrl: null },
  { id: 3, cityName: "New York", countryName: "USA", popularityScore: 95, bestSeason: "Fall", imageUrl: null },
  { id: 4, cityName: "Barcelona", countryName: "Spain", popularityScore: 93, bestSeason: "Summer", imageUrl: null },
  { id: 5, cityName: "Bali", countryName: "Indonesia", popularityScore: 92, bestSeason: "Dry Season", imageUrl: null },
];
