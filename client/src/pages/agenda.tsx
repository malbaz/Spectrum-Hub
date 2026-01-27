import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import { Plus, Calendar, Clock, MapPin, Edit, Trash2, ChevronRight, ChevronLeft } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths } from "date-fns";
import { ar } from "date-fns/locale";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { ExportImportMenu } from "@/components/export-import-menu";
import type { AgendaEvent } from "@shared/schema";

const eventFormSchema = z.object({
  title: z.string().min(1, "عنوان الحدث مطلوب"),
  description: z.string().optional(),
  startTime: z.string().min(1, "وقت البداية مطلوب"),
  endTime: z.string().min(1, "وقت النهاية مطلوب"),
  location: z.string().optional(),
  isAllDay: z.boolean(),
});

type EventFormData = z.infer<typeof eventFormSchema>;

export default function AgendaPage() {
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AgendaEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

  const { data: events, isLoading } = useQuery<AgendaEvent[]>({
    queryKey: ["/api/agenda"],
  });

  const form = useForm<EventFormData>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      title: "",
      description: "",
      startTime: "",
      endTime: "",
      location: "",
      isAllDay: false,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: EventFormData) => {
      return apiRequest("POST", "/api/agenda", {
        ...data,
        startTime: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agenda"] });
      toast({ title: "تمت إضافة الحدث بنجاح" });
      setIsDialogOpen(false);
      form.reset();
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في إضافة الحدث", variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: EventFormData & { id: string }) => {
      return apiRequest("PUT", `/api/agenda/${data.id}`, {
        ...data,
        startTime: new Date(data.startTime).toISOString(),
        endTime: new Date(data.endTime).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agenda"] });
      toast({ title: "تم تحديث الحدث بنجاح" });
      setIsDialogOpen(false);
      setEditingEvent(null);
      form.reset();
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في تحديث الحدث", variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiRequest("DELETE", `/api/agenda/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/agenda"] });
      toast({ title: "تم حذف الحدث بنجاح" });
    },
    onError: () => {
      toast({ title: "حدث خطأ", description: "فشل في حذف الحدث", variant: "destructive" });
    },
  });

  const handleOpenDialog = (event?: AgendaEvent) => {
    if (event) {
      setEditingEvent(event);
      form.reset({
        title: event.title,
        description: event.description || "",
        startTime: format(new Date(event.startTime), "yyyy-MM-dd'T'HH:mm"),
        endTime: format(new Date(event.endTime), "yyyy-MM-dd'T'HH:mm"),
        location: event.location || "",
        isAllDay: event.isAllDay || false,
      });
    } else {
      setEditingEvent(null);
      const defaultStart = new Date(selectedDate);
      defaultStart.setHours(9, 0, 0, 0);
      const defaultEnd = new Date(selectedDate);
      defaultEnd.setHours(10, 0, 0, 0);
      form.reset({
        title: "",
        description: "",
        startTime: format(defaultStart, "yyyy-MM-dd'T'HH:mm"),
        endTime: format(defaultEnd, "yyyy-MM-dd'T'HH:mm"),
        location: "",
        isAllDay: false,
      });
    }
    setIsDialogOpen(true);
  };

  const onSubmit = (data: EventFormData) => {
    if (editingEvent) {
      updateMutation.mutate({ ...data, id: editingEvent.id });
    } else {
      createMutation.mutate(data);
    }
  };

  const eventsForSelectedDate = events?.filter(event => 
    isSameDay(new Date(event.startTime), selectedDate)
  ) || [];

  const daysWithEvents = events?.map(event => new Date(event.startTime).toDateString()) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">الأجندة</h1>
          <p className="text-muted-foreground">تنظيم المواعيد والاجتماعات والأحداث</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()} data-testid="button-add-event">
              <Plus className="h-4 w-4 ml-2" />
              إضافة حدث
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingEvent ? "تعديل الحدث" : "إضافة حدث جديد"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>عنوان الحدث</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل عنوان الحدث" data-testid="input-event-title" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>الوصف</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="أدخل وصف الحدث" data-testid="input-event-description" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isAllDay"
                  render={({ field }) => (
                    <FormItem className="flex items-center gap-3">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-event-allday"
                        />
                      </FormControl>
                      <FormLabel className="!mt-0">طوال اليوم</FormLabel>
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>وقت البداية</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field} 
                            data-testid="input-event-start" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>وقت النهاية</FormLabel>
                        <FormControl>
                          <Input 
                            type="datetime-local" 
                            {...field} 
                            data-testid="input-event-end" 
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>المكان</FormLabel>
                      <FormControl>
                        <Input {...field} placeholder="أدخل مكان الحدث" data-testid="input-event-location" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex justify-end gap-2 pt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => setIsDialogOpen(false)}
                    data-testid="button-cancel-event"
                  >
                    إلغاء
                  </Button>
                  <Button 
                    type="submit" 
                    disabled={createMutation.isPending || updateMutation.isPending}
                    data-testid="button-save-event"
                  >
                    {createMutation.isPending || updateMutation.isPending ? "جاري الحفظ..." : "حفظ"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-4 pb-2">
            <CardTitle>التقويم</CardTitle>
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                data-testid="button-prev-month"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <span className="font-medium min-w-28 text-center">
                {format(currentMonth, "MMMM yyyy", { locale: ar })}
              </span>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                data-testid="button-next-month"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <CalendarComponent
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              month={currentMonth}
              onMonthChange={setCurrentMonth}
              locale={ar}
              className="rounded-md border w-full"
              modifiers={{
                hasEvent: (date) => daysWithEvents.includes(date.toDateString()),
              }}
              modifiersStyles={{
                hasEvent: { 
                  backgroundColor: "hsl(var(--primary) / 0.1)",
                  fontWeight: "bold",
                },
              }}
            />
          </CardContent>
        </Card>

        {/* Events for selected date */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              {format(selectedDate, "d MMMM yyyy", { locale: ar })}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-20 w-full" />
                ))}
              </div>
            ) : eventsForSelectedDate.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p>لا توجد أحداث في هذا اليوم</p>
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="mt-4"
                  onClick={() => handleOpenDialog()}
                  data-testid="button-add-event-empty"
                >
                  <Plus className="h-4 w-4 ml-1" />
                  إضافة حدث
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {eventsForSelectedDate.map(event => (
                  <div 
                    key={event.id} 
                    className="p-3 rounded-lg border hover-elevate"
                    data-testid={`event-item-${event.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-medium truncate">{event.title}</h4>
                        <div className="space-y-1 mt-2 text-sm text-muted-foreground">
                          <div className="flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5" />
                            <span>
                              {event.isAllDay ? (
                                "طوال اليوم"
                              ) : (
                                `${format(new Date(event.startTime), "h:mm a", { locale: ar })} - ${format(new Date(event.endTime), "h:mm a", { locale: ar })}`
                              )}
                            </span>
                          </div>
                          {event.location && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5" />
                              <span className="truncate">{event.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleOpenDialog(event)}
                          data-testid={`button-edit-event-${event.id}`}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-destructive"
                              data-testid={`button-delete-event-${event.id}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
                              <AlertDialogDescription>
                                سيتم حذف الحدث "{event.title}" نهائياً ولا يمكن التراجع عن هذا الإجراء.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>إلغاء</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteMutation.mutate(event.id)}
                                className="bg-destructive text-destructive-foreground"
                              >
                                حذف
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* All Events List */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <CardTitle>جميع الأحداث</CardTitle>
          <ExportImportMenu
            data={(events || []).map(event => ({
              title: event.title,
              description: event.description || "",
              startTime: format(new Date(event.startTime), "yyyy-MM-dd HH:mm"),
              endTime: format(new Date(event.endTime), "yyyy-MM-dd HH:mm"),
              location: event.location || "",
              isAllDay: event.isAllDay ? "نعم" : "لا",
            }))}
            columns={[
              { key: "title", label: "العنوان" },
              { key: "description", label: "الوصف" },
              { key: "startTime", label: "وقت البداية" },
              { key: "endTime", label: "وقت النهاية" },
              { key: "location", label: "المكان" },
              { key: "isAllDay", label: "طوال اليوم" },
            ]}
            filename="agenda"
            title="الأجندة"
            onImport={async (data) => {
              let successCount = 0;
              let errorCount = 0;
              const parseDateTime = (str: string): Date | null => {
                const match = str.match(/^(\d{4})-(\d{2})-(\d{2})[\sT](\d{2}):(\d{2})/);
                if (match) {
                  const [, year, month, day, hour, minute] = match;
                  return new Date(
                    parseInt(year), 
                    parseInt(month) - 1, 
                    parseInt(day), 
                    parseInt(hour), 
                    parseInt(minute)
                  );
                }
                return null;
              };
              for (const item of data) {
                if (!item.title) {
                  errorCount++;
                  continue;
                }
                const startDate = parseDateTime(String(item.startTime || ""));
                const endDate = parseDateTime(String(item.endTime || ""));
                if (!startDate || !endDate) {
                  errorCount++;
                  continue;
                }
                try {
                  await apiRequest("POST", "/api/agenda", {
                    title: item.title,
                    description: item.description || "",
                    startTime: startDate.toISOString(),
                    endTime: endDate.toISOString(),
                    location: item.location || "",
                    isAllDay: item.isAllDay === "نعم",
                  });
                  successCount++;
                } catch {
                  errorCount++;
                }
              }
              queryClient.invalidateQueries({ queryKey: ["/api/agenda"] });
              toast({
                title: errorCount > 0 ? "تم الاستيراد جزئياً" : "تم الاستيراد بنجاح",
                description: errorCount > 0 
                  ? `تم استيراد ${successCount} حدث، فشل ${errorCount}`
                  : `تم استيراد ${successCount} حدث`,
                variant: errorCount === data.length ? "destructive" : "default",
              });
            }}
          />
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map(i => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : !events || events.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p className="text-lg">لا توجد أحداث</p>
              <p className="text-sm">ابدأ بإضافة حدث جديد</p>
            </div>
          ) : (
            <div className="space-y-3">
              {events.map(event => (
                <div 
                  key={event.id} 
                  className="flex items-center gap-4 p-4 rounded-lg border hover-elevate"
                  data-testid={`event-row-${event.id}`}
                >
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Calendar className="h-6 w-6 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{event.title}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                      <span>{format(new Date(event.startTime), "d MMMM yyyy", { locale: ar })}</span>
                      {!event.isAllDay && (
                        <span>{format(new Date(event.startTime), "h:mm a", { locale: ar })}</span>
                      )}
                      {event.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {event.location}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleOpenDialog(event)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>هل أنت متأكد من الحذف؟</AlertDialogTitle>
                          <AlertDialogDescription>
                            سيتم حذف الحدث "{event.title}" نهائياً.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>إلغاء</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(event.id)}
                            className="bg-destructive text-destructive-foreground"
                          >
                            حذف
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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
