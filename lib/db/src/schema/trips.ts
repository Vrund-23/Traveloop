import { pgTable, serial, text, timestamp, numeric, integer, boolean, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { destinationsTable } from "./destinations";

export const tripsTable = pgTable("trips", {
  id: serial("id").primaryKey(),
  ownerId: integer("owner_id").references(() => usersTable.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  travelerCount: integer("traveler_count").default(1).notNull(),
  budgetMin: numeric("budget_min", { precision: 12, scale: 2 }),
  budgetMax: numeric("budget_max", { precision: 12, scale: 2 }),
  estimatedBudget: numeric("estimated_budget", { precision: 12, scale: 2 }),
  actualSpent: numeric("actual_spent", { precision: 12, scale: 2 }).default("0"),
  coverImageUrl: text("cover_image_url"),
  travelType: text("travel_type"),
  status: text("status").notNull().default("draft"),
  privacy: text("privacy").notNull().default("private"),
  currency: text("currency").default("USD"),
  slug: text("slug").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const itineraryStopsTable = pgTable("itinerary_stops", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => tripsTable.id).notNull(),
  destinationId: integer("destination_id").references(() => destinationsTable.id),
  stopOrder: integer("stop_order").notNull().default(0),
  arrivalDate: date("arrival_date").notNull(),
  departureDate: date("departure_date").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
});

export const itineraryDaysTable = pgTable("itinerary_days", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => tripsTable.id).notNull(),
  stopId: integer("stop_id").references(() => itineraryStopsTable.id),
  dayNumber: integer("day_number").notNull(),
  date: date("date").notNull(),
  theme: text("theme"),
  summary: text("summary"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const dayActivitiesTable = pgTable("day_activities", {
  id: serial("id").primaryKey(),
  itineraryDayId: integer("itinerary_day_id").references(() => itineraryDaysTable.id).notNull(),
  activityId: integer("activity_id"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  customNotes: text("custom_notes"),
  customCost: numeric("custom_cost", { precision: 10, scale: 2 }),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const sharedTripsTable = pgTable("shared_trips", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => tripsTable.id).notNull(),
  publicToken: text("public_token").notNull().unique(),
  isPublic: boolean("is_public").notNull().default(true),
  allowCopy: boolean("allow_copy").notNull().default(true),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const tripCollaboratorsTable = pgTable("trip_collaborators", {
  id: serial("id").primaryKey(),
  tripId: integer("trip_id").references(() => tripsTable.id).notNull(),
  userId: integer("user_id").references(() => usersTable.id).notNull(),
  permission: text("permission").notNull().default("view"),
  invitedAt: timestamp("invited_at", { withTimezone: true }).notNull().defaultNow(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
});

export const insertTripSchema = createInsertSchema(tripsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertTrip = z.infer<typeof insertTripSchema>;
export type Trip = typeof tripsTable.$inferSelect;
export type ItineraryStop = typeof itineraryStopsTable.$inferSelect;
export type ItineraryDay = typeof itineraryDaysTable.$inferSelect;
