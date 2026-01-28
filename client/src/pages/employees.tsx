import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Edit, Trash2, Users, Mail, Phone, Building, Briefcase, Key, FileDown } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ExportImportMenu } from "@/components/export-import-menu";
import * as XLSX from "xlsx";
import type { Employee } from "@shared/schema";

// Function to download import template with Arabic headers
function downloadImportTemplate() {
  const templateData = [
    {
      "رقم الموظف": "001",
      "الاسم الكامل": "محمد أحمد العلي",
      "البريد الإلكتروني": "mohammed@example.com",
      "الهاتف": "0501234567",
      "القسم": "مكتب إدارة الطيف الترددي",
      "المنصب": "مهندس ترددات",
      "الرتبة/المرتبة": "المرتبة العاشرة",
    },
    {
      "رقم الموظف": "002",
      "الاسم الكامل": "سارة خالد السعيد",
      "البريد الإلكتروني": "sara@example.com",
      "الهاتف": "0507654321",
      "القسم": "مكتب إدارة الطيف الترددي",
      "المنصب": "أخصائي تراخيص",
      "الرتبة/المرتبة": "المرتبة الثامنة",
    },
  ];
  
  const worksheet = XLSX.utils.json_to_sheet(templateData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "الموظفين");
  
  // Set column widths for Arabic text
  worksheet["!cols"] = [
    { wch: 15 }, // رقم الموظف
    { wch: 30 }, // الاسم الكامل
    { wch: 30 }, // البريد الإلكتروني
    { wch: 15 }, // الهاتف
    { wch: 30 }, // القسم
    { wch: 25 }, // المنصب
    { wch: 20 }, // الرتبة/المرتبة
  ];
  
  XLSX.writeFile(workbook, "نموذج_استيراد_الموظفين.xlsx");
}

