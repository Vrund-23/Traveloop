import { pgTable, serial, text, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const destinationsTable = pgTable("destinations", {
  id: serial("id").primaryKey(),
  externalSourceId: text("external_source_id"),
  cityName: text("city_name").notNull(),
  countryName: text("country_name").notNull(),
  regionName: text("region_name"),
  latitude: numeric("latitude", { precision: 10, scale: 7 }),
  longitude: numeric("longitude", { precision: 10, scale: 7 }),
  popularityScore: numeric("popularity_score", { precision: 5, scale: 2 }),
  costIndex: numeric("cost_index", { precision: 5, scale: 2 }),
  imageUrl: text("image_url"),
  description: text("description"),
  bestSeason: text("best_season"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const activitiesTable = pgTable("activities", {
  id: serial("id").primaryKey(),
  destinationId: integer("destination_id").references(() => destinationsTable.id),
  title: text("title").notNull(),
  category: text("category").notNull(),
  description: text("description"),
  estimatedCost: numeric("estimated_cost", { precision: 10, scale: 2 }),
  estimatedDurationMinutes: integer("estimated_duration_minutes"),
  rating: numeric("rating", { precision: 3, scale: 2 }),
  imageUrl: text("image_url"),
  source: text("source"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertDestinationSchema = createInsertSchema(destinationsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertDestination = z.infer<typeof insertDestinationSchema>;
export type Destination = typeof destinationsTable.$inferSelect;
export type Activity = typeof activitiesTable.$inferSelect;
