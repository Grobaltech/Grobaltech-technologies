import { supabase } from '../../../../lib/supabase'
import { searchPages, searchWorkflows } from './system-knowledge'

export interface ChatToolContext {
  tenantId: string
  businessType?: string
  userRole?: string
  companyName?: string
  plan?: string
  currency?: string
  slug?: string
}

export interface ChatTool {
  name: string
  description: string
  category: string
  execute: (context: ChatToolContext, params?: Record<string, string>) => Promise<string>
}

const toolDefinitions: Array<{ name: string; description: string; category: string }> = [{"name":"get_today_sales","description":"Get today's total sales amount and transaction count","category":"sales"},{"name":"get_sales_summary","description":"Get sales summary for this week and month","category":"sales"},{"name":"get_top_selling_items","description":"Get the top 10 selling items this month by revenue","category":"sales"},{"name":"get_payment_method_breakdown","description":"Get sales breakdown by payment method for today","category":"sales"},{"name":"get_low_stock_items","description":"Get items that are running low on stock (below minimum)","category":"inventory"},{"name":"get_item_count","description":"Get total count of active items and categories","category":"inventory"},{"name":"get_stock_value","description":"Get total inventory stock value across all warehouses","category":"inventory"},{"name":"get_stock_movement_summary","description":"Get stock movements summary for today (in, out, adjustments)","category":"inventory"},{"name":"get_top_customers","description":"Get top 10 customers by total spending this month","category":"customers"},{"name":"get_customer_count","description":"Get total count of customers","category":"customers"},{"name":"get_purchase_summary","description":"Get purchase summary for this week and month","category":"purchases"},{"name":"get_pending_purchases","description":"Get count and list of pending/draft purchase orders","category":"purchases"},{"name":"get_top_suppliers","description":"Get top suppliers by purchase volume this month","category":"purchases"},{"name":"get_supplier_count","description":"Get total count of active suppliers","category":"purchases"},{"name":"get_revenue_expenses_today","description":"Get today's total revenue (income) and expenses from GL entries","category":"accounting"},{"name":"get_outstanding_receivables","description":"Get total outstanding accounts receivable amount","category":"accounting"},{"name":"get_outstanding_payables","description":"Get total outstanding accounts payable amount to suppliers","category":"accounting"},{"name":"get_pending_work_orders","description":"Get count and list of pending/in-progress work orders","category":"work_orders"},{"name":"get_work_order_summary","description":"Get work order counts by status","category":"work_orders"},{"name":"get_today_appointments","description":"Get today's scheduled appointments","category":"appointments"},{"name":"get_upcoming_appointments","description":"Get upcoming appointments for the next 7 days","category":"appointments"},{"name":"get_table_status","description":"Get current restaurant table occupancy status","category":"restaurant"},{"name":"get_today_reservations","description":"Get today's restaurant reservations","category":"restaurant"},{"name":"get_loyalty_summary","description":"Get loyalty program summary - total points issued and redeemed","category":"loyalty"},{"name":"get_active_users","description":"Get count of active users/staff by role","category":"users"},{"name":"get_user_sales_performance","description":"Get sales performance by staff member this month","category":"users"},{"name":"find_page","description":"Find a page or feature in the system by keyword","category":"navigation"},{"name":"find_workflow","description":"Find how to perform a task or workflow","category":"navigation"},{"name":"get_company_info","description":"Get current company name, business type, plan, and settings","category":"system"},{"name":"get_active_modules","description":"Get which modules are enabled or disabled for different roles","category":"system"},{"name":"search_items","description":"Search for items by name, SKU, or barcode","category":"search"},{"name":"search_customers","description":"Search for customers by name, email, or phone number","category":"search"},{"name":"get_employee_count","description":"Get total employee count and breakdown","category":"hr"},{"name":"get_vehicle_inventory_summary","description":"Get vehicle inventory summary - counts by status and total value","category":"dealership"},{"name":"get_pending_test_drives","description":"Get upcoming and pending test drive appointments","category":"dealership"},{"name":"get_monthly_pnl","description":"Get this month profit and loss (income vs expenses)","category":"accounting"},{"name":"get_today_restaurant_orders","description":"Get today restaurant order count and breakdown by type","category":"restaurant"}]

