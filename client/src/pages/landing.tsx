import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Radio, Shield, Users, BarChart3, Calendar, CheckCircle2 } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";

const features = [
  {
    icon: BarChart3,
    title: "لوحة تحكم متقدمة",
    description: "إحصائيات شاملة ورسوم بيانية تفاعلية لمتابعة أداء الفريق والمهام",
  },
  {
    icon: Users,
    title: "دليل الموظفين",
    description: "إدارة كاملة لبيانات الموظفين والهيكل التنظيمي للمكتب",
  },
  {
    icon: Calendar,
    title: "أجندة متكاملة",
    description: "تنظيم الاجتماعات والمواعيد مع إمكانية الربط بالتقويمات الخارجية",
  },
  {
    icon: Shield,
    title: "نظام صلاحيات",
    description: "تحكم دقيق في صلاحيات المستخدمين حسب مهامهم ومسؤولياتهم",
  },
  {
    icon: CheckCircle2,
    title: "إدارة المهام",
    description: "توزيع المهام ومتابعة التقدم مع إشعارات للمواعيد النهائية",
  },
  {
    icon: Radio,
    title: "تصميم متجاوب",
    description: "واجهة مستخدم عصرية تعمل على جميع الأجهزة بسلاسة",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 right-0 left-0 z-50 backdrop-blur-md bg-background/80 border-b">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary">
              <Radio className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-foreground">إدارة الطيف الترددي</span>
              <span className="text-xs text-muted-foreground hidden sm:block">نظام إدارة المهام</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild data-testid="button-login">
              <a href="/api/login">تسجيل الدخول</a>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="container mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="space-y-4">
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight">
                  نظام إدارة{" "}
                  <span className="text-primary">المهام والموظفين</span>
                </h1>
                <p className="text-lg md:text-xl text-muted-foreground leading-relaxed">
                  منصة متكاملة لإدارة المهام والمشاريع وتنظيم أعمال مكتب إدارة الطيف الترددي
                  بكفاءة عالية وأمان تام
                </p>
              </div>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Button size="lg" asChild data-testid="button-get-started">
                  <a href="/api/login">ابدأ الآن</a>
                </Button>
                <Button size="lg" variant="outline" data-testid="button-learn-more">
                  اعرف المزيد
                </Button>
              </div>

              <div className="flex flex-wrap gap-6 pt-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>واجهة عربية كاملة</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>تصميم متجاوب</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-accent" />
                  <span>حماية وأمان</span>
                </div>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 to-accent/20 rounded-2xl blur-3xl" />
              <Card className="relative overflow-hidden border-2">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <BarChart3 className="h-6 w-6 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold">لوحة التحكم</h3>
                          <p className="text-sm text-muted-foreground">نظرة عامة على النظام</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-muted/50 rounded-lg p-4">
                        <div className="text-2xl font-bold text-primary">24</div>
                        <div className="text-sm text-muted-foreground">مهمة نشطة</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4">
                        <div className="text-2xl font-bold text-accent">18</div>
                        <div className="text-sm text-muted-foreground">موظف</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4">
                        <div className="text-2xl font-bold text-chart-3">92%</div>
                        <div className="text-sm text-muted-foreground">نسبة الإنجاز</div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4">
                        <div className="text-2xl font-bold text-chart-4">5</div>
                        <div className="text-sm text-muted-foreground">اجتماعات اليوم</div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">مميزات النظام</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              نظام شامل يوفر جميع الأدوات اللازمة لإدارة المهام والموظفين بكفاءة
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="hover-elevate group transition-all duration-300">
                <CardContent className="p-6">
                  <div className="mb-4 h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="container mx-auto max-w-4xl text-center">
          <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-2xl p-8 md:p-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              ابدأ في تنظيم أعمالك اليوم
            </h2>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl mx-auto">
              سجل الدخول للوصول إلى لوحة التحكم وابدأ في إدارة المهام والموظفين
            </p>
            <Button size="lg" asChild data-testid="button-cta-login">
              <a href="/api/login">تسجيل الدخول الآن</a>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4">
        <div className="container mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Radio className="h-5 w-5 text-primary" />
            <span className="font-semibold">مكتب إدارة الطيف الترددي</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} جميع الحقوق محفوظة
          </p>
        </div>
      </footer>
    </div>
  );
}
