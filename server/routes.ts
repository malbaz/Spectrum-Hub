import type { Express, RequestHandler } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { insertEmployeeSchema, insertTaskSchema, insertAgendaEventSchema } from "@shared/schema";
import { z } from "zod";

// Helper to check permissions
async function checkPermission(req: any, permissionKey: string): Promise<boolean> {
  const userId = req.user?.claims?.sub;
  if (!userId) return false;
  
  // Get employee by user ID
  const employees = await storage.getEmployees();
  const employee = employees.find(e => e.userId === userId);
  
  if (!employee) {
    // If user is not an employee, they only have read access
    return false;
  }
  
  // Admin role has all permissions
  if (employee.role === "admin") {
    return true;
  }
  
  // Check specific permission
  const permission = await storage.getPermission(employee.id);
  if (!permission) return false;
  
  return permission[permissionKey as keyof typeof permission] === true;
}

// Middleware to require specific permission
const requirePermission = (permissionKey: string): RequestHandler => {
  return async (req, res, next) => {
    const hasPermission = await checkPermission(req, permissionKey);
    if (!hasPermission) {
      return res.status(403).json({ message: "ليس لديك صلاحية لهذا الإجراء" });
    }
    next();
  };
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // Employees API - Read (all authenticated users can read)
  app.get("/api/employees", isAuthenticated, async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ message: "فشل في جلب بيانات الموظفين" });
    }
  });

  app.get("/api/employees/:id", isAuthenticated, async (req, res) => {
    try {
      const employee = await storage.getEmployee(req.params.id);
      if (!employee) {
        return res.status(404).json({ message: "الموظف غير موجود" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ message: "فشل في جلب بيانات الموظف" });
    }
  });

  // Employees API - Write (requires canManageEmployees permission)
  app.post("/api/employees", isAuthenticated, async (req, res) => {
    try {
      // Check permission for managing employees
      const hasPermission = await checkPermission(req, "canManageEmployees");
      // Allow if user has permission, or if no employees exist yet (first employee setup)
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لإضافة موظفين" });
      }

      const data = insertEmployeeSchema.parse(req.body);
      const employee = await storage.createEmployee(data);
      
      // Create default permissions for the employee
      await storage.createOrUpdatePermission({
        employeeId: employee.id,
        canManageTasks: employee.role === "admin" || employee.role === "manager",
        canManageEmployees: employee.role === "admin",
        canManageAgenda: employee.role === "admin" || employee.role === "manager",
        canViewReports: true,
        canManagePermissions: employee.role === "admin",
      });
      
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating employee:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة الموظف" });
    }
  });

  app.put("/api/employees/:id", isAuthenticated, requirePermission("canManageEmployees"), async (req, res) => {
    try {
      const data = insertEmployeeSchema.partial().parse(req.body);
      const employee = await storage.updateEmployee(req.params.id, data);
      if (!employee) {
        return res.status(404).json({ message: "الموظف غير موجود" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating employee:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث بيانات الموظف" });
    }
  });

  app.delete("/api/employees/:id", isAuthenticated, requirePermission("canManageEmployees"), async (req, res) => {
    try {
      await storage.deletePermission(req.params.id);
      await storage.deleteEmployee(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting employee:", error);
      res.status(500).json({ message: "فشل في حذف الموظف" });
    }
  });

  // Tasks API - Read (all authenticated users can read)
  app.get("/api/tasks", isAuthenticated, async (req, res) => {
    try {
      const tasks = await storage.getTasks();
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "فشل في جلب المهام" });
    }
  });

  app.get("/api/tasks/:id", isAuthenticated, async (req, res) => {
    try {
      const task = await storage.getTask(req.params.id);
      if (!task) {
        return res.status(404).json({ message: "المهمة غير موجودة" });
      }
      res.json(task);
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ message: "فشل في جلب المهمة" });
    }
  });

  // Tasks API - Write (requires canManageTasks permission)
  app.post("/api/tasks", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageTasks");
      const existingEmployees = await storage.getEmployees();
      // Allow if has permission or no employees setup yet
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لإضافة مهام" });
      }

      // Process dueDate if provided as string
      const body = { ...req.body };
      if (body.dueDate && typeof body.dueDate === "string") {
        body.dueDate = new Date(body.dueDate);
      }
      if (body.dueDate === "") {
        body.dueDate = null;
      }

      const data = insertTaskSchema.parse(body);
      const task = await storage.createTask(data);
      res.status(201).json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة المهمة" });
    }
  });

  app.put("/api/tasks/:id", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageTasks");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لتعديل المهام" });
      }

      // Process dueDate if provided as string
      const body = { ...req.body };
      if (body.dueDate && typeof body.dueDate === "string") {
        body.dueDate = new Date(body.dueDate);
      }
      if (body.dueDate === "") {
        body.dueDate = null;
      }

      const data = insertTaskSchema.partial().parse(body);
      const task = await storage.updateTask(req.params.id, data);
      if (!task) {
        return res.status(404).json({ message: "المهمة غير موجودة" });
      }
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث المهمة" });
    }
  });

  app.delete("/api/tasks/:id", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageTasks");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لحذف المهام" });
      }

      await storage.deleteTask(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ message: "فشل في حذف المهمة" });
    }
  });

  // Agenda API - Read (all authenticated users can read)
  app.get("/api/agenda", isAuthenticated, async (req, res) => {
    try {
      const events = await storage.getAgendaEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching agenda events:", error);
      res.status(500).json({ message: "فشل في جلب الأحداث" });
    }
  });

  app.get("/api/agenda/:id", isAuthenticated, async (req, res) => {
    try {
      const event = await storage.getAgendaEvent(req.params.id);
      if (!event) {
        return res.status(404).json({ message: "الحدث غير موجود" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching agenda event:", error);
      res.status(500).json({ message: "فشل في جلب الحدث" });
    }
  });

  // Agenda API - Write (requires canManageAgenda permission)
  app.post("/api/agenda", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لإضافة أحداث" });
      }

      // Process dates if provided as strings
      const body = { ...req.body };
      if (body.startTime && typeof body.startTime === "string") {
        body.startTime = new Date(body.startTime);
      }
      if (body.endTime && typeof body.endTime === "string") {
        body.endTime = new Date(body.endTime);
      }

      const data = insertAgendaEventSchema.parse(body);
      const event = await storage.createAgendaEvent(data);
      res.status(201).json(event);
    } catch (error) {
      console.error("Error creating agenda event:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة الحدث" });
    }
  });

  app.put("/api/agenda/:id", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لتعديل الأحداث" });
      }

      // Process dates if provided as strings
      const body = { ...req.body };
      if (body.startTime && typeof body.startTime === "string") {
        body.startTime = new Date(body.startTime);
      }
      if (body.endTime && typeof body.endTime === "string") {
        body.endTime = new Date(body.endTime);
      }

      const data = insertAgendaEventSchema.partial().parse(body);
      const event = await storage.updateAgendaEvent(req.params.id, data);
      if (!event) {
        return res.status(404).json({ message: "الحدث غير موجود" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error updating agenda event:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث الحدث" });
    }
  });

  app.delete("/api/agenda/:id", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canManageAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لحذف الأحداث" });
      }

      await storage.deleteAgendaEvent(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting agenda event:", error);
      res.status(500).json({ message: "فشل في حذف الحدث" });
    }
  });

  // Permissions API - Read (all authenticated users can read)
  app.get("/api/permissions", isAuthenticated, async (req, res) => {
    try {
      const perms = await storage.getPermissions();
      res.json(perms);
    } catch (error) {
      console.error("Error fetching permissions:", error);
      res.status(500).json({ message: "فشل في جلب الصلاحيات" });
    }
  });

  app.get("/api/permissions/:employeeId", isAuthenticated, async (req, res) => {
    try {
      const permission = await storage.getPermission(req.params.employeeId);
      if (!permission) {
        return res.status(404).json({ message: "الصلاحيات غير موجودة" });
      }
      res.json(permission);
    } catch (error) {
      console.error("Error fetching permission:", error);
      res.status(500).json({ message: "فشل في جلب الصلاحيات" });
    }
  });

  // Permissions API - Write (requires canManagePermissions permission)
  app.put("/api/permissions/:employeeId", isAuthenticated, requirePermission("canManagePermissions"), async (req, res) => {
    try {
      const permission = await storage.createOrUpdatePermission({
        employeeId: req.params.employeeId,
        canManageTasks: req.body.canManageTasks ?? false,
        canManageEmployees: req.body.canManageEmployees ?? false,
        canManageAgenda: req.body.canManageAgenda ?? false,
        canViewReports: req.body.canViewReports ?? false,
        canManagePermissions: req.body.canManagePermissions ?? false,
      });
      res.json(permission);
    } catch (error) {
      console.error("Error updating permission:", error);
      res.status(500).json({ message: "فشل في تحديث الصلاحيات" });
    }
  });

  return httpServer;
}