async function executeBusinessSuiteTool(
  name: string,
  context: ChatToolContext,
  params: Record<string, string> = {},
): Promise<string> {
  if (name === 'find_page') {
    const query = params.query || ''
    if (!query) return 'Please provide a search term.'
    const results = searchPages(query, context.businessType, context.userRole)
    if (!results.length) return 'No matching pages found.'
    return 'Matching pages:\n' + results.slice(0, 5).map(page =>
      `- **${page.name}** → \`${page.path}\`\n  ${page.description}`
    ).join('\n')
  }
  if (name === 'find_workflow') {
    const query = params.query || ''
    if (!query) return 'Please provide a search term.'
    const results = searchWorkflows(query)
    if (!results.length) return 'No matching workflows found.'
    return results.slice(0, 3).map(workflow =>
      `**${workflow.name}:**\n${workflow.steps.map((step, i) => `${i + 1}. ${step}`).join('\n')}\nRelated pages: ${workflow.relatedPages.join(', ')}`
    ).join('\n\n')
  }

  if (!context.tenantId) throw new Error('A Business Suite tenant is required to execute chat tools.')
  const { data, error } = await supabase.rpc('business_suite_ai_chat_tool', {
    p_tenant_id: context.tenantId,
    p_tool_name: name,
    p_params: {
      ...params,
      businessType: context.businessType,
      userRole: context.userRole,
      companyName: context.companyName,
      plan: context.plan,
      currency: context.currency,
      slug: context.slug,
    },
  })
  if (error) throw new Error(error.message || `Unable to execute Business Suite AI tool: ${name}`)
  return String(data ?? '')
}

export const chatTools: ChatTool[] = toolDefinitions.map(tool => ({
  ...tool,
  execute: (context, params) => executeBusinessSuiteTool(tool.name, context, params),
}))

export async function executeChatTool(
  name: string,
  context: ChatToolContext,
  params?: Record<string, string>,
): Promise<string> {
  const tool = chatTools.find(candidate => candidate.name === name)
  if (!tool) throw new Error(`Unknown Business Suite AI tool: ${name}`)
  return tool.execute(context, params)
}

/** Get a compact tool catalog for LLM-based selection */
export function getToolCatalog(): string {
  return chatTools.map(t => `- ${t.name}: ${t.description} [${t.category}]`).join('\n')
}

