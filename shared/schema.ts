import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  varchar,
  timestamp,
  jsonb,
  index,
  boolean,
  integer,
  date,
  real,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table - required for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table - required for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().notNull(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  theme: varchar("theme").default("default"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const properties = pgTable("properties", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  address: text("address").notNull(), // Full formatted address (for backward compatibility and display)
  street: text("street").notNull(), // Street address (e.g., "123 Main Street")
  unit: text("unit"), // Unit/Apt number (optional)
  city: text("city").notNull(),
  state: text("state").notNull(),
  zipCode: text("zip_code").notNull(),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const propertyShares = pgTable("property_shares", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  propertyId: varchar("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: varchar("role").notNull().default("viewer"), // owner, editor, viewer
  createdAt: timestamp("created_at").defaultNow(),
});

export const equipmentCategories = pgTable("equipment_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  icon: text("icon").notNull(),
  color: text("color").notNull(),
});

export const equipment = pgTable("equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  propertyId: varchar("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  categoryId: varchar("category_id").notNull().references(() => equipmentCategories.id),
  name: text("name").notNull(),
  make: text("make"),
  model: text("model"),
  serialNumber: text("serial_number"),
  installationDate: date("installation_date"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const maintenanceTasks = pgTable("maintenance_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  equipmentId: varchar("equipment_id").references(() => equipment.id, { onDelete: "cascade" }),
  propertyId: varchar("property_id").notNull().references(() => properties.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description"),
  instructions: text("instructions"),
  frequency: integer("frequency").notNull(), // in days
  priority: varchar("priority").notNull().default("medium"), // low, medium, high
  category: text("category"),
  dueDate: date("due_date").notNull(),
  completedAt: timestamp("completed_at"),
  completedBy: varchar("completed_by").references(() => users.id),
  isRecurring: boolean("is_recurring").default(true),
  estimatedCostDIY: text("estimated_cost_diy"),
  estimatedCostContractor: text("estimated_cost_contractor"),
  estimatedDurationHours: real("estimated_duration_hours"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const taskHistory = pgTable("task_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => maintenanceTasks.id, { onDelete: "cascade" }),
  completedAt: timestamp("completed_at").notNull(),
  completedBy: varchar("completed_by").notNull().references(() => users.id),
  notes: text("notes"),
  nextDueDate: date("next_due_date"),
  hoursSpent: integer("hours_spent"),
  minutesSpent: integer("minutes_spent"),
  totalCost: text("total_cost"),
  completedByType: varchar("completed_by_type").default("diy"), // 'diy' or 'contractor'
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  properties: many(properties),
  propertyShares: many(propertyShares),
  completedTasks: many(maintenanceTasks),
}));

export const propertiesRelations = relations(properties, ({ one, many }) => ({
  owner: one(users, {
    fields: [properties.ownerId],
    references: [users.id],
  }),
  equipment: many(equipment),
  tasks: many(maintenanceTasks),
  shares: many(propertyShares),
}));

export const propertySharesRelations = relations(propertyShares, ({ one }) => ({
  property: one(properties, {
    fields: [propertyShares.propertyId],
    references: [properties.id],
  }),
  user: one(users, {
    fields: [propertyShares.userId],
    references: [users.id],
  }),
}));

export const equipmentCategoriesRelations = relations(equipmentCategories, ({ many }) => ({
  equipment: many(equipment),
}));

export const equipmentRelations = relations(equipment, ({ one, many }) => ({
  property: one(properties, {
    fields: [equipment.propertyId],
    references: [properties.id],
  }),
  category: one(equipmentCategories, {
    fields: [equipment.categoryId],
    references: [equipmentCategories.id],
  }),
  tasks: many(maintenanceTasks),
}));

export const maintenanceTasksRelations = relations(maintenanceTasks, ({ one, many }) => ({
  equipment: one(equipment, {
    fields: [maintenanceTasks.equipmentId],
    references: [equipment.id],
  }),
  property: one(properties, {
    fields: [maintenanceTasks.propertyId],
    references: [properties.id],
  }),
  completedBy: one(users, {
    fields: [maintenanceTasks.completedBy],
    references: [users.id],
  }),
  history: many(taskHistory),
}));

export const taskHistoryRelations = relations(taskHistory, ({ one }) => ({
  task: one(maintenanceTasks, {
    fields: [taskHistory.taskId],
    references: [maintenanceTasks.id],
  }),
  completedBy: one(users, {
    fields: [taskHistory.completedBy],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertPropertySchema = createInsertSchema(properties).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertEquipmentSchema = createInsertSchema(equipment).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertMaintenanceTaskSchema = createInsertSchema(maintenanceTasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPropertyShareSchema = createInsertSchema(propertyShares).omit({
  id: true,
  createdAt: true,
});

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Property = typeof properties.$inferSelect;
export type InsertProperty = z.infer<typeof insertPropertySchema>;
export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type EquipmentCategory = typeof equipmentCategories.$inferSelect;
export type MaintenanceTask = typeof maintenanceTasks.$inferSelect;
export type InsertMaintenanceTask = z.infer<typeof insertMaintenanceTaskSchema>;
export type PropertyShare = typeof propertyShares.$inferSelect;
export type InsertPropertyShare = z.infer<typeof insertPropertyShareSchema>;
export type TaskHistory = typeof taskHistory.$inferSelect;

// Reporting types
export const monthlySpendSchema = z.object({
  month: z.string(),
  year: z.number(),
  totalCost: z.number(),
  diyCount: z.number(),
  contractorCount: z.number(),
  diyCost: z.number(),
  contractorCost: z.number(),
  totalHours: z.number(),
  taskCount: z.number(),
});

export const equipmentCostSchema = z.object({
  categoryId: z.string(),
  categoryName: z.string(),
  equipmentId: z.string().nullable(),
  equipmentName: z.string().nullable(),
  totalCost: z.number(),
  totalHours: z.number(),
  taskCount: z.number(),
  avgCostPerTask: z.number(),
  diyPercentage: z.number(),
});

export const forecastDataSchema = z.object({
  next30Days: z.object({
    estimatedCost: z.number(),
    estimatedHours: z.number(),
    taskCount: z.number(),
    byCategory: z.array(z.object({
      categoryName: z.string(),
      estimatedCost: z.number(),
      estimatedHours: z.number(),
      taskCount: z.number(),
    })),
  }),
  next90Days: z.object({
    estimatedCost: z.number(),
    estimatedHours: z.number(),
    taskCount: z.number(),
  }),
  annualProjection: z.object({
    estimatedCost: z.number(),
    estimatedHours: z.number(),
    basedOnMonths: z.number(),
  }),
});

export const insightsSummarySchema = z.object({
  totalSpend: z.number(),
  totalHours: z.number(),
  completedTaskCount: z.number(),
  avgCostPerTask: z.number(),
  avgHoursPerTask: z.number(),
  diyPercentage: z.number(),
  contractorPercentage: z.number(),
  mostExpensiveCategory: z.string().nullable(),
  monthlyTrend: z.array(monthlySpendSchema),
  equipmentCosts: z.array(equipmentCostSchema),
  forecast: forecastDataSchema,
  periodStart: z.string(),
  periodEnd: z.string(),
});

export type MonthlySpend = z.infer<typeof monthlySpendSchema>;
export type EquipmentCost = z.infer<typeof equipmentCostSchema>;
export type ForecastData = z.infer<typeof forecastDataSchema>;
export type InsightsSummary = z.infer<typeof insightsSummarySchema>;
