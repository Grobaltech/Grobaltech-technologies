-- Tenant-safe execution for the original Smart ERP AI chat tool catalog.
create or replace function public.business_suite_ai_chat_tool(
  p_tenant_id uuid,
  p_tool_name text,
  p_params jsonb default '{}'::jsonb
)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today timestamptz := date_trunc('day', now());
  v_week timestamptz := now() - interval '7 days';
  v_month date := date_trunc('month', now())::date;
  v_query text := coalesce(p_params->>'query','');
  v_result text;
  v_company record;
begin
  if auth.uid() is null or not private.has_business_suite_access(p_tenant_id) then
    raise exception 'Business Suite workspace access is required';
  end if;

  case
    when p_tool_name = 'get_today_sales' then
      select format('Today''s sales: %s from %s transactions',
        to_char(coalesce(sum(grand_total),0),'FM999,999,999,990.00'), count(*))
      into v_result from business_suite_sales
      where tenant_id=p_tenant_id and status='completed' and created_at>=v_today;
      return v_result;

    when p_tool_name = 'get_sales_summary' then
      select format('This week: %s (%s sales)%sThis month: %s (%s sales)',
        to_char(coalesce(sum(grand_total) filter(where created_at>=v_week),0),'FM999,999,999,990.00'),
        count(*) filter(where created_at>=v_week), E'\n',
        to_char(coalesce(sum(grand_total) filter(where created_at>=v_month),0),'FM999,999,999,990.00'),
        count(*) filter(where created_at>=v_month))
      into v_result from business_suite_sales
      where tenant_id=p_tenant_id and status='completed' and created_at>=least(v_week,v_month::timestamptz);
      return v_result;

    when p_tool_name = 'get_top_selling_items' then
      select string_agg(format('%s. %s - %s units, %s', rn, item_name, qty, revenue), E'\n' order by rn)
      into v_result from (
        select row_number() over(order by sum(si.line_total) desc) rn,
          coalesce(p.name, si.item_name) item_name,
          sum(si.quantity) qty,
          to_char(sum(si.line_total),'FM999,999,999,990.00') revenue
        from business_suite_sale_items si
        join business_suite_sales s on s.tenant_id=si.tenant_id and s.id=si.sale_id
        left join business_suite_products p on p.tenant_id=si.tenant_id and p.id=si.product_id
        where si.tenant_id=p_tenant_id and s.status='completed' and s.created_at>=v_month
        group by coalesce(p.name,si.item_name)
        order by sum(si.line_total) desc limit 10
      ) ranked;
      return coalesce('Top selling items this month:'||E'\n'||v_result,'No sales data this month yet.');

    when p_tool_name = 'get_payment_method_breakdown' then
      select string_agg(format('- %s: %s (%s transactions)', method, amount, cnt), E'\n')
      into v_result from (
        select payment_method method, to_char(sum(sp.amount),'FM999,999,999,990.00') amount, count(*) cnt
        from business_suite_sale_payments sp
        join business_suite_sales s on s.tenant_id=sp.tenant_id and s.id=sp.sale_id
        where sp.tenant_id=p_tenant_id and s.status='completed' and s.created_at>=v_today
        group by payment_method
      ) x;
      return coalesce('Payment breakdown today:'||E'\n'||v_result,'No payment data today.');

    when p_tool_name = 'get_item_count' then
      select format('Active items: %s%sCategories: %s',
        (select count(*) from business_suite_products where tenant_id=p_tenant_id and active),
        E'\n',
        (select count(*) from business_suite_product_categories where tenant_id=p_tenant_id and active))
      into v_result;
      return v_result;

    when p_tool_name = 'search_items' then
      if length(trim(v_query))=0 then return 'Please provide a search term.'; end if;
      select string_agg(format('- %s%s%s - Sell: %s, Cost: %s%s',
        p.name,
        case when p.sku is not null then ' (SKU: '||p.sku||')' else '' end,
        case when p.barcode is not null then ' ['||p.barcode||']' else '' end,
        to_char(p.selling_price,'FM999,999,999,990.00'),
        to_char(p.cost_price,'FM999,999,999,990.00'),
        case when p.active then '' else ' (INACTIVE)' end), E'\n')
      into v_result from (
        select * from business_suite_products
        where tenant_id=p_tenant_id and (
          name ilike '%'||replace(replace(replace(v_query,'\','\\'),'%','\%'),'_','\_')||'%' escape '\'
          or coalesce(sku,'') ilike '%'||replace(replace(replace(v_query,'\','\\'),'%','\%'),'_','\_')||'%' escape '\'
          or coalesce(barcode,'') ilike '%'||replace(replace(replace(v_query,'\','\\'),'%','\%'),'_','\_')||'%' escape '\'
        ) order by name limit 10
      ) p;
      return coalesce('Found matching items:'||E'\n'||v_result,format('No items found matching "%s".',v_query));

    when p_tool_name in ('get_revenue_expenses_today','get_monthly_pnl') then
      select string_agg(format('- %s: %s', root_type, amount), E'\n')
      into v_result from (
        select coa.root_type,
          to_char(case when coa.root_type='income' then sum(gl.credit-gl.debit)
                       when coa.root_type='expense' then sum(gl.debit-gl.credit) else 0 end,
                  'FM999,999,999,990.00') amount
        from business_suite_gl_entries gl
        join business_suite_chart_of_accounts coa
          on coa.tenant_id=gl.tenant_id and coa.id=gl.account_id
        where gl.tenant_id=p_tenant_id
          and gl.posting_date >= case when p_tool_name='get_monthly_pnl' then v_month else current_date end
          and coa.root_type in ('income','expense')
        group by coa.root_type
      ) totals;
      return coalesce(case when p_tool_name='get_monthly_pnl' then 'This month''s P&L:' else 'Today''s GL summary:' end||E'\n'||v_result,'No GL entries for this period.');

    when p_tool_name = 'get_company_info' then
      select company_name, slug into v_company from grobaltech_tenants where id=p_tenant_id;
      return format('Company: %s%sBusiness Type: %s%sPlan: %s%sCurrency: %s%sSlug: %s',
        coalesce(v_company.company_name,p_params->>'companyName','Not set'), E'\n',
        coalesce(p_params->>'businessType','Not set'), E'\n',
        coalesce(p_params->>'plan','free'), E'\n',
        coalesce(p_params->>'currency','Not set'), E'\n',
        coalesce(v_company.slug,p_params->>'slug',''));

    else
      return format('The "%s" assistant query belongs to the %s module. Its Business Suite data tables are being ported from the original ERP source and this query will become available when that module conversion is complete.', p_tool_name,
        replace(replace(p_tool_name,'get_',''),'_',' '));
  end case;
end;
$$;

revoke all on function public.business_suite_ai_chat_tool(uuid,text,jsonb) from public;
grant execute on function public.business_suite_ai_chat_tool(uuid,text,jsonb) to authenticated;
