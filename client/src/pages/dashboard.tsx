import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ListTodo,
  Users,
  Calendar,
  CheckCircle2,
  Clock,
  AlertCircle,
  TrendingUp,
  ArrowLeft,
} from "lucide-react";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Task, Employee, AgendaEvent } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

const statusColors = {
  pending: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  in_progress: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  completed: "bg-green-500/10 text-green-700 dark:text-green-400",
  cancelled: "bg-red-500/10 text-red-700 dark:text-red-400",
};

const statusLabels = {
  pending: "قيد الانتظار",
  in_progress: "قيد التنفيذ",
  completed: "مكتملة",
  cancelled: "ملغاة",
};

const priorityColors = {
  low: "bg-gray-500/10 text-gray-700 dark:text-gray-400",
  medium: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  high: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  urgent: "bg-red-500/10 text-red-700 dark:text-red-400",
};

const priorityLabels = {
  low: "منخفضة",
  medium: "متوسطة",
  high: "عالية",
  urgent: "عاجلة",
};

export default function DashboardPage() {
  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ["/api/tasks"],
  });

  const { data: employees, isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: events, isLoading: eventsLoading } = useQuery<AgendaEvent[]>({
    queryKey: ["/api/agenda"],
  });

  const stats = {
    totalTasks: tasks?.length || 0,
    completedTasks: tasks?.filter(t => t.status === "completed").length || 0,
    pendingTasks: tasks?.filter(t => t.status === "pending").length || 0,
    inProgressTasks: tasks?.filter(t => t.status === "in_progress").length || 0,
    totalEmployees: employees?.length || 0,
    activeEmployees: employees?.filter(e => e.isActive).length || 0,
    todayEvents: events?.filter(e => {
      const eventDate = new Date(e.startTime);
      const today = new Date();
      return eventDate.toDateString() === today.toDateString();
    }).length || 0,
  };

  const completionRate = stats.totalTasks > 0 
    ? Math.round((stats.completedTasks / stats.totalTasks) * 100) 
    : 0;

  const recentTasks = tasks?.slice(0, 5) || [];
  const upcomingEvents = events?.slice(0, 4) || [];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/tasks">
          <Card className="cursor-pointer hover-elevate transition-all" data-testid="card-total-tasks">
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">إجمالي المهام</p>
                  {tasksLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-3xl font-bold" data-testid="text-total-tasks">{stats.totalTasks}</p>
                  )}
                </div>
                <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <ListTodo className="h-6 w-6 text-primary" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/tasks?status=completed">
          <Card className="cursor-pointer hover-elevate transition-all" data-testid="card-completed-tasks">
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">المهام المكتملة</p>
                  {tasksLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-3xl font-bold text-green-600" data-testid="text-completed-tasks">{stats.completedTasks}</p>
                  )}
                </div>
                <div className="h-12 w-12 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/employees">
          <Card className="cursor-pointer hover-elevate transition-all" data-testid="card-employees">
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">الموظفين</p>
                  {employeesLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-3xl font-bold" data-testid="text-total-employees">{stats.totalEmployees}</p>
                  )}
                </div>
                <div className="h-12 w-12 rounded-lg bg-accent/10 flex items-center justify-center">
                  <Users className="h-6 w-6 text-accent" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/agenda">
          <Card className="cursor-pointer hover-elevate transition-all" data-testid="card-today-events">
            <CardContent className="p-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">أحداث اليوم</p>
                  {eventsLoading ? (
                    <Skeleton className="h-8 w-16 mt-1" />
                  ) : (
                    <p className="text-3xl font-bold" data-testid="text-today-events">{stats.todayEvents}</p>
                  )}
                </div>
                <div className="h-12 w-12 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <Calendar className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Progress and Quick Stats */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle>نسبة إنجاز المهام</CardTitle>
            <Badge variant="secondary" className="text-sm">
              <TrendingUp className="h-3 w-3 ml-1" />
              {completionRate}%
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <Progress value={completionRate} className="h-3" />
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1">
                  <Clock className="h-4 w-4 text-yellow-600" />
                  <span className="text-2xl font-bold">{stats.pendingTasks}</span>
                </div>
                <p className="text-xs text-muted-foreground">قيد الانتظار</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <span className="text-2xl font-bold">{stats.inProgressTasks}</span>
                </div>
                <p className="text-xs text-muted-foreground">قيد التنفيذ</p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-2xl font-bold">{stats.completedTasks}</span>
                </div>
                <p className="text-xs text-muted-foreground">مكتملة</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle>الأحداث القادمة</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/agenda">
                <span>عرض الكل</span>
                <ArrowLeft className="h-4 w-4 mr-1" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {eventsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : upcomingEvents.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>لا توجد أحداث قادمة</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingEvents.map(event => (
                  <div key={event.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Calendar className="h-5 w-5 text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium truncate">{event.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(event.startTime), "d MMMM - h:mm a", { locale: ar })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Tasks */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
          <CardTitle>آخر المهام</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/tasks">
              <span>عرض الكل</span>
              <ArrowLeft className="h-4 w-4 mr-1" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {tasksLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <ListTodo className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">لا توجد مهام بعد</p>
              <p className="text-sm">ابدأ بإضافة مهمة جديدة</p>
              <Button className="mt-4" asChild>
                <Link href="/tasks">إضافة مهمة</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentTasks.map(task => (
                <div 
                  key={task.id} 
                  className="flex items-center gap-4 p-3 rounded-lg border hover-elevate transition-colors"
                  data-testid={`task-item-${task.id}`}
                >
                  <div className="flex-1 min-w-0 space-y-1">
                    <p className="font-medium truncate">{task.title}</p>
                    {task.description && (
                      <p className="text-sm text-muted-foreground truncate">{task.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge className={priorityColors[task.priority as keyof typeof priorityColors]}>
                      {priorityLabels[task.priority as keyof typeof priorityLabels]}
                    </Badge>
                    <Badge className={statusColors[task.status as keyof typeof statusColors]}>
                      {statusLabels[task.status as keyof typeof statusLabels]}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
