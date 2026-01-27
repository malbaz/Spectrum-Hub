import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Settings, Moon, Sun, Bell, Globe, Palette } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">الإعدادات</h1>
        <p className="text-muted-foreground">تخصيص واجهة النظام حسب تفضيلاتك</p>
      </div>

      {/* Appearance Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            المظهر
          </CardTitle>
          <CardDescription>تخصيص مظهر واجهة المستخدم</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <Label className="text-base">سمة الألوان</Label>
            <div className="grid grid-cols-3 gap-4">
              <button
                onClick={() => setTheme("light")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  theme === "light" ? "border-primary bg-primary/5" : "border-border hover-elevate"
                }`}
                data-testid="button-theme-light"
              >
                <div className="h-12 w-12 rounded-full bg-white border flex items-center justify-center">
                  <Sun className="h-6 w-6 text-yellow-500" />
                </div>
                <span className="font-medium">فاتح</span>
              </button>
              
              <button
                onClick={() => setTheme("dark")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  theme === "dark" ? "border-primary bg-primary/5" : "border-border hover-elevate"
                }`}
                data-testid="button-theme-dark"
              >
                <div className="h-12 w-12 rounded-full bg-gray-900 border flex items-center justify-center">
                  <Moon className="h-6 w-6 text-blue-400" />
                </div>
                <span className="font-medium">داكن</span>
              </button>
              
              <button
                onClick={() => setTheme("system")}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border-2 transition-all ${
                  theme === "system" ? "border-primary bg-primary/5" : "border-border hover-elevate"
                }`}
                data-testid="button-theme-system"
              >
                <div className="h-12 w-12 rounded-full bg-gradient-to-br from-white to-gray-900 border flex items-center justify-center">
                  <Settings className="h-6 w-6 text-gray-500" />
                </div>
                <span className="font-medium">تلقائي</span>
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Language Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            اللغة والمنطقة
          </CardTitle>
          <CardDescription>إعدادات اللغة والتنسيق</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">اللغة</p>
              <p className="text-sm text-muted-foreground">لغة واجهة المستخدم</p>
            </div>
            <div className="px-4 py-2 rounded-md bg-primary/10 text-primary font-medium">
              العربية
            </div>
          </div>
          
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
            <div>
              <p className="font-medium">اتجاه النص</p>
              <p className="text-sm text-muted-foreground">اتجاه عرض المحتوى</p>
            </div>
            <div className="px-4 py-2 rounded-md bg-primary/10 text-primary font-medium">
              من اليمين لليسار (RTL)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            الإشعارات
          </CardTitle>
          <CardDescription>تخصيص إعدادات الإشعارات</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">إشعارات المهام</p>
              <p className="text-sm text-muted-foreground">تلقي إشعارات عند إسناد مهمة جديدة</p>
            </div>
            <Switch defaultChecked data-testid="switch-task-notifications" />
          </div>
          
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">تذكيرات المواعيد</p>
              <p className="text-sm text-muted-foreground">تذكير قبل موعد الاجتماعات والأحداث</p>
            </div>
            <Switch defaultChecked data-testid="switch-event-reminders" />
          </div>
          
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div>
              <p className="font-medium">تحديثات النظام</p>
              <p className="text-sm text-muted-foreground">إشعارات عن التحديثات والتغييرات</p>
            </div>
            <Switch data-testid="switch-system-updates" />
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <CardTitle>حول النظام</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">اسم النظام</p>
              <p className="font-medium">نظام مكتب ادارة الطيف الترددي</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/50">
              <p className="text-sm text-muted-foreground">الإصدار</p>
              <p className="font-medium">1.0.0</p>
            </div>
          </div>
          <p className="text-sm text-muted-foreground text-center pt-4">
            © {new Date().getFullYear()} مكتب إدارة الطيف الترددي - جميع الحقوق محفوظة
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
