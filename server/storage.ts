import { 
  employees, tasks, agendaEvents, permissions,
  type Employee, type InsertEmployee,
  type Task, type InsertTask,
  type AgendaEvent, type InsertAgendaEvent,
  type Permission, type InsertPermission
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Employees
  getEmployees(): Promise<Employee[]>;
  getEmployee(id: string): Promise<Employee | undefined>;
  getEmployeeByEmail(email: string): Promise<Employee | undefined>;
  getEmployeeByUsername(username: string): Promise<Employee | undefined>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(id: string, employee: Partial<InsertEmployee & { username?: string; passwordHash?: string }>): Promise<Employee | undefined>;
  deleteEmployee(id: string): Promise<boolean>;

  // Tasks
  getTasks(): Promise<Task[]>;
  getTask(id: string): Promise<Task | undefined>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, task: Partial<InsertTask>): Promise<Task | undefined>;
  deleteTask(id: string): Promise<boolean>;

  // Agenda Events
  getAgendaEvents(): Promise<AgendaEvent[]>;
  getAgendaEvent(id: string): Promise<AgendaEvent | undefined>;
  createAgendaEvent(event: InsertAgendaEvent): Promise<AgendaEvent>;
  updateAgendaEvent(id: string, event: Partial<InsertAgendaEvent>): Promise<AgendaEvent | undefined>;
  deleteAgendaEvent(id: string): Promise<boolean>;

  // Permissions
  getPermissions(): Promise<Permission[]>;
  getPermission(employeeId: string): Promise<Permission | undefined>;
  createOrUpdatePermission(permission: InsertPermission): Promise<Permission>;
  deletePermission(employeeId: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // Employees
  async getEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).orderBy(desc(employees.createdAt));
  }

  async getEmployee(id: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.id, id));
    return employee;
  }

  async getEmployeeByEmail(email: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.email, email));
    return employee;
  }

  async getEmployeeByUsername(username: string): Promise<Employee | undefined> {
    const [employee] = await db.select().from(employees).where(eq(employees.username, username));
    return employee;
  }

  async createEmployee(employee: InsertEmployee): Promise<Employee> {
    const [created] = await db.insert(employees).values(employee).returning();
    return created;
  }

  async updateEmployee(id: string, employee: Partial<InsertEmployee>): Promise<Employee | undefined> {
    const [updated] = await db
      .update(employees)
      .set({ ...employee, updatedAt: new Date() })
      .where(eq(employees.id, id))
      .returning();
    return updated;
  }

  async deleteEmployee(id: string): Promise<boolean> {
    const result = await db.delete(employees).where(eq(employees.id, id));
    return true;
  }

  // Tasks
  async getTasks(): Promise<Task[]> {
    return await db.select().from(tasks).orderBy(desc(tasks.createdAt));
  }

  async getTask(id: string): Promise<Task | undefined> {
    const [task] = await db.select().from(tasks).where(eq(tasks.id, id));
    return task;
  }

  async createTask(task: InsertTask): Promise<Task> {
    const [created] = await db.insert(tasks).values(task).returning();
    return created;
  }

  async updateTask(id: string, task: Partial<InsertTask>): Promise<Task | undefined> {
    const updateData: any = { ...task, updatedAt: new Date() };
    if (task.status === "completed") {
      updateData.completedAt = new Date();
    }
    const [updated] = await db
      .update(tasks)
      .set(updateData)
      .where(eq(tasks.id, id))
      .returning();
    return updated;
  }

  async deleteTask(id: string): Promise<boolean> {
    await db.delete(tasks).where(eq(tasks.id, id));
    return true;
  }

  // Agenda Events
  async getAgendaEvents(): Promise<AgendaEvent[]> {
    return await db.select().from(agendaEvents).orderBy(agendaEvents.startTime);
  }

  async getAgendaEvent(id: string): Promise<AgendaEvent | undefined> {
    const [event] = await db.select().from(agendaEvents).where(eq(agendaEvents.id, id));
    return event;
  }

  async createAgendaEvent(event: InsertAgendaEvent): Promise<AgendaEvent> {
    const [created] = await db.insert(agendaEvents).values(event).returning();
    return created;
  }

  async updateAgendaEvent(id: string, event: Partial<InsertAgendaEvent>): Promise<AgendaEvent | undefined> {
    const [updated] = await db
      .update(agendaEvents)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(agendaEvents.id, id))
      .returning();
    return updated;
  }

  async deleteAgendaEvent(id: string): Promise<boolean> {
    await db.delete(agendaEvents).where(eq(agendaEvents.id, id));
    return true;
  }

  // Permissions
  async getPermissions(): Promise<Permission[]> {
    return await db.select().from(permissions);
  }

  async getPermission(employeeId: string): Promise<Permission | undefined> {
    const [permission] = await db.select().from(permissions).where(eq(permissions.employeeId, employeeId));
    return permission;
  }

  async createOrUpdatePermission(permission: InsertPermission): Promise<Permission> {
    const existing = await this.getPermission(permission.employeeId);
    if (existing) {
      const [updated] = await db
        .update(permissions)
        .set({ ...permission, updatedAt: new Date() })
        .where(eq(permissions.employeeId, permission.employeeId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(permissions).values(permission).returning();
      return created;
    }
  }

  async deletePermission(employeeId: string): Promise<boolean> {
    await db.delete(permissions).where(eq(permissions.employeeId, employeeId));
    return true;
  }
}

export const storage = new DatabaseStorage();
