import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Radio, Lock, User, Shield, Users, BarChart3, Calendar, CheckCircle2, Eye, EyeOff } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Employee } from "@shared/schema";

function LoginForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      toast({
        title: "خطأ",
        description: "الرجاء إدخال اسم المستخدم وكلمة المرور",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/auth/login", { username, password });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "تم تسجيل الدخول بنجاح",
        description: "مرحباً بك في نظام إدارة المهام",
      });
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "فشل تسجيل الدخول",
        description: error.message || "اسم المستخدم أو كلمة المرور غير صحيحة",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Radio className="h-8 w-8 text-primary" />
        </div>
        <div>
          <CardTitle className="text-2xl">تسجيل الدخول</CardTitle>
          <CardDescription className="mt-2">أدخل بيانات الدخول الخاصة بك</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">اسم المستخدم</Label>
            <div className="relative">
              <User className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="username"
                type="text"
                placeholder="أدخل اسم المستخدم"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="pr-10"
                data-testid="input-username"
                autoComplete="username"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">كلمة المرور</Label>
            <div className="relative">
              <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="password"
                type="password"
                placeholder="أدخل كلمة المرور"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="pr-10"
                data-testid="input-password"
                autoComplete="current-password"
              />
            </div>
          </div>
          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading}
            data-testid="button-login"
          >
            {isLoading ? "جاري تسجيل الدخول..." : "تسجيل الدخول"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function SetupForm() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    employeeNumber: "001",
    department: "إدارة الطيف",
    position: "مدير النظام",
    username: "",
    password: "",
    confirmPassword: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.fullName || !formData.email || !formData.username || !formData.password) {
      toast({
        title: "خطأ",
        description: "الرجاء ملء جميع الحقول المطلوبة",
        variant: "destructive",
      });
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "خطأ",
        description: "كلمتا المرور غير متطابقتين",
        variant: "destructive",
      });
      return;
    }

    if (formData.password.length < 4) {
      toast({
        title: "خطأ",
        description: "كلمة المرور يجب أن تكون 4 أحرف على الأقل",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      await apiRequest("POST", "/api/employees", {
        fullName: formData.fullName,
        email: formData.email,
        employeeNumber: formData.employeeNumber,
        department: formData.department,
        position: formData.position,
        role: "admin",
        username: formData.username,
        password: formData.password,
      });

      await apiRequest("POST", "/api/auth/login", {
        username: formData.username,
        password: formData.password,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "تم إنشاء الحساب بنجاح",
        description: "مرحباً بك في نظام إدارة المهام",
      });
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "فشل إنشاء الحساب",
        description: error.message || "حدث خطأ أثناء إنشاء الحساب",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="text-center space-y-4">
        <div className="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
          <Shield className="h-8 w-8 text-primary" />
        </div>
        <div>
          <CardTitle className="text-2xl">إعداد النظام</CardTitle>
          <CardDescription className="mt-2">
            مرحباً بك! قم بإنشاء حساب المدير الأول للبدء
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="fullName">الاسم الكامل *</Label>
              <Input
                id="fullName"
                placeholder="أدخل الاسم الكامل"
                value={formData.fullName}
                onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                data-testid="input-fullname"
              />
            </div>
            <div className="space-y-2 col-span-2">
              <Label htmlFor="email">البريد الإلكتروني *</Label>
              <Input
                id="email"
                type="email"
                placeholder="example@domain.com"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                data-testid="input-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="department">القسم</Label>
              <Input
                id="department"
                placeholder="القسم"
                value={formData.department}
                onChange={(e) => setFormData({...formData, department: e.target.value})}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="position">المنصب</Label>
              <Input
                id="position"
                placeholder="المنصب"
                value={formData.position}
                onChange={(e) => setFormData({...formData, position: e.target.value})}
              />
            </div>
          </div>

          <div className="border-t pt-4 mt-4">
            <h3 className="font-medium mb-3">بيانات تسجيل الدخول</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">اسم المستخدم *</Label>
                <Input
                  id="username"
                  placeholder="أدخل اسم المستخدم"
                  value={formData.username}
                  onChange={(e) => setFormData({...formData, username: e.target.value})}
                  data-testid="input-setup-username"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password">كلمة المرور *</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPasswords ? "text" : "password"}
                      placeholder="كلمة المرور"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      data-testid="input-setup-password"
                      className="pl-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">تأكيد كلمة المرور *</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showPasswords ? "text" : "password"}
                      placeholder="تأكيد كلمة المرور"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                      data-testid="input-setup-confirm-password"
                      className="pl-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords(!showPasswords)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading}
            data-testid="button-setup-submit"
          >
            {isLoading ? "جاري إنشاء الحساب..." : "إنشاء الحساب والبدء"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const features = [
  {
    icon: BarChart3,
    title: "لوحة تحكم متقدمة",
    description: "إحصائيات شاملة لمتابعة أداء الفريق",
  },
  {
    icon: Users,
    title: "دليل الموظفين",
    description: "إدارة كاملة لبيانات الموظفين",
  },
  {
    icon: Calendar,
    title: "أجندة متكاملة",
    description: "تنظيم الاجتماعات والمواعيد",
  },
  {
    icon: CheckCircle2,
    title: "إدارة المهام",
    description: "توزيع المهام ومتابعة التقدم",
  },
];

export default function LandingPage() {
  const [showLogin, setShowLogin] = useState(false);
  const { data: employees, isLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees/check"],
    queryFn: async () => {
      const response = await fetch("/api/employees", { credentials: "include" });
      if (response.status === 401) {
        return [];
      }
      if (!response.ok) return [];
      return response.json();
    },
    retry: false,
  });

  const needsSetup = !isLoading && (!employees || employees.length === 0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <nav className="fixed top-0 right-0 left-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary">
              <Radio className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-foreground">إدارة الطيف الترددي</span>
          </div>
          <ThemeToggle />
        </div>
      </nav>

      <div className="pt-20 pb-12 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center min-h-[calc(100vh-8rem)]">
            <div className="flex justify-center lg:justify-start">
              {isLoading ? (
                <Card className="w-full max-w-md animate-pulse">
                  <CardContent className="p-12">
                    <div className="space-y-4">
                      <div className="h-16 w-16 mx-auto rounded-full bg-muted" />
                      <div className="h-6 w-32 mx-auto bg-muted rounded" />
                      <div className="h-4 w-48 mx-auto bg-muted rounded" />
                    </div>
                  </CardContent>
                </Card>
              ) : needsSetup && !showLogin ? (
                <div className="space-y-4">
                  <SetupForm />
                  <div className="text-center">
                    <button
                      onClick={() => setShowLogin(true)}
                      className="text-sm text-primary hover:underline"
                      data-testid="button-switch-to-login"
                    >
                      لدي حساب بالفعل؟ تسجيل الدخول
                    </button>
                  </div>
                </div>
              ) : showLogin && needsSetup ? (
                <div className="space-y-4">
                  <LoginForm />
                  <div className="text-center">
                    <button
                      onClick={() => setShowLogin(false)}
                      className="text-sm text-primary hover:underline"
                      data-testid="button-switch-to-setup"
                    >
                      مستخدم جديد؟ إعداد النظام
                    </button>
                  </div>
                </div>
              ) : (
                <LoginForm />
              )}
            </div>

            <div className="hidden lg:block space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl font-bold leading-tight">
                  نظام إدارة{" "}
                  <span className="text-primary">المهام والموظفين</span>
                </h1>
                <p className="text-lg text-muted-foreground leading-relaxed">
                  منصة متكاملة لإدارة المهام والمشاريع وتنظيم أعمال مكتب إدارة الطيف الترددي بكفاءة عالية
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                {features.map((feature, index) => (
                  <div key={index} className="flex items-start gap-3 p-4 rounded-lg bg-muted/50">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <feature.icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">{feature.title}</h3>
                      <p className="text-sm text-muted-foreground">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <footer className="border-t py-6 px-4">
        <div className="container mx-auto max-w-6xl flex items-center justify-center gap-4">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} مكتب إدارة الطيف الترددي - جميع الحقوق محفوظة
          </p>
        </div>
      </footer>
    </div>
  );
}
