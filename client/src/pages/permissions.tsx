import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, ListTodo, Calendar, FileText, Settings, CheckCheck, XCircle, Save, Plus, Pencil, Trash2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Employee, Permission } from "@shared/schema";

// Permission categories with their sub-permissions
const permissionCategories = [
  {
    id: "tasks",
    label: "المهام",
    icon: ListTodo,
    permissions: [
      { key: "canCreateTasks", label: "إضافة", icon: Plus },
      { key: "canEditTasks", label: "تعديل", icon: Pencil },
      { key: "canDeleteTasks", label: "حذف", icon: Trash2 },
    ],
  },
  {
    id: "employees",
    label: "الموظفين",
    icon: Users,
    permissions: [
      { key: "canCreateEmployees", label: "إضافة", icon: Plus },
      { key: "canEditEmployees", label: "تعديل", icon: Pencil },
      { key: "canDeleteEmployees", label: "حذف", icon: Trash2 },
    ],
  },
  {
    id: "agenda",
    label: "الأجندة",
    icon: Calendar,
    permissions: [
      { key: "canCreateAgenda", label: "إضافة", icon: Plus },
      { key: "canEditAgenda", label: "تعديل", icon: Pencil },
      { key: "canDeleteAgenda", label: "حذف", icon: Trash2 },
    ],
  },
];

// Other standalone permissions
const otherPermissions = [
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

// Get all permission keys for grant/revoke all
const getAllPermissionKeys = (): string[] => {
  const keys: string[] = [];
  permissionCategories.forEach(cat => {
    cat.permissions.forEach(p => keys.push(p.key));
  });
  otherPermissions.forEach(p => keys.push(p.key));
  return keys;
};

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
    getAllPermissionKeys().forEach(key => {
      allPermissions[key] = true;
    });
    setPendingChanges(allPermissions);
  };

  const handleRevokeAll = () => {
    const allPermissions: Record<string, boolean> = {};
    getAllPermissionKeys().forEach(key => {
      allPermissions[key] = false;
    });
    setPendingChanges(allPermissions);
  };

  const handleApplyChanges = () => {
    if (!selectedEmployeeId || Object.keys(pendingChanges).length === 0) return;
    updateAllMutation.mutate({ employeeId: selectedEmployeeId, permissions: pendingChanges });
  };

  const getInitials = (name: string) => {
    return name.split(" ").map(n => n[0]).join("").slice(0, 2);
  };

  const selectedEmployee = employees?.find(e => e.id === selectedEmployeeId);
  const selectedPermissions = permissions?.find(p => p.employeeId === selectedEmployeeId);

  const handleEmployeeSelect = (employeeId: string) => {
    setSelectedEmployeeId(employeeId);
    setPendingChanges({});
  };

  const handlePermissionToggle = (permission: string, currentValue: boolean) => {
    setPendingChanges(prev => {
      const newChanges = { ...prev };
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

  const handleCategoryToggleAll = (category: typeof permissionCategories[0], enable: boolean) => {
    setPendingChanges(prev => {
      const newChanges = { ...prev };
      category.permissions.forEach(p => {
        const originalValue = selectedPermissions?.[p.key as keyof Permission] as boolean ?? false;
        if (enable !== originalValue) {
          newChanges[p.key] = enable;
        } else {
          delete newChanges[p.key];
        }
      });
      return newChanges;
    });
  };

  const getEffectiveValue = (permissionKey: string): boolean => {
    if (permissionKey in pendingChanges) {
      return pendingChanges[permissionKey];
    }
    return selectedPermissions?.[permissionKey as keyof Permission] as boolean ?? false;
  };

  const getCategoryStatus = (category: typeof permissionCategories[0]) => {
    const enabled = category.permissions.filter(p => getEffectiveValue(p.key)).length;
    return { enabled, total: category.permissions.length };
  };

  const hasPendingChanges = Object.keys(pendingChanges).length > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">إدارة الصلاحيات</h1>
        <p className="text-muted-foreground">تحديد صلاحيات المستخدمين حسب مهامهم (إضافة، تعديل، حذف)</p>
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
              <div className="space-y-2 max-h-[500px] overflow-y-auto">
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
                    <Badge variant="secondary" className="text-xs shrink-0">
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
              <div className="space-y-6">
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

                {/* Permission Categories */}
                <div className="space-y-4">
                  {permissionCategories.map(category => {
                    const status = getCategoryStatus(category);
                    return (
                      <div key={category.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                              <category.icon className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{category.label}</p>
                              <p className="text-xs text-muted-foreground">
                                {status.enabled} من {status.total} صلاحيات مفعلة
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCategoryToggleAll(category, true)}
                              disabled={updateAllMutation.isPending}
                              data-testid={`button-enable-all-${category.id}`}
                            >
                              <CheckCheck className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCategoryToggleAll(category, false)}
                              disabled={updateAllMutation.isPending}
                              data-testid={`button-disable-all-${category.id}`}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          {category.permissions.map(permission => {
                            const isEnabled = getEffectiveValue(permission.key);
                            const hasChange = permission.key in pendingChanges;
                            return (
                              <div
                                key={permission.key}
                                onClick={() => !updateAllMutation.isPending && handlePermissionToggle(permission.key, isEnabled)}
                                className={`flex items-center gap-2 p-3 rounded-lg border transition-colors cursor-pointer ${
                                  isEnabled
                                    ? hasChange
                                      ? "bg-green-500/20 border-green-500"
                                      : "bg-primary/10 border-primary/30"
                                    : hasChange
                                      ? "bg-red-500/10 border-red-500/30"
                                      : "hover-elevate"
                                } ${updateAllMutation.isPending ? "opacity-50 pointer-events-none" : ""}`}
                                data-testid={`permission-${permission.key}`}
                              >
                                <Checkbox
                                  checked={isEnabled}
                                  onCheckedChange={() => handlePermissionToggle(permission.key, isEnabled)}
                                  disabled={updateAllMutation.isPending}
                                />
                                <permission.icon className={`h-4 w-4 ${isEnabled ? "text-primary" : "text-muted-foreground"}`} />
                                <span className={`text-sm ${isEnabled ? "font-medium" : ""}`}>{permission.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Other Permissions */}
                <div className="space-y-3">
                  <p className="text-sm font-medium text-muted-foreground">صلاحيات أخرى</p>
                  {otherPermissions.map(item => {
                    const isEnabled = getEffectiveValue(item.key);
                    const hasChange = item.key in pendingChanges;
                    return (
                      <div
                        key={item.key}
                        onClick={() => !updateAllMutation.isPending && handlePermissionToggle(item.key, isEnabled)}
                        className={`w-full flex items-center gap-4 p-4 rounded-lg border transition-colors text-right cursor-pointer ${
                          hasChange ? "border-primary bg-primary/5" : "hover-elevate"
                        } ${updateAllMutation.isPending ? "opacity-50 pointer-events-none" : ""}`}
                        data-testid={`permission-item-${item.key}`}
                      >
                        <Checkbox
                          checked={isEnabled}
                          onCheckedChange={() => handlePermissionToggle(item.key, isEnabled)}
                          disabled={updateAllMutation.isPending}
                        />
                        <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <item.icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{item.label}</p>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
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
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