const employeeFormSchema = z.object({
  employeeNumber: z.string().min(1, "رقم الموظف مطلوب"),
  fullName: z.string().min(1, "الاسم الكامل مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().optional(),
  department: z.string().min(1, "القسم مطلوب"),
  position: z.string().min(1, "المنصب مطلوب"),
  gradeRank: z.string().optional(),
  role: z.enum(["admin", "manager", "employee"]),
  isActive: z.boolean(),
});

type EmployeeFormData = z.infer<typeof employeeFormSchema>;

const roleLabels = {
  admin: "مدير النظام",
  manager: "مدير",
  employee: "موظف",
};

const roleColors = {
  admin: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
  manager: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  employee: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
};

const departments = [
  "إدارة الطيف الترددي",
  "سكرتارية",
  "شعبة تخطيط الطيف الترددي",
  "شعبة عمليات الطيف الترددي",
  "مكتب التواصل لشؤون الطيف الترددي",
];

export default function EmployeesPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [credentialsDialogOpen, setCredentialsDialogOpen] = useState(false);
  const [credentialsEmployee, setCredentialsEmployee] = useState<Employee | null>(null);
  const [credentialsForm, setCredentialsForm] = useState({ username: "", password: "", confirmPassword: "" });

  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      employeeNumber: "",
      fullName: "",
      email: "",
      phone: "",
      department: "",
      position: "",
      gradeRank: "",
      role: "employee",
      isActive: true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      return apiRequest("POST", "/api/employees", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "تمت إضافة الموظف بنجاح" });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في إضافة الموظف", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EmployeeFormData & { id: string }) => {
      return apiRequest("PUT", `/api/employees/${data.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "تم تحديث بيانات الموظف بنجاح" });
      setIsDialogOpen(false);
      setEditingEmployee(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في تحديث البيانات", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/employees/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({ title: "تم حذف الموظف بنجاح" });
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في حذف الموظف", variant: "destructive" });
    },
  });

  const credentialsMutation = useMutation({
    mutationFn: async (data: { id: string; username: string; password: string }) => {
      return apiRequest("POST", `/api/employees/${data.id}/credentials`, {
        username: data.username,
        password: data.password,
      });
    },
    onSuccess: () => {
      toast({ title: "تم تعيين بيانات الدخول بنجاح" });
      setCredentialsDialogOpen(false);
      setCredentialsForm({ username: "", password: "", confirmPassword: "" });
    },
    onError: (error: any) => {
      toast({ 
        title: "حدث خطأ", 
        description: error.message || "فشل في تعيين بيانات الدخول", 
        variant: "destructive" 
      });
    },
  });

  const handleOpenCredentialsDialog = (employee: Employee) => {
    setCredentialsEmployee(employee);
    setCredentialsForm({ username: (employee as any).username || "", password: "", confirmPassword: "" });
    setCredentialsDialogOpen(true);
  };

  const handleSaveCredentials = () => {
    if (!credentialsEmployee) return;
    
    if (!credentialsForm.username.trim()) {
      toast({ title: "خطأ", description: "اسم المستخدم مطلوب", variant: "destructive" });
      return;
    }
    if (!credentialsForm.password.trim()) {
      toast({ title: "خطأ", description: "كلمة المرور مطلوبة", variant: "destructive" });
      return;
    }
    if (credentialsForm.password !== credentialsForm.confirmPassword) {
      toast({ title: "خطأ", description: "كلمتا المرور غير متطابقتين", variant: "destructive" });
      return;
    }
    if (credentialsForm.password.length < 4) {
      toast({ title: "خطأ", description: "كلمة المرور يجب أن تكون 4 أحرف على الأقل", variant: "destructive" });
      return;
    }

    credentialsMutation.mutate({
      id: credentialsEmployee.id,
      username: credentialsForm.username,
      password: credentialsForm.password,
    });
  };

  const handleOpenDialog = (employee?: Employee) => {
    if (employee) {
      setEditingEmployee(employee);
      form.reset({
        employeeNumber: employee.employeeNumber,
        fullName: employee.fullName,
        email: employee.email,
        phone: employee.phone || "",
        department: employee.department,
        position: employee.position,
        gradeRank: employee.gradeRank || "",
        role: employee.role as any,
        isActive: employee.isActive,
      });
    } else {
      setEditingEmployee(null);
      form.reset({
        employeeNumber: "",
        fullName: "",
        email: "",
        phone: "",
        department: "",
        position: "",
        gradeRank: "",
        role: "employee",
        isActive: true,
      });
    }
    setIsDialogOpen(true);
  };

  const onSubmit = (data: EmployeeFormData) => {
    if (editingEmployee) {
      updateMutation.mutate({ ...data, id: editingEmployee.id });
    } else {
      createMutation.mutate(data);
    }
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").slice(0, 2);
  };

  const filteredEmployees = employees?.filter(emp => {
    const matchesSearch = emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.employeeNumber.includes(searchQuery);
    const matchesDepartment = departmentFilter === "all" || emp.department === departmentFilter;
    return matchesSearch && matchesDepartment;
  }) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">دليل الموظفين</h1>
          <p className="text-muted-foreground">إدارة بيانات الموظفين والهيكل التنظيمي</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()} data-testid="button-add-employee">
              <Plus className="h-4 w-4 ml-2" />
              إضافة موظف
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingEmployee ? "تعديل بيانات الموظف" : "إضافة موظف جديد"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="employeeNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رقم الموظف</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل رقم الموظف" data-testid="input-employee-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="fullName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الاسم الكامل</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل الاسم الكامل" data-testid="input-employee-name" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>البريد الإلكتروني</FormLabel>
                      <FormControl>
                        <Input {...field} type="email" placeholder="example@domain.com" data-testid="input-employee-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>رقم الهاتف</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل رقم الهاتف" data-testid="input-employee-phone" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>القسم</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-employee-department">
                            <SelectValue placeholder="اختر القسم" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {departments.map(dept => (
                            <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="position"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المنصب</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل المنصب الوظيفي" data-testid="input-employee-position" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="gradeRank"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الرتبة/المرتبة</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="مثال: السابعة/الثانية" data-testid="input-employee-grade-rank" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الدور</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-employee-role">
                            <SelectValue placeholder="اختر الدور" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="employee">موظف</SelectItem>
                          <SelectItem value="manager">مدير</SelectItem>
                          <SelectItem value="admin">مدير النظام</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="button-cancel-employee"
                  >
                    إلغاء
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-employee"
                  >
                    {createMutation.isPending || updateMutation.isPending ? "جاري الحفظ..." : "حفظ"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters and Export/Import */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="بحث بالاسم أو البريد الإلكتروني..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pr-9"
                  data-testid="input-search-employees"
                />
              </div>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-full sm:w-56" data-testid="select-filter-department">
                  <Building className="h-4 w-4 ml-2" />
                  <SelectValue placeholder="تصفية حسب القسم" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">جميع الأقسام</SelectItem>
                  {departments.map(dept => (
                    <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end">
              <ExportImportMenu
                data={filteredEmployees.map(emp => ({
                  employeeNumber: emp.employeeNumber,
                  fullName: emp.fullName,
                  email: emp.email,
                  phone: emp.phone || "",
                  department: emp.department,
                  position: emp.position,
                  gradeRank: emp.gradeRank || "",
                  role: roleLabels[emp.role as keyof typeof roleLabels],
                  isActive: emp.isActive ? "نشط" : "غير نشط",
                }))}
                columns={[
                  { key: "employeeNumber", label: "رقم الموظف" },
                  { key: "fullName", label: "الاسم الكامل" },
                  { key: "email", label: "البريد الإلكتروني" },
                  { key: "phone", label: "رقم الهاتف" },
                  { key: "department", label: "القسم" },
                  { key: "position", label: "المنصب" },
                  { key: "gradeRank", label: "الرتبة/المرتبة" },
                  { key: "role", label: "الدور" },
                  { key: "isActive", label: "الحالة" },
                ]}
                filename="employees"
                title="الموظفين"
                filterLabel={departmentFilter !== "all" ? `القسم: ${departmentFilter}` : undefined}
                onImport={async (data) => {
                  // Map Arabic column names to English field names
                  const columnMap: Record<string, string> = {
                    "رقم الموظف": "employeeNumber",
                    "رقم المواقف": "employeeNumber",
                    "الاسم الكامل": "fullName",
                    "البريد الإلكتروني": "email",
                    "البريد الإلكتروني ": "email",
                    "الهاتف": "phone",
                    "رقم الهاتف": "phone",
                    "القسم": "department",
                    "القسم ": "department",
                    "المنصب": "position",
                    "الرتبة/المرتبة": "gradeRank",
                    "الرتبة": "gradeRank",
                    "المرتبة": "gradeRank",
                    "الدور": "role",
                    "الحالة": "isActive",
                  };
                  
                  const roleMap: Record<string, string> = {
                    "مدير النظام": "admin",
                    "مدير": "manager",
                    "موظف": "employee",
                  };
                  
                  let successCount = 0;
                  let errorCount = 0;
                  
                  for (const item of data) {
                    try {
                      // Convert Arabic keys to English
                      const mappedItem: Record<string, unknown> = {};
                      for (const [key, value] of Object.entries(item)) {
                        const trimmedKey = key.trim();
                        const englishKey = columnMap[trimmedKey] || trimmedKey;
                        mappedItem[englishKey] = value;
                      }
                      
                      // Get values with fallbacks
                      const employeeNumber = String(mappedItem.employeeNumber || "").trim();
                      const fullName = String(mappedItem.fullName || "").trim();
                      let email = String(mappedItem.email || "").trim();
                      const phone = String(mappedItem.phone || "").trim();
                      const department = String(mappedItem.department || "").trim();
                      const position = String(mappedItem.position || "").trim();
                      const gradeRank = String(mappedItem.gradeRank || "").trim();
                      
                      // Skip if no name
                      if (!fullName) {
                        errorCount++;
                        continue;
                      }
                      
                      // Generate placeholder email if not provided
                      if (!email) {
                        const randomId = Math.random().toString(36).substring(2, 8);
                        email = `employee_${randomId}@placeholder.local`;
                      }
                      
                      await apiRequest("POST", "/api/employees", {
                        employeeNumber: employeeNumber || "000",
                        fullName,
                        email,
                        phone,
                        department: department || "غير محدد",
                        position: position || "غير محدد",
                        gradeRank,
                        role: roleMap[String(mappedItem.role || "")] || "employee",
                        isActive: mappedItem.isActive !== "غير نشط",
                      });
                      successCount++;
                    } catch (error) {
                      errorCount++;
                      console.error("Failed to import employee:", item, error);
                    }
                  }
                  
                  queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
                  
                  if (successCount > 0 && errorCount === 0) {
                    toast({
                      title: "تم الاستيراد بنجاح",
                      description: `تم استيراد ${successCount} موظف`,
                    });
                  } else if (errorCount > 0) {
                    toast({
                      title: "تم الاستيراد جزئياً",
                      description: `تم استيراد ${successCount} موظف، فشل ${errorCount}`,
                      variant: errorCount === data.length ? "destructive" : "default",
                    });
                  }
                }}
              />
              <Button 
                variant="outline" 
                size="sm" 
                onClick={downloadImportTemplate}
                data-testid="button-download-template"
              >
                <FileDown className="h-4 w-4 ml-2" />
                تحميل نموذج Excel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Employees Grid */}
      {isLoading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredEmployees.length === 0 ? (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">لا يوجد موظفين</p>
              <p className="text-sm">ابدأ بإضافة موظف جديد</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredEmployees.map(employee => (
            <Card key={employee.id} className="hover-elevate" data-testid={`employee-card-${employee.id}`}>
              <CardContent className="p-6">
                <div className="flex items-start gap-4">
                  <Avatar className="h-14 w-14">
                    <AvatarFallback className="bg-primary/10 text-primary text-lg">
                      {getInitials(employee.fullName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold truncate">{employee.fullName}</h3>
                      {!employee.isActive && (
                        <Badge variant="secondary" className="text-xs">غير نشط</Badge>
                      )}
                    </div>
                    <Badge className={`${roleColors[employee.role as keyof typeof roleColors]} mb-2`}>
                      {roleLabels[employee.role as keyof typeof roleLabels]}
                    </Badge>
                    <div className="space-y-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Briefcase className="h-3.5 w-3.5" />
                        <span className="truncate">{employee.position}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building className="h-3.5 w-3.5" />
                        <span className="truncate">{employee.department}</span>
                      </div>
                      {employee.gradeRank && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs">الرتبة/المرتبة: {employee.gradeRank}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5" />
                        <span className="truncate">{employee.email}</span>
                      </div>
                      {employee.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="h-3.5 w-3.5" />
                          <span>{employee.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2 mt-4 pt-4 border-t flex-wrap">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenCredentialsDialog(employee)}
                    data-testid={`button-credentials-employee-${employee.id}`}
                  >
                    <Key className="h-4 w-4 ml-1" />
                    بيانات الدخول
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenDialog(employee)}
                    data-testid={`button-edit-employee-${employee.id}`}
                  >
                    <Edit className="h-4 w-4 ml-1" />
                    تعديل
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-destructive"
                        data-testid={`button-delete-employee-${employee.id}`}
                      >
                        <Trash2 className="h-4 w-4 ml-1" />
                        حذف
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
                        <AlertDialogDescription>
                          سيتم حذف بيانات الموظف "{employee.fullName}" نهائياً ولا يمكن التراجع عن هذا الإجراء.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => deleteMutation.mutate(employee.id)}
                          className="bg-destructive text-destructive-foreground"
                        >
                          حذف
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Credentials Dialog */}
      <Dialog open={credentialsDialogOpen} onOpenChange={setCredentialsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>تعيين بيانات الدخول - {credentialsEmployee?.fullName}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">اسم المستخدم</label>
              <Input
                placeholder="أدخل اسم المستخدم"
                value={credentialsForm.username}
                onChange={(e) => setCredentialsForm({...credentialsForm, username: e.target.value})}
                data-testid="input-credentials-username"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">كلمة المرور الجديدة</label>
              <Input
                type="password"
                placeholder="أدخل كلمة المرور"
                value={credentialsForm.password}
                onChange={(e) => setCredentialsForm({...credentialsForm, password: e.target.value})}
                data-testid="input-credentials-password"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">تأكيد كلمة المرور</label>
              <Input
                type="password"
                placeholder="أعد إدخال كلمة المرور"
                value={credentialsForm.confirmPassword}
                onChange={(e) => setCredentialsForm({...credentialsForm, confirmPassword: e.target.value})}
                data-testid="input-credentials-confirm-password"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCredentialsDialogOpen(false)}>
                إلغاء
              </Button>
              <Button 
                onClick={handleSaveCredentials}
                disabled={credentialsMutation.isPending}
                data-testid="button-save-credentials"
              >
                {credentialsMutation.isPending ? "جاري الحفظ..." : "حفظ"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
