import * as XLSX from "xlsx";
import Papa from "papaparse";
import { executePrint } from "../print/print-executor";

export interface ExportColumn {
 key:string;header:string;width?:number;format?:"currency"|"number"|"percent"|"date";
}
function filename(name:string,extension:string){return `${name.replace(/[\\/:*?"<>|]+/g,"-")||"report"}.${extension}`;}
function downloadBlob(blob:Blob,name:string):void{
 const url=URL.createObjectURL(blob);const link=document.createElement("a");
 link.href=url;link.download=name;document.body.appendChild(link);link.click();
 link.remove();URL.revokeObjectURL(url);
}
function excelValue(value:unknown,format:ExportColumn["format"]):unknown{
 if((format==="currency"||format==="number"||format==="percent")&&typeof value==="string")return Number.parseFloat(value)||0;
 if(format==="date"&&typeof value==="string"&&value)return new Date(value);
 return value;
}
export async function exportToExcel(data:Record<string,unknown>[],columns:ExportColumn[],reportName:string):Promise<void>{
 const rows=[columns.map(c=>c.header),...data.map(row=>columns.map(c=>excelValue(row[c.key],c.format)))];
 const sheet=XLSX.utils.aoa_to_sheet(rows);
 sheet["!cols"]=columns.map(c=>({wch:c.width||18}));
 const range=XLSX.utils.decode_range(sheet["!ref"]||"A1");
 for(let col=range.s.c;col<=range.e.c;col++){
  const cell=sheet[XLSX.utils.encode_cell({r:0,c:col})];
  if(cell)cell.s={font:{bold:true},fill:{fgColor:{rgb:"E8EDF5"}},border:{bottom:{style:"thin",color:{rgb:"D1D5DB"}}}};
 }
 for(let row=1;row<=range.e.r;row++)for(let col=0;col<columns.length;col++){
  const cell=sheet[XLSX.utils.encode_cell({r:row,c:col})];if(!cell)continue;
  const format=columns[col].format;
  if(format==="currency")cell.z="#,##0.00";
  else if(format==="percent")cell.z="0.00%";
  else if(format==="number")cell.z="#,##0";
  else if(format==="date")cell.z="yyyy-mm-dd";
 }
 if(columns.length)sheet["!autofilter"]={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:range.e.r,c:columns.length-1}})};
 const workbook=XLSX.utils.book_new();XLSX.utils.book_append_sheet(workbook,sheet,(reportName||"Report").slice(0,31));
 const output=XLSX.write(workbook,{bookType:"xlsx",type:"array"});
 downloadBlob(new Blob([output],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),filename(reportName,"xlsx"));
}
export function exportToCSV(data:Record<string,unknown>[],columns:ExportColumn[],reportName:string):void{
 const mapped=data.map(row=>{
  const result:Record<string,unknown>={};
  for(const col of columns){let value=row[col.key];
   if(col.format==="date"&&value instanceof Date)value=value.toISOString().slice(0,10);
   else if(col.format==="date"&&typeof value==="string"&&value)value=new Date(value).toISOString().slice(0,10);
   else if(col.format==="percent"){const n=typeof value==="string"?Number.parseFloat(value):typeof value==="number"?value:0;value=(Number.isFinite(n)?(n*100).toFixed(2):"0.00")+"%";}
   result[col.header]=value;
  }return result;
 });
 const csv=Papa.unparse(mapped);downloadBlob(new Blob(["\\uFEFF"+csv],{type:"text/csv;charset=utf-8;"}),filename(reportName,"csv"));
}
export function exportToPrint(elementId:string):void{
 const element=document.getElementById(elementId);if(!element)return;
 const styles=`
 @page{size:A4 landscape;margin:10mm}*{box-sizing:border-box}
 body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:11px;color:#000;margin:0;padding:0}
 table{width:100%;border-collapse:collapse}th,td{padding:4px 8px;text-align:left;border-bottom:1px solid #ddd}
 th{font-weight:600;background:#f5f5f5}.text-right{text-align:right}.font-bold{font-weight:700}
 .font-semibold{font-weight:600}.font-mono{font-family:ui-monospace,monospace}
 @media print{*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 `;
 void executePrint("Print Report",styles,element.innerHTML);
}
