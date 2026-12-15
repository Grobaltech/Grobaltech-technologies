import type { EntityFieldConfig, ChildEntityConfig } from './entity-config'

export function formatExportValue(value: unknown, field: EntityFieldConfig): string {
  if (value === null || value === undefined) return ''
  if (field.type === 'boolean') return value === true || value === 'true' || value === 't' ? 'Yes' : 'No'
  if (field.type === 'date' || field.type === 'datetime') {
    const date = new Date(value as string)
    if (Number.isNaN(date.getTime())) return String(value)
    return field.type === 'date' ? date.toISOString().slice(0, 10) : date.toISOString().replace('T', ' ').slice(0, 19)
  }
  return String(value)
}
function escapeCsvValue(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}
export function generateCsv(data: Record<string, unknown>[], fields: EntityFieldConfig[]): string {
  return [fields.map(f => escapeCsvValue(f.label)).join(','), ...data.map(row =>
    fields.map(f => escapeCsvValue(formatExportValue(row[f.key], f))).join(',')
  )].join('\r\n')
}
export async function generateXlsx(data: Record<string, unknown>[], fields: EntityFieldConfig[], sheetName: string): Promise<Uint8Array> {
  const XLSX = await import('xlsx')
  const rows = data.map(row => Object.fromEntries(fields.map(f => [f.label, formatExportValue(row[f.key], f)])))
  const sheet = XLSX.utils.json_to_sheet(rows, {header: fields.map(f => f.label)})
  sheet['!cols'] = fields.map(f => ({wch: Math.max(f.label.length + 4, 15)}))
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, sheetName.slice(0, 31) || 'Export')
  return XLSX.write(book, {bookType:'xlsx', type:'array'}) as Uint8Array
}
function getSampleValue(field: EntityFieldConfig): string {
  const samples: Record<string,string> = {name:'Sample Product',sku:'SKU-001',barcode:'1234567890',sellingPrice:'100.00',costPrice:'50.00',unit:'pcs',email:'example@email.com',phone:'+256700000000',firstName:'Alex',lastName:'Sample',make:'Toyota',model:'Corolla',year:'2020',licensePlate:'UAA 001A',address:'Sample Street',city:'Kampala',country:'Uganda',defaultHours:'1.5',defaultRate:'2500.00'}
  if (samples[field.key]) return samples[field.key]
  if (field.type === 'boolean') return 'Yes'
  if (field.type === 'date') return '2026-01-01'
  if (field.type === 'decimal') return '0.00'
  if (field.type === 'number') return '0'
  if (field.type === 'enum') return field.enumValues?.[0] ?? ''
  return ''
}
export async function generateTemplate(fields: EntityFieldConfig[], format: 'csv'|'xlsx', sheetName: string, includeSampleRow = true): Promise<string|Uint8Array> {
  const importFields = fields.filter(f => !f.exportOnly)
  const headers = importFields.map(f => f.label + (f.required ? ' *' : ''))
  const instructions = importFields.map(f => {
    const parts:string[]=[]
    if(f.type==='boolean') parts.push('Yes/No')
    if(f.type==='date') parts.push('YYYY-MM-DD')
    if(f.type==='datetime') parts.push('YYYY-MM-DD HH:MM:SS')
    if(f.type==='enum' && f.enumValues) parts.push(f.enumValues.join(' | '))
    if(f.type==='lookup' && f.lookup) parts.push(`Enter ${f.lookup.matchField}`)
    if(f.type==='decimal') parts.push('Number')
    if(f.type==='number') parts.push('Integer')
    if(f.required) parts.push('Required')
    if(f.unique) parts.push('Unique')
    return parts.join(', ') || f.type
  })
  const samples = importFields.map(getSampleValue)
  if(format==='csv') return [headers,instructions,...(includeSampleRow?[samples]:[])].map(row=>row.map(escapeCsvValue).join(',')).join('\r\n')
  const XLSX=await import('xlsx')
  const sheet=XLSX.utils.aoa_to_sheet([headers,instructions,...(includeSampleRow?[samples]:[])])
  sheet['!cols']=importFields.map(f=>({wch:Math.max(f.label.length+6,18)}))
  const book=XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book,sheet,sheetName.slice(0,31)||'Import')
  return XLSX.write(book,{bookType:'xlsx',type:'array'}) as Uint8Array
}
export function flattenParentChildRows(parents:Record<string,unknown>[],parentFields:EntityFieldConfig[],children:{config:ChildEntityConfig;data:Map<string,Record<string,unknown>[]>}[]):{fields:EntityFieldConfig[];rows:Record<string,unknown>[]} {
  const fields=[...parentFields]
  for(const child of children) for(const f of child.config.fields) fields.push({...f,key:`~${child.config.name}.${f.key}`,label:`~${f.label}`})
  const rows:Record<string,unknown>[]=[]
  for(const parent of parents){
    const sets=children.map(c=>c.data.get(String(parent.id))||[])
    const count=Math.max(0,...sets.map(s=>s.length))
    if(!count){rows.push({...parent});continue}
    for(let i=0;i<count;i++){
      const row:Record<string,unknown>={}
      if(i===0) for(const f of parentFields) row[f.key]=parent[f.key]
      children.forEach((child,index)=>{const item=sets[index][i];if(item) for(const f of child.config.fields) row[`~${child.config.name}.${f.key}`]=item[f.key]})
      rows.push(row)
    }
  }
  return {fields,rows}
}