/** Find relevant tools using keyword matching (fallback) */
export function findRelevantToolsByKeyword(question: string): ChatTool[] {
  const q = question.toLowerCase()
  const matched: ChatTool[] = []

  if (q.includes('today') && (q.includes('sale') || q.includes('revenue') || q.includes('income'))) {
    matched.push(chatTools.find(t => t.name === 'get_today_sales')!)
  }
  if ((q.includes('week') || q.includes('month')) && (q.includes('sale') || q.includes('revenue') || q.includes('summary'))) {
    matched.push(chatTools.find(t => t.name === 'get_sales_summary')!)
  }
  if (q.includes('top') && (q.includes('item') || q.includes('product') || q.includes('selling') || q.includes('best'))) {
    matched.push(chatTools.find(t => t.name === 'get_top_selling_items')!)
  }
  if (q.includes('low') || (q.includes('stock') && !q.includes('value')) || q.includes('running out') || q.includes('reorder')) {
    matched.push(chatTools.find(t => t.name === 'get_low_stock_items')!)
  }
  if (q.includes('customer') && (q.includes('top') || q.includes('best') || q.includes('most'))) {
    matched.push(chatTools.find(t => t.name === 'get_top_customers')!)
  }
  if (q.includes('work order') || (q.includes('pending') && q.includes('service'))) {
    matched.push(chatTools.find(t => t.name === 'get_pending_work_orders')!)
  }
  if (q.includes('how many') && (q.includes('item') || q.includes('product'))) {
    matched.push(chatTools.find(t => t.name === 'get_item_count')!)
  }
  if (q.includes('how many') && q.includes('customer')) {
    matched.push(chatTools.find(t => t.name === 'get_customer_count')!)
  }
  if (q.includes('purchas') || q.includes('buying') || q.includes('procurement')) {
    matched.push(chatTools.find(t => t.name === 'get_purchase_summary')!)
  }
  if (q.includes('supplier') || q.includes('vendor')) {
    matched.push(chatTools.find(t => t.name === 'get_top_suppliers')!)
  }
  if (q.includes('receivable') || q.includes('owed to us') || q.includes('outstanding') && q.includes('customer')) {
    matched.push(chatTools.find(t => t.name === 'get_outstanding_receivables')!)
  }
  if (q.includes('payable') || q.includes('we owe') || (q.includes('outstanding') && q.includes('supplier'))) {
    matched.push(chatTools.find(t => t.name === 'get_outstanding_payables')!)
  }
  if (q.includes('appointment')) {
    matched.push(chatTools.find(t => t.name === 'get_today_appointments')!)
  }
  if (q.includes('table') && (q.includes('status') || q.includes('available') || q.includes('occupied'))) {
    matched.push(chatTools.find(t => t.name === 'get_table_status')!)
  }
  if (q.includes('reservation')) {
    matched.push(chatTools.find(t => t.name === 'get_today_reservations')!)
  }
  if (q.includes('loyalty') || q.includes('points') || q.includes('rewards')) {
    matched.push(chatTools.find(t => t.name === 'get_loyalty_summary')!)
  }
  if (q.includes('staff') || q.includes('employee') || q.includes('team')) {
    matched.push(chatTools.find(t => t.name === 'get_active_users')!)
  }
  if (q.includes('performance') && (q.includes('staff') || q.includes('user') || q.includes('cashier'))) {
    matched.push(chatTools.find(t => t.name === 'get_user_sales_performance')!)
  }
  if (q.includes('stock value') || q.includes('inventory value')) {
    matched.push(chatTools.find(t => t.name === 'get_stock_value')!)
  }
  if (q.includes('stock movement') || q.includes('inventory movement')) {
    matched.push(chatTools.find(t => t.name === 'get_stock_movement_summary')!)
  }
  if (q.includes('payment method') || q.includes('cash') && q.includes('card')) {
    matched.push(chatTools.find(t => t.name === 'get_payment_method_breakdown')!)
  }
  if (q.includes('expense') || q.includes('revenue') && q.includes('gl')) {
    matched.push(chatTools.find(t => t.name === 'get_revenue_expenses_today')!)
  }
  // Navigation / help
  if (q.includes('where') || q.includes('how to') || q.includes('how do') || q.includes('navigate') || q.includes('setting')) {
    matched.push(chatTools.find(t => t.name === 'find_page')!)
  }
  if (q.includes('how to') || q.includes('how do i') || q.includes('steps') || q.includes('workflow') || q.includes('guide')) {
    matched.push(chatTools.find(t => t.name === 'find_workflow')!)
  }
  // Search
  if ((q.includes('search') || q.includes('find')) && (q.includes('item') || q.includes('product'))) {
    matched.push(chatTools.find(t => t.name === 'search_items')!)
  }
  if ((q.includes('search') || q.includes('find')) && q.includes('customer')) {
    matched.push(chatTools.find(t => t.name === 'search_customers')!)
  }
  // Company / modules
  if (q.includes('company') && (q.includes('info') || q.includes('name') || q.includes('plan'))) {
    matched.push(chatTools.find(t => t.name === 'get_company_info')!)
  }
  if (q.includes('module') || q.includes('enabled') || q.includes('disabled')) {
    matched.push(chatTools.find(t => t.name === 'get_active_modules')!)
  }
  // Dealership
  if ((q.includes('vehicle') && q.includes('inventory')) || (q.includes('dealership') && q.includes('stock'))) {
    matched.push(chatTools.find(t => t.name === 'get_vehicle_inventory_summary')!)
  }
  if (q.includes('test drive')) {
    matched.push(chatTools.find(t => t.name === 'get_pending_test_drives')!)
  }
  // HR
  if (q.includes('employee') && (q.includes('count') || q.includes('how many') || q.includes('total'))) {
    matched.push(chatTools.find(t => t.name === 'get_employee_count')!)
  }
  // P&L
  if (q.includes('profit') || q.includes('loss') || q.includes('p&l') || q.includes('pnl')) {
    matched.push(chatTools.find(t => t.name === 'get_monthly_pnl')!)
  }
  // Restaurant orders
  if (q.includes('order') && (q.includes('restaurant') || q.includes('kitchen') || q.includes('dine'))) {
    matched.push(chatTools.find(t => t.name === 'get_today_restaurant_orders')!)
  }

  // If no specific match, provide general overview tools
  if (matched.length === 0) {
    matched.push(chatTools.find(t => t.name === 'get_today_sales')!)
    matched.push(chatTools.find(t => t.name === 'get_sales_summary')!)
  }

  return matched.filter(Boolean).slice(0, 5)
}

/** Parse LLM tool selection response into tool names */
export function parseToolSelection(llmResponse: string): string[] {
  try {
    // Try to parse as JSON array
    let text = llmResponse.trim()
    if (text.startsWith('```')) {
      text = text.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '')
    }
    const parsed = JSON.parse(text)
    if (Array.isArray(parsed)) {
      return parsed.filter((name: unknown) => typeof name === 'string')
    }
  } catch {
    // Fallback: extract tool names from text
    const validNames = new Set(chatTools.map(t => t.name))
    return llmResponse.split(/[\s,\n]+/).filter(word => validNames.has(word))
  }
  return []
}

