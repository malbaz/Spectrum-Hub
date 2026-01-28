// Export utilities for CSV, JSON, and Excel formats
import * as XLSX from "xlsx";

export type ExportFormat = "csv" | "json" | "excel";

interface ExportOptions {
  filename: string;
  format: ExportFormat;
  data: Record<string, unknown>[];
  columns?: { key: string; label: string }[];
}

// Convert data to CSV string
function toCSV(data: Record<string, unknown>[], columns?: { key: string; label: string }[]): string {
  if (data.length === 0) return "";
  
  const keys = columns ? columns.map(c => c.key) : Object.keys(data[0]);
  const headers = columns ? columns.map(c => c.label) : keys;
  
  const csvRows = [
    headers.join(","),
    ...data.map(row => 
      keys.map(key => {
        const value = row[key];
        if (value === null || value === undefined) return "";
        const str = String(value);
        // Escape quotes and wrap in quotes if contains comma, newline or quote
        if (str.includes(",") || str.includes("\n") || str.includes('"')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(",")
    )
  ];
  
  // Add BOM for Excel compatibility with Arabic
  return "\uFEFF" + csvRows.join("\n");
}

// Convert data to JSON string
function toJSON(data: Record<string, unknown>[]): string {
  return JSON.stringify(data, null, 2);
}

// Convert data to Excel-compatible XML
function toExcel(data: Record<string, unknown>[], columns?: { key: string; label: string }[]): string {
  if (data.length === 0) return "";
  
  const keys = columns ? columns.map(c => c.key) : Object.keys(data[0]);
  const headers = columns ? columns.map(c => c.label) : keys;
  
  let xml = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
<Styles>
  <Style ss:ID="Header">
    <Font ss:Bold="1"/>
    <Interior ss:Color="#E0E0E0" ss:Pattern="Solid"/>
  </Style>
  <Style ss:ID="RTL">
    <Alignment ss:Horizontal="Right" ss:ReadingOrder="RightToLeft"/>
  </Style>
</Styles>
<Worksheet ss:Name="Sheet1" ss:RightToLeft="1">
<Table>
`;
  
  // Header row
  xml += "<Row>\n";
  headers.forEach(header => {
    xml += `  <Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(header)}</Data></Cell>\n`;
  });
  xml += "</Row>\n";
  
  // Data rows
  data.forEach(row => {
    xml += "<Row>\n";
    keys.forEach(key => {
      const value = row[key];
      const cellValue = value === null || value === undefined ? "" : String(value);
      const cellType = typeof value === "number" ? "Number" : "String";
      xml += `  <Cell ss:StyleID="RTL"><Data ss:Type="${cellType}">${escapeXml(cellValue)}</Data></Cell>\n`;
    });
    xml += "</Row>\n";
  });
  
  xml += `</Table>
</Worksheet>
</Workbook>`;
  
  return xml;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Download file to user's device
function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// Main export function
export function exportData({ filename, format, data, columns }: ExportOptions) {
  let content: string;
  let mimeType: string;
  let extension: string;
  
  switch (format) {
    case "csv":
      content = toCSV(data, columns);
      mimeType = "text/csv;charset=utf-8";
      extension = "csv";
      break;
    case "json":
      content = toJSON(data);
      mimeType = "application/json;charset=utf-8";
      extension = "json";
      break;
    case "excel":
      content = toExcel(data, columns);
      mimeType = "application/vnd.ms-excel;charset=utf-8";
      extension = "xls";
      break;
    default:
      throw new Error(`Unsupported format: ${format}`);
  }
  
  downloadFile(content, `${filename}.${extension}`, mimeType);
}

// Import utilities
export type ImportFormat = "csv" | "json" | "xlsx" | "xls";

interface ImportResult<T> {
  success: boolean;
  data?: T[];
  error?: string;
}

// Parse CSV string to array of objects
function parseCSV(content: string): Record<string, string>[] {
  const lines = content.split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2) return [];
  
  // Remove BOM if present
  const headerLine = lines[0].replace(/^\uFEFF/, "");
  const headers = parseCSVLine(headerLine);
  
  return lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((header, i) => {
      obj[header] = values[i] || "";
    });
    return obj;
  });
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
  }
  result.push(current);
  
  return result;
}

// Parse JSON string to array of objects
function parseJSON<T>(content: string): T[] {
  const parsed = JSON.parse(content);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  throw new Error("JSON must be an array");
}

// Read file and return content as text
export function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      resolve(content);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file, "UTF-8");
  });
}

// Read file as ArrayBuffer for Excel files
export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as ArrayBuffer;
      resolve(content);
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsArrayBuffer(file);
  });
}

// Parse Excel file to array of objects
function parseExcel(buffer: ArrayBuffer): Record<string, string>[] {
  const workbook = XLSX.read(buffer, { type: "array" });
  const firstSheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[firstSheetName];
  const jsonData = XLSX.utils.sheet_to_json<Record<string, string>>(worksheet, { defval: "" });
  return jsonData;
}

// Main import function
export async function importData<T>(file: File): Promise<ImportResult<T>> {
  try {
    const extension = file.name.split(".").pop()?.toLowerCase();
    
    let data: T[];
    
    if (extension === "csv") {
      const content = await readFile(file);
      data = parseCSV(content) as T[];
    } else if (extension === "json") {
      const content = await readFile(file);
      data = parseJSON<T>(content);
    } else if (extension === "xlsx" || extension === "xls") {
      const buffer = await readFileAsArrayBuffer(file);
      data = parseExcel(buffer) as T[];
    } else {
      return { success: false, error: "صيغة الملف غير مدعومة. استخدم CSV أو JSON أو Excel" };
    }
    
    return { success: true, data };
  } catch (error) {
    return { success: false, error: `فشل في قراءة الملف: ${error instanceof Error ? error.message : "خطأ غير معروف"}` };
  }
}

// Print utilities
interface PrintOptions {
  title: string;
  data: Record<string, unknown>[];
  columns: { key: string; label: string }[];
  filterLabel?: string;
}

export function printData({ title, data, columns, filterLabel }: PrintOptions) {
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    alert("يرجى السماح بالنوافذ المنبثقة للطباعة");
    return;
  }
  
  const tableRows = data.map(row => 
    `<tr>${columns.map(col => `<td>${row[col.key] ?? ""}</td>`).join("")}</tr>`
  ).join("");
  
  const html = `
<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&display=swap');
    * { box-sizing: border-box; }
    body {
      font-family: 'Cairo', sans-serif;
      direction: rtl;
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    h1 {
      text-align: center;
      color: #0284c7;
      margin-bottom: 10px;
    }
    .filter-info {
      text-align: center;
      color: #666;
      margin-bottom: 20px;
      font-size: 14px;
    }
    .print-date {
      text-align: center;
      color: #888;
      font-size: 12px;
      margin-bottom: 20px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 20px;
    }
    th, td {
      border: 1px solid #ddd;
      padding: 10px 12px;
      text-align: right;
    }
    th {
      background: #0284c7;
      color: white;
      font-weight: 600;
    }
    tr:nth-child(even) {
      background: #f8f9fa;
    }
    tr:hover {
      background: #e3f2fd;
    }
    .footer {
      margin-top: 30px;
      text-align: center;
      color: #888;
      font-size: 12px;
      border-top: 1px solid #ddd;
      padding-top: 15px;
    }
    @media print {
      body { padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <h1>${title}</h1>
  ${filterLabel ? `<div class="filter-info">${filterLabel}</div>` : ""}
  <div class="print-date">تاريخ الطباعة: ${new Date().toLocaleDateString("ar-SA", { 
    year: "numeric", 
    month: "long", 
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  })}</div>
  <table>
    <thead>
      <tr>${columns.map(col => `<th>${col.label}</th>`).join("")}</tr>
    </thead>
    <tbody>
      ${tableRows}
    </tbody>
  </table>
  <div class="footer">
    مكتب إدارة الطيف الترددي - نظام إدارة المهام
  </div>
  <script>
    window.onload = function() {
      window.print();
    };
  </script>
</body>
</html>
  `;
  
  printWindow.document.write(html);
  printWindow.document.close();
}
