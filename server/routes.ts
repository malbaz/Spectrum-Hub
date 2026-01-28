import type { Express, RequestHandler, Request, Response, NextFunction } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { insertEmployeeSchema, insertTaskSchema, insertAgendaEventSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db";

declare module "express-session" {
  interface SessionData {
    employeeId?: string;
  }
}

// Helper to get current employee from session
async function getCurrentEmployee(req: Request) {
  if (!req.session?.employeeId) return null;
  return await storage.getEmployee(req.session.employeeId);
}

// Helper to check permissions
async function checkPermission(req: Request, permissionKey: string): Promise<boolean> {
  const employee = await getCurrentEmployee(req);
  if (!employee) return false;
  
  if (employee.role === "admin") {
    return true;
  }
  
  const permission = await storage.getPermission(employee.id);
  if (!permission) return false;
  
  return permission[permissionKey as keyof typeof permission] === true;
}

// Middleware to check if user is authenticated
const isAuthenticated: RequestHandler = async (req, res, next) => {
  if (!req.session?.employeeId) {
    return res.status(401).json({ message: "يجب تسجيل الدخول أولاً" });
  }
  
  const employee = await storage.getEmployee(req.session.employeeId);
  if (!employee || !employee.isActive) {
    req.session.destroy(() => {});
    return res.status(401).json({ message: "جلسة غير صالحة" });
  }
  
  next();
};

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
  // Setup session
  const PgStore = connectPgSimple(session);
  app.use(
    session({
      store: new PgStore({
        pool,
        tableName: "sessions",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "spectrum-management-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      },
    })
  );

  // Auth Routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      console.log("Login attempt:", { username, passwordLength: password?.length });
      
      if (!username || !password) {
        return res.status(400).json({ message: "اسم المستخدم وكلمة المرور مطلوبان" });
      }

      const employee = await storage.getEmployeeByUsername(username);
      console.log("Employee found:", employee ? { id: employee.id, username: employee.username, hasPasswordHash: !!employee.passwordHash } : null);
      
      if (!employee) {
        return res.status(401).json({ message: "اسم المستخدم أو كلمة المرور غير صحيحة" });
      }

      if (!employee.isActive) {
        return res.status(401).json({ message: "الحساب غير مفعل" });
      }

      if (!employee.passwordHash) {
        return res.status(401).json({ message: "لم يتم تعيين كلمة مرور لهذا الحساب" });
      }

      const isValidPassword = await bcrypt.compare(password, employee.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "اسم المستخدم أو كلمة المرور غير صحيحة" });
      }

      req.session.employeeId = employee.id;
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "فشل حفظ الجلسة" });
        }
        console.log("Session saved successfully:", req.session.id, req.session.employeeId);
        const { passwordHash, ...safeEmployee } = employee;
        res.json({ message: "تم تسجيل الدخول بنجاح", employee: safeEmployee });
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "فشل تسجيل الدخول" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "فشل تسجيل الخروج" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "تم تسجيل الخروج بنجاح" });
    });
  });

  app.get("/api/auth/me", async (req, res) => {
    console.log("Auth check - Session ID:", req.session?.id, "Employee ID:", req.session?.employeeId);
    if (!req.session?.employeeId) {
      return res.status(401).json({ message: "غير مسجل الدخول" });
    }

    const employee = await storage.getEmployee(req.session.employeeId);
    if (!employee) {
      req.session.destroy(() => {});
      return res.status(401).json({ message: "جلسة غير صالحة" });
    }

    const { passwordHash, ...safeEmployee } = employee;
    res.json(safeEmployee);
  });

  // Set credentials for employee (admin only)
  app.post("/api/employees/:id/credentials", isAuthenticated, requirePermission("canEditEmployees"), async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ message: "اسم المستخدم وكلمة المرور مطلوبان" });
      }

      if (password.length < 4) {
        return res.status(400).json({ message: "كلمة المرور يجب أن تكون 4 أحرف على الأقل" });
      }

      // Check if username already exists for another employee
      const employeeId = req.params.id as string;
      const existingEmployee = await storage.getEmployeeByUsername(username);
      if (existingEmployee && existingEmployee.id !== employeeId) {
        return res.status(400).json({ message: "اسم المستخدم مستخدم بالفعل" });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const employee = await storage.updateEmployee(employeeId, {
        username,
        passwordHash,
      });

      if (!employee) {
        return res.status(404).json({ message: "الموظف غير موجود" });
      }

      res.json({ message: "تم تعيين بيانات الدخول بنجاح" });
    } catch (error) {
      console.error("Error setting credentials:", error);
      res.status(500).json({ message: "فشل في تعيين بيانات الدخول" });
    }
  });

  // Employees API - Read (all authenticated users can read)
  app.get("/api/employees", isAuthenticated, async (req, res) => {
    try {
      const employees = await storage.getEmployees();
      // Remove password hashes from response
      const safeEmployees = employees.map(({ passwordHash, ...emp }) => emp);
      res.json(safeEmployees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ message: "فشل في جلب بيانات الموظفين" });
    }
  });

  app.get("/api/employees/:id", isAuthenticated, async (req, res) => {
    try {
      const employee = await storage.getEmployee(req.params.id as string);
      if (!employee) {
        return res.status(404).json({ message: "الموظف غير موجود" });
      }
      const { passwordHash, ...safeEmployee } = employee;
      res.json(safeEmployee);
    } catch (error) {
      console.error("Error fetching employee:", error);
      res.status(500).json({ message: "فشل في جلب بيانات الموظف" });
    }
  });

  // Employees API - Write (requires canManageEmployees permission)
  app.post("/api/employees", async (req, res) => {
    try {
      const existingEmployees = await storage.getEmployees();
      
      // If there are existing employees, require authentication and permission
      if (existingEmployees.length > 0) {
        if (!req.session?.employeeId) {
          return res.status(401).json({ message: "يجب تسجيل الدخول أولاً" });
        }
        const hasPermission = await checkPermission(req, "canCreateEmployees");
        if (!hasPermission) {
          return res.status(403).json({ message: "ليس لديك صلاحية لإضافة موظفين" });
        }
      }

      const data = insertEmployeeSchema.parse(req.body);
      const employee = await storage.createEmployee(data);
      
      // Create default permissions for the employee based on role
      const isAdmin = employee.role === "admin";
      const isManager = employee.role === "admin" || employee.role === "manager";
      await storage.createOrUpdatePermission({
        employeeId: employee.id,
        canCreateTasks: isManager,
        canEditTasks: isManager,
        canDeleteTasks: isAdmin,
        canCreateEmployees: isAdmin,
        canEditEmployees: isAdmin,
        canDeleteEmployees: isAdmin,
        canCreateAgenda: isManager,
        canEditAgenda: isManager,
        canDeleteAgenda: isAdmin,
        canViewReports: true,
        canManagePermissions: isAdmin,
      });

      // If this is the first employee (admin setup), set credentials from request
      if (existingEmployees.length === 0 && req.body.username && req.body.password) {
        const passwordHash = await bcrypt.hash(req.body.password, 10);
        await storage.updateEmployee(employee.id, {
          username: req.body.username,
          passwordHash,
        });
      }
      
      const { passwordHash, ...safeEmployee } = employee;
      res.status(201).json(safeEmployee);
    } catch (error) {
      console.error("Error creating employee:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في إضافة الموظف" });
    }
  });

  app.put("/api/employees/:id", isAuthenticated, requirePermission("canEditEmployees"), async (req, res) => {
    try {
      // Don't allow updating username/password through this route
      const { username, passwordHash, password, ...updateData } = req.body;
      const data = insertEmployeeSchema.partial().parse(updateData);
      const employee = await storage.updateEmployee(req.params.id as string, data);
      if (!employee) {
        return res.status(404).json({ message: "الموظف غير موجود" });
      }
      const { passwordHash: _, ...safeEmployee } = employee;
      res.json(safeEmployee);
    } catch (error) {
      console.error("Error updating employee:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "بيانات غير صحيحة", errors: error.errors });
      }
      res.status(500).json({ message: "فشل في تحديث بيانات الموظف" });
    }
  });

  app.delete("/api/employees/:id", isAuthenticated, requirePermission("canDeleteEmployees"), async (req, res) => {
    try {
      await storage.deletePermission(req.params.id as string);
      await storage.deleteEmployee(req.params.id as string);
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
      const task = await storage.getTask(req.params.id as string);
      if (!task) {
        return res.status(404).json({ message: "المهمة غير موجودة" });
      }
      res.json(task);
    } catch (error) {
      console.error("Error fetching task:", error);
      res.status(500).json({ message: "فشل في جلب المهمة" });
    }
  });

  // Tasks API - Write (requires task permissions)
  app.post("/api/tasks", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canCreateTasks");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لإضافة مهام" });
      }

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
      const hasPermission = await checkPermission(req, "canEditTasks");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لتعديل المهام" });
      }

      const body = { ...req.body };
      if (body.dueDate && typeof body.dueDate === "string") {
        body.dueDate = new Date(body.dueDate);
      }
      if (body.dueDate === "") {
        body.dueDate = null;
      }

      const data = insertTaskSchema.partial().parse(body);
      const task = await storage.updateTask(req.params.id as string, data);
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
      const hasPermission = await checkPermission(req, "canDeleteTasks");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لحذف المهام" });
      }

      await storage.deleteTask(req.params.id as string);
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
      const event = await storage.getAgendaEvent(req.params.id as string);
      if (!event) {
        return res.status(404).json({ message: "الحدث غير موجود" });
      }
      res.json(event);
    } catch (error) {
      console.error("Error fetching agenda event:", error);
      res.status(500).json({ message: "فشل في جلب الحدث" });
    }
  });

  // Agenda API - Write (requires agenda permissions)
  app.post("/api/agenda", isAuthenticated, async (req, res) => {
    try {
      const hasPermission = await checkPermission(req, "canCreateAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لإضافة أحداث" });
      }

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
      const hasPermission = await checkPermission(req, "canEditAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لتعديل الأحداث" });
      }

      const body = { ...req.body };
      if (body.startTime && typeof body.startTime === "string") {
        body.startTime = new Date(body.startTime);
      }
      if (body.endTime && typeof body.endTime === "string") {
        body.endTime = new Date(body.endTime);
      }

      const data = insertAgendaEventSchema.partial().parse(body);
      const event = await storage.updateAgendaEvent(req.params.id as string, data);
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
      const hasPermission = await checkPermission(req, "canDeleteAgenda");
      const existingEmployees = await storage.getEmployees();
      if (!hasPermission && existingEmployees.length > 0) {
        return res.status(403).json({ message: "ليس لديك صلاحية لحذف الأحداث" });
      }

      await storage.deleteAgendaEvent(req.params.id as string);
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
      const permission = await storage.getPermission(req.params.employeeId as string);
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
        employeeId: req.params.employeeId as string,
        canCreateTasks: req.body.canCreateTasks ?? false,
        canEditTasks: req.body.canEditTasks ?? false,
        canDeleteTasks: req.body.canDeleteTasks ?? false,
        canCreateEmployees: req.body.canCreateEmployees ?? false,
        canEditEmployees: req.body.canEditEmployees ?? false,
        canDeleteEmployees: req.body.canDeleteEmployees ?? false,
        canCreateAgenda: req.body.canCreateAgenda ?? false,
        canEditAgenda: req.body.canEditAgenda ?? false,
        canDeleteAgenda: req.body.canDeleteAgenda ?? false,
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
