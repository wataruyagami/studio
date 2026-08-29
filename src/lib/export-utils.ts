import * as XLSX from 'xlsx';

export function exportToExcel(data: any[], filename: string) {
  if (!data || data.length === 0) {
    console.warn("No data to export");
    return;
  }

  // Create a new workbook
  const wb = XLSX.utils.book_new();

  // Convert the array of objects to a worksheet
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-size columns based on header and content length
  const keys = Object.keys(data[0]);
  const wscols = keys.map(key => {
    const maxLength = Math.max(
      key.length,
      ...data.map(item => {
        const val = item[key];
        return val ? val.toString().length : 0;
      })
    );
    // cap at 50 characters width
    return { wch: Math.min(maxLength + 2, 50) };
  });
  
  ws['!cols'] = wscols;

  // Add the worksheet to the workbook
  XLSX.utils.book_append_sheet(wb, ws, "Data");

  // Generate Excel file and trigger download
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
