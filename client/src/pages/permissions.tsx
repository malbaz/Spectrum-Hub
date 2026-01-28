import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, ListTodo, Calendar, FileText, Settings, CheckCheck, XCircle, Save, Briefcase } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Employee, Permission } from "@shared/schema";

const permissionItems = [
  {
    key: "canManageTasks",
    label: "إدارة المهام",
    description: "إضافة وتعديل وحذف المهام",
    icon: ListTodo,
  },
  {
    key: "canManageEmployees",
    label: "إدارة الموظفين",
    description: "إضافة وتعديل بيانات الموظفين",
    icon: Users,
  },
  {
    key: "canManageAgenda",
    label: "إدارة الأجندة",
    description: "إضافة وتعديل الأحداث والمواعيد",
    icon: Calendar,
  },
  {
    key: "canViewReports",
    label: "عرض التقارير",
    description: "الوصول إلى التقارير والإحصائيات",
    icon: FileText,
  },
  {
    key: "canManagePermissions",
    label: "إدارة الصلاحيات",
    description: "تعديل صلاحيات المستخدمين الآخرين",
    icon: Settings,
  },
];

const roleLabels = {
  admin: "مدير النظام",
  manager: "مدير",
  employee: "موظف",
};

// Permission templates for quick selection
const permissionTemplates = [
  {
    id: "tasks",
    label: "إدارة المهام",
    description: "صلاحيات إدارة وتتبع المهام",
    icon: ListTodo,
    permissions: {
      canManageTasks: true,
      canManageEmployees: false,
      canManageAgenda: false,
      canViewReports: true,
      canManagePermissions: false,
    },
  },
  {
    id: "employees",
    label: "إدارة الموظفين",
    description: "صلاحيات إدارة بيانات الموظفين",
    icon: Users,
    permissions: {
      canManageTasks: false,
      canManageEmployees: true,
      canManageAgenda: false,
      canViewReports: true,
      canManagePermissions: false,
    },
  },
  {
    id: "agenda",
    label: "إدارة الأجندة",
    description: "صلاحيات إدارة المواعيد والأحداث",
    icon: Calendar,
    permissions: {
      canManageTasks: false,
      canManageEmployees: false,
      canManageAgenda: true,
      canViewReports: true,
      canManagePermissions: false,
    },
  },
  {
    id: "manager",
    label: "مدير قسم",
    description: "صلاحيات المدير (المهام + الأجندة + التقارير)",
    icon: Briefcase,
    permissions: {
      canManageTasks: true,
      canManageEmployees: false,
      canManageAgenda: true,
      canViewReports: true,
      canManagePermissions: false,
    },
  },
  {
    id: "admin",
    label: "مدير النظام",
    description: "جميع الصلاحيات الكاملة",
    icon: Shield,
    permissions: {
      canManageTasks: true,
      canManageEmployees: true,
      canManageAgenda: true,
      canViewReports: true,
      canManagePermissions: true,
    },
  },
  {
    id: "viewer",
    label: "مشاهد فقط",
    description: "عرض التقارير فقط بدون تعديل",
    icon: FileText,
    permissions: {
      canManageTasks: false,
      canManageEmployees: false,
      canManageAgenda: false,
      canViewReports: true,
      canManagePermissions: false,
    },
  },
];

export default function PermissionsPage() {
  const { toast } = useToast();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Record<string, boolean>>({});

  const { data: employees, isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: permissions, isLoading: permissionsLoading } = useQuery<Permission[]>({
    queryKey: ["/api/permissions"],
  });

  const updateAllMutation = useMutation({
    mutationFn: async (data: { employeeId: string; permissions: Record<string, boolean> }) => {
      return apiRequest("PUT", `/api/permissions/${data.employeeId}`, data.permissions);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permissions"] });
      setPendingChanges({});
      toast({ title: "تم تحديث الصلاحيات بنجاح" });
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في تحديث الصلاحيات", variant: "destructive" });
    },
  });

  const handleGrantAll = () => {
    const allPermissions: Record<string, boolean> = {};
    permissionItems.forEach(item => {
      allPermissions[item.key] = true;
    });
    setPendingChanges(allPermissions);
  };

  const handleRevokeAll = () => {
    const allPermissions: Record<string, boolean> = {};
    permissionItems.forEach(item => {
      allPermissions[item.key] = false;
    });
    setPendingChanges(allPermissions);
  };

  const handleApplyChanges = () => {
    if (!selectedEmployeeId || Object.keys(pendingChanges).length === 0) return;
    updateAllMutation.mutate({ employeeId: selectedEmployeeId, permissions: pendingChanges });
  };

  const handleApplyTemplate = (template: typeof permissionTemplates[0]) => {
    setPendingChanges(template.permissions);
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").slice(0, 2);
  };

  const selectedEmployee = employees?.find(e => e.id === selectedEmployeeId);
  const selectedPermissions = permissions?.find(p => p.employeeId === selectedEmployeeId);

  // Reset pending changes when employee changes
  const handleEmployeeSelect = (employeeId: string) => {
    setSelectedEmployeeId(employeeId);
    setPendingChanges({});
  };

  const handlePermissionToggle = (permission: string, currentValue: boolean) => {
    setPendingChanges(prev => {
      const newChanges = { ...prev };
      // If the pending value equals the original, remove it from pending
      const originalValue = selectedPermissions?.[permission as keyof Permission] as boolean ?? false;
      const newValue = !currentValue;
      
      if (newValue === originalValue && permission in newChanges) {
        delete newChanges[permission];
      } else {
        newChanges[permission] = newValue;
      }
      return newChanges;
    });
  };

  const getEffectiveValue = (permissionKey: string): boolean => {
    if (permissionKey in pendingChanges) {
      return pendingChanges[permissionKey];
    }
    return selectedPermissions?.[permissionKey as keyof Permission] as boolean ?? false;
  };

  const hasPendingChanges = Object.keys(pendingChanges).length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">إدارة الصلاحيات</h1>
        <p className="text-muted-foreground">تحديد صلاحيات المستخدمين حسب مهامهم</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Employees List */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              الموظفين
            </CardTitle>
            <CardDescription>اختر موظفاً لتعديل صلاحياته</CardDescription>
          </CardHeader>
          <CardContent>
            {employeesLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : !employees || employees.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>لا يوجد موظفين</p>
              </div>
            ) : (
              <div className="space-y-2">
                {employees.map(employee => (
                  <button
                    key={employee.id}
                    onClick={() => handleEmployeeSelect(employee.id)}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-right ${
                      selectedEmployeeId === employee.id
                        ? "border-primary bg-primary/5"
                        : "hover-elevate"
                    }`}
                    data-testid={`button-select-employee-${employee.id}`}
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {getInitials(employee.fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{employee.fullName}</p>
                      <p className="text-xs text-muted-foreground truncate">{employee.position}</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      {roleLabels[employee.role as keyof typeof roleLabels]}
                    </Badge>
                  </button>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Permissions Panel */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              الصلاحيات
            </CardTitle>
            <CardDescription>
              {selectedEmployee
                ? `صلاحيات ${selectedEmployee.fullName}`
                : "اختر موظفاً من القائمة لعرض وتعديل صلاحياته"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedEmployeeId ? (
              <div className="text-center py-12 text-muted-foreground">
                <Shield className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-lg">اختر موظفاً</p>
                <p className="text-sm">اختر موظفاً من القائمة لعرض وتعديل صلاحياته</p>
              </div>
            ) : permissionsLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Quick Action Buttons */}
                <div className="flex flex-wrap gap-2 pb-4 border-b">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleGrantAll}
                    disabled={updateAllMutation.isPending}
                    data-testid="button-grant-all"
                  >
                    <CheckCheck className="h-4 w-4 ml-2" />
                    منح جميع الصلاحيات
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRevokeAll}
                    disabled={updateAllMutation.isPending}
                    data-testid="button-revoke-all"
                  >
                    <XCircle className="h-4 w-4 ml-2" />
                    إلغاء جميع الصلاحيات
                  </Button>
                  {hasPendingChanges && (
                    <Button
                      size="sm"
                      onClick={handleApplyChanges}
                      disabled={updateAllMutation.isPending}
                      data-testid="button-apply-changes"
                    >
                      <Save className="h-4 w-4 ml-2" />
                      حفظ التغييرات ({Object.keys(pendingChanges).length})
                    </Button>
                  )}
                </div>

                {/* Permission Templates */}
                <div className="pb-4 border-b">
                  <p className="text-sm font-medium mb-3">قوالب الصلاحيات الجاهزة:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {permissionTemplates.map(template => (
                      <button
                        key={template.id}
                        onClick={() => handleApplyTemplate(template)}
                        className="flex items-center gap-2 p-3 rounded-lg border hover-elevate text-right"
                        disabled={updateAllMutation.isPending}
                        data-testid={`template-${template.id}`}
                      >
                        <div className="h-8 w-8 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                          <template.icon className="h-4 w-4 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium truncate">{template.label}</p>
                          <p className="text-xs text-muted-foreground truncate">{template.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Individual Permissions */}
                <p className="text-sm font-medium">الصلاحيات التفصيلية:</p>
                {permissionItems.map(item => {
                  const isEnabled = getEffectiveValue(item.key);
                  const hasChange = item.key in pendingChanges;
                  return (
                    <div 
                      key={item.key} 
                      className={`flex items-center justify-between gap-4 p-4 rounded-lg border cursor-pointer transition-colors ${
                        hasChange ? "border-primary bg-primary/5" : "hover-elevate"
                      }`}
                      onClick={() => handlePermissionToggle(item.key, isEnabled)}
                      data-testid={`permission-item-${item.key}`}
                    >
                      <div className="flex items-center gap-4">
                        <Checkbox
                          checked={isEnabled}
                          onCheckedChange={() => handlePermissionToggle(item.key, isEnabled)}
                          disabled={updateAllMutation.isPending}
                          data-testid={`checkbox-permission-${item.key}`}
                        />
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <item.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{item.label}</p>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                      </div>
                      {hasChange && (
                        <Badge variant="secondary" className="text-xs">
                          {isEnabled ? "سيتم التفعيل" : "سيتم الإلغاء"}
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
