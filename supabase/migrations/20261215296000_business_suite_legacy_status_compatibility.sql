-- Reconcile enum/check domains where the Grobaltech foundation and Smart ERP used different values.
-- Keep both modern foundation and source-compatible states; no data is rewritten.
begin;

alter table public.business_suite_sales drop constraint if exists business_suite_sales_status_check;
alter table public.business_suite_sales add constraint business_suite_sales_status_check
 check (status in ('draft','pending','partial','completed','void','refunded')) not valid;
alter table public.business_suite_sales validate constraint business_suite_sales_status_check;

alter table public.business_suite_purchases drop constraint if exists business_suite_purchases_status_check;
alter table public.business_suite_purchases add constraint business_suite_purchases_status_check
 check (status in ('draft','pending','partial','paid','cancelled')) not valid;
alter table public.business_suite_purchases validate constraint business_suite_purchases_status_check;

alter table public.business_suite_sale_payments drop constraint if exists business_suite_sale_payments_payment_method_check;
alter table public.business_suite_sale_payments add constraint business_suite_sale_payments_payment_method_check
 check (payment_method in ('cash','mobile_money','card','bank_transfer','other','credit','gift_card')) not valid;
alter table public.business_suite_sale_payments validate constraint business_suite_sale_payments_payment_method_check;

alter table public.business_suite_purchase_orders drop constraint if exists business_suite_purchase_orders_status_check;
alter table public.business_suite_purchase_orders add constraint business_suite_purchase_orders_status_check
 check (status in ('draft','submitted','confirmed','partially_received','fully_received','invoice_created','cancelled')) not valid;
alter table public.business_suite_purchase_orders validate constraint business_suite_purchase_orders_status_check;

alter table public.business_suite_purchase_receipts drop constraint if exists business_suite_purchase_receipts_status_check;
alter table public.business_suite_purchase_receipts add constraint business_suite_purchase_receipts_status_check
 check (status in ('draft','completed','received','cancelled')) not valid;
alter table public.business_suite_purchase_receipts validate constraint business_suite_purchase_receipts_status_check;

alter table public.business_suite_layaways drop constraint if exists business_suite_layaways_status_check;
alter table public.business_suite_layaways add constraint business_suite_layaways_status_check
 check (status in ('active','fully_paid','completed','cancelled','forfeited','expired')) not valid;
alter table public.business_suite_layaways validate constraint business_suite_layaways_status_check;

alter table public.business_suite_gift_cards drop constraint if exists business_suite_gift_cards_status_check;
alter table public.business_suite_gift_cards add constraint business_suite_gift_cards_status_check
 check (status in ('inactive','active','used','redeemed','expired','blocked','cancelled')) not valid;
alter table public.business_suite_gift_cards validate constraint business_suite_gift_cards_status_check;

alter table public.business_suite_sales add constraint business_suite_sales_payment_method_check
 check (payment_method is null or payment_method in ('cash','card','bank_transfer','credit','gift_card')) not valid;
alter table public.business_suite_sales validate constraint business_suite_sales_payment_method_check;

alter table public.business_suite_sales add constraint business_suite_sales_discount_type_check
 check (discount_type is null or discount_type in ('percentage','fixed')) not valid;
alter table public.business_suite_sales validate constraint business_suite_sales_discount_type_check;

alter table public.business_suite_sale_items add constraint business_suite_sale_items_discount_type_check
 check (discount_type is null or discount_type in ('percentage','fixed')) not valid;
alter table public.business_suite_sale_items validate constraint business_suite_sale_items_discount_type_check;

commit;
