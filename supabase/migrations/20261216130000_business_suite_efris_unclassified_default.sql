-- Never assume a product is standard-rated before a human verifies its URA treatment.
alter table public.business_suite_items alter column tax_category set default 'unclassified';
update public.business_suite_items
set tax_category='unclassified', tax_classification_source='unclassified'
where tax_classification_reviewed_at is null;