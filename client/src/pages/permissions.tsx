import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, ListTodo, Calendar, FileText, Settings, CheckCheck, XCircle } from "lucide-react";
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

export default function PermissionsPage() {
  const { toast } = useToast();
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null);

  const { data: employees, isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: permissions, isLoading: permissionsLoading } = useQuery<Permission[]>({
    queryKey: ["/api/permissions"],
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { employeeId: string; permission: string; value: boolean }) => {
      return apiRequest("PUT", `/api/permissions/${data.employeeId}`, {
        [data.permission]: data.value,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permissions"] });
      toast({ title: "تم تحديث الصلاحيات بنجاح" });
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في تحديث الصلاحيات", variant: "destructive" });
    },
  });

  const updateAllMutation = useMutation({
    mutationFn: async (data: { employeeId: string; permissions: Record<string, boolean> }) => {
      return apiRequest("PUT", `/api/permissions/${data.employeeId}`, data.permissions);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/permissions"] });
      toast({ title: "تم تحديث جميع الصلاحيات بنجاح" });
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في تحديث الصلاحيات", variant: "destructive" });
    },
  });

  const handleGrantAll = () => {
    if (!selectedEmployeeId) return;
    const allPermissions: Record<string, boolean> = {};
    permissionItems.forEach(item => {
      allPermissions[item.key] = true;
    });
    updateAllMutation.mutate({ employeeId: selectedEmployeeId, permissions: allPermissions });
  };

  const handleRevokeAll = () => {
    if (!selectedEmployeeId) return;
    const allPermissions: Record<string, boolean> = {};
    permissionItems.forEach(item => {
      allPermissions[item.key] = false;
    });
    updateAllMutation.mutate({ employeeId: selectedEmployeeId, permissions: allPermissions });
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").slice(0, 2);
  };

  const selectedEmployee = employees?.find(e => e.id === selectedEmployeeId);
  const selectedPermissions = permissions?.find(p => p.employeeId === selectedEmployeeId);

  const handlePermissionChange = (permission: string, value: boolean) => {
    if (!selectedEmployeeId) return;
    updateMutation.mutate({ employeeId: selectedEmployeeId, permission, value });
  };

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
                    onClick={() => setSelectedEmployeeId(employee.id)}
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
                </div>
                {permissionItems.map(item => {
                  const isEnabled = selectedPermissions?.[item.key as keyof Permission] as boolean ?? false;
                  return (
                    <div 
                      key={item.key} 
                      className="flex items-center justify-between gap-4 p-4 rounded-lg border"
                      data-testid={`permission-item-${item.key}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                          <item.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{item.label}</p>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                      </div>
                      <Switch
                        checked={isEnabled}
                        onCheckedChange={(value) => handlePermissionChange(item.key, value)}
                        disabled={updateMutation.isPending}
                        data-testid={`switch-permission-${item.key}`}
                      />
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
