import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Re-export auth models
export * from "./models/auth";

// Enums
export const taskStatusEnum = pgEnum("task_status", ["pending", "in_progress", "completed", "cancelled"]);
export const taskPriorityEnum = pgEnum("task_priority", ["low", "medium", "high", "urgent"]);
export const userRoleEnum = pgEnum("user_role", ["admin", "manager", "employee"]);

// Employees table
export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  employeeNumber: varchar("employee_number").notNull().unique(),
  fullName: varchar("full_name").notNull(),
  email: varchar("email").notNull().unique(),
  phone: varchar("phone"),
  department: varchar("department").notNull(),
  position: varchar("position").notNull(),
  gradeRank: varchar("grade_rank"),
  role: userRoleEnum("role").default("employee").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  hireDate: timestamp("hire_date").defaultNow(),
  username: varchar("username").unique(),
  passwordHash: varchar("password_hash"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Tasks table
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  status: taskStatusEnum("status").default("pending").notNull(),
  priority: taskPriorityEnum("priority").default("medium").notNull(),
  assignedTo: varchar("assigned_to"),
  createdBy: varchar("created_by"),
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Agenda/Calendar Events table
export const agendaEvents = pgTable("agenda_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title").notNull(),
  description: text("description"),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  location: varchar("location"),
  isAllDay: boolean("is_all_day").default(false),
  createdBy: varchar("created_by"),
  attendees: text("attendees").array(),
  externalCalendarId: varchar("external_calendar_id"),
  externalCalendarType: varchar("external_calendar_type"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Permissions table with granular create/edit/delete permissions
export const permissions = pgTable("permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").notNull(),
  // Task permissions
  canCreateTasks: boolean("can_create_tasks").default(false).notNull(),
  canEditTasks: boolean("can_edit_tasks").default(false).notNull(),
  canDeleteTasks: boolean("can_delete_tasks").default(false).notNull(),
  // Employee permissions
  canCreateEmployees: boolean("can_create_employees").default(false).notNull(),
  canEditEmployees: boolean("can_edit_employees").default(false).notNull(),
  canDeleteEmployees: boolean("can_delete_employees").default(false).notNull(),
  // Agenda permissions
  canCreateAgenda: boolean("can_create_agenda").default(false).notNull(),
  canEditAgenda: boolean("can_edit_agenda").default(false).notNull(),
  canDeleteAgenda: boolean("can_delete_agenda").default(false).notNull(),
  // Other permissions
  canViewReports: boolean("can_view_reports").default(false).notNull(),
  canManagePermissions: boolean("can_manage_permissions").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const employeesRelations = relations(employees, ({ many, one }) => ({
  assignedTasks: many(tasks, { relationName: "assignedTasks" }),
  createdTasks: many(tasks, { relationName: "createdTasks" }),
  agendaEvents: many(agendaEvents),
  permissions: one(permissions),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(employees, {
    fields: [tasks.assignedTo],
    references: [employees.id],
    relationName: "assignedTasks",
  }),
  creator: one(employees, {
    fields: [tasks.createdBy],
    references: [employees.id],
    relationName: "createdTasks",
  }),
}));

export const agendaEventsRelations = relations(agendaEvents, ({ one }) => ({
  creator: one(employees, {
    fields: [agendaEvents.createdBy],
    references: [employees.id],
  }),
}));

export const permissionsRelations = relations(permissions, ({ one }) => ({
  employee: one(employees, {
    fields: [permissions.employeeId],
    references: [employees.id],
  }),
}));

// Insert schemas
export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
});

export const insertAgendaEventSchema = createInsertSchema(agendaEvents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertPermissionSchema = createInsertSchema(permissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export type AgendaEvent = typeof agendaEvents.$inferSelect;
export type InsertAgendaEvent = z.infer<typeof insertAgendaEventSchema>;

export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = z.infer<typeof insertPermissionSchema>;

export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type UserRole = "admin" | "manager" | "employee";
