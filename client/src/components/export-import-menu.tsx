import { useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Download, Upload, Printer, FileJson, FileSpreadsheet, FileText } from "lucide-react";
import { exportData, importData, printData, type ExportFormat } from "@/lib/export-utils";
import { useToast } from "@/hooks/use-toast";

interface Column {
  key: string;
  label: string;
}

interface ExportImportMenuProps<T extends Record<string, unknown>> {
  data: T[];
  columns: Column[];
  filename: string;
  title: string;
  onImport?: (data: T[]) => void;
  filterLabel?: string;
  allowImport?: boolean;
}

export function ExportImportMenu<T extends Record<string, unknown>>({
  data,
  columns,
  filename,
  title,
  onImport,
  filterLabel,
  allowImport = true,
}: ExportImportMenuProps<T>) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = (format: ExportFormat) => {
    if (data.length === 0) {
      toast({
        title: "لا توجد بيانات",
        description: "لا توجد بيانات للتصدير",
        variant: "destructive",
      });
      return;
    }

    try {
      exportData({ filename, format, data, columns });
      toast({
        title: "تم التصدير",
        description: `تم تصدير البيانات بنجاح بصيغة ${format.toUpperCase()}`,
      });
    } catch (error) {
      toast({
        title: "فشل التصدير",
        description: "حدث خطأ أثناء تصدير البيانات",
        variant: "destructive",
      });
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const result = await importData<T>(file);
    
    if (result.success && result.data) {
      if (onImport) {
        onImport(result.data);
      }
      toast({
        title: "تم الاستيراد",
        description: `تم استيراد ${result.data.length} سجل بنجاح`,
      });
    } else {
      toast({
        title: "فشل الاستيراد",
        description: result.error || "حدث خطأ أثناء استيراد البيانات",
        variant: "destructive",
      });
    }

    // Reset file input
    e.target.value = "";
  };

  const handlePrint = () => {
    if (data.length === 0) {
      toast({
        title: "لا توجد بيانات",
        description: "لا توجد بيانات للطباعة",
        variant: "destructive",
      });
      return;
    }

    printData({ title, data, columns, filterLabel });
  };

  return (
    <div className="flex gap-2 flex-wrap">
      {/* Export Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" data-testid="button-export">
            <Download className="h-4 w-4 ml-2" />
            تصدير
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>اختر صيغة التصدير</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => handleExport("csv")} data-testid="export-csv">
            <FileText className="h-4 w-4 ml-2" />
            CSV (جدول بيانات)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleExport("json")} data-testid="export-json">
            <FileJson className="h-4 w-4 ml-2" />
            JSON (بيانات منظمة)
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleExport("excel")} data-testid="export-excel">
            <FileSpreadsheet className="h-4 w-4 ml-2" />
            Excel (جدول إكسل)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Import Button */}
      {allowImport && onImport && (
        <>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv,.json,.xlsx,.xls"
            className="hidden"
            data-testid="input-import-file"
          />
          <Button variant="outline" size="sm" onClick={handleImportClick} data-testid="button-import">
            <Upload className="h-4 w-4 ml-2" />
            استيراد
          </Button>
        </>
      )}

      {/* Print Button */}
      <Button variant="outline" size="sm" onClick={handlePrint} data-testid="button-print">
        <Printer className="h-4 w-4 ml-2" />
        طباعة
      </Button>
    </div>
  );
}
