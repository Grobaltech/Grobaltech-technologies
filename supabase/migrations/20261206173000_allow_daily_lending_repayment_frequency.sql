alter table public.lending_loan_products
drop constraint if exists lending_loan_products_repayment_frequency_check;

alter table public.lending_loan_products
add constraint lending_loan_products_repayment_frequency_check
check (repayment_frequency = any (array['bullet'::text,'daily'::text,'weekly'::text,'biweekly'::text,'monthly'::text]));