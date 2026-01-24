import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Project status options
export const projectStatuses = ["concept", "in_design", "approved", "executed"] as const;
export type ProjectStatus = typeof projectStatuses[number];

// Room types
export const roomTypes = ["private", "wet_room", "circulation", "living", "office", "other"] as const;
export type RoomType = typeof roomTypes[number];

// Material categories
export const materialCategories = ["door_hardware", "mirrors", "accessories", "other"] as const;
export type MaterialCategory = typeof materialCategories[number];

// Finish types
export const finishTypes = ["bronze", "stainless_steel", "black_steel", "brass", "chrome", "nickel", "copper"] as const;
export type FinishType = typeof finishTypes[number];

// Surface treatments
export const surfaceTreatments = ["matte", "polished", "brushed", "satin", "antique"] as const;
export type SurfaceTreatment = typeof surfaceTreatments[number];

// Projects table
export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  client: text("client"),
  location: text("location"),
  status: text("status").notNull().default("concept"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
});

export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projects.$inferSelect;

// Rooms table
export const rooms = pgTable("rooms", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull().default("other"),
  description: text("description"),
  notes: text("notes"),
});

export const insertRoomSchema = createInsertSchema(rooms).omit({
  id: true,
});

export type InsertRoom = z.infer<typeof insertRoomSchema>;
export type Room = typeof rooms.$inferSelect;

// Products (material library)
export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  collection: text("collection"),
  category: text("category").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  availableFinishes: text("available_finishes").array(),
  availableTreatments: text("available_treatments").array(),
  dimensions: text("dimensions"),
  mounting: text("mounting"),
  maintenance: text("maintenance"),
});

export const insertProductSchema = createInsertSchema(products).omit({
  id: true,
});

export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;

// Room material selections
export const roomMaterials = pgTable("room_materials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  roomId: varchar("room_id").notNull(),
  productId: varchar("product_id").notNull(),
  finish: text("finish"),
  treatment: text("treatment"),
  position: text("position"),
  quantity: integer("quantity").default(1),
  notes: text("notes"),
});

export const insertRoomMaterialSchema = createInsertSchema(roomMaterials).omit({
  id: true,
});

export type InsertRoomMaterial = z.infer<typeof insertRoomMaterialSchema>;
export type RoomMaterial = typeof roomMaterials.$inferSelect;

// Extended type for room material with product details
export type RoomMaterialWithProduct = RoomMaterial & {
  product: Product;
};

// Extended type for room with materials
export type RoomWithMaterials = Room & {
  materials: RoomMaterialWithProduct[];
};

// Extended type for project with rooms
export type ProjectWithRooms = Project & {
  rooms: RoomWithMaterials[];
};
