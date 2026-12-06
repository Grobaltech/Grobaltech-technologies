-- Restore authenticated table privileges for the institution loan-product workflow.
-- RLS policies remain the authority for which institution members may write.
grant select, insert, update, delete on table public.lending_loan_products to authenticated;

-- Borrower KYC review is a separate Director workflow from loan credit approval.
create or replace function public.lending_review_borrower(
  p_institution_id uuid,
  p_borrower_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_borrower public.lending_borrowers%rowtype;
  v_submission_status text;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  if p_decision not in ('verified', 'rejected') then
    raise exception 'Decision must be verified or rejected';
  end if;

  if not private.is_platform_admin()
     and not private.lending_is_member(p_institution_id, array['director']::text[]) then
    raise exception 'Only the institution Director can approve or reject borrowers' using errcode = '42501';
  end if;

  select * into v_borrower
  from public.lending_borrowers
  where id = p_borrower_id
    and institution_id = p_institution_id
  for update;

  if not found then
    raise exception 'Borrower not found in this institution';
  end if;

  if v_borrower.kyc_status not in ('pending', 'submitted') then
    raise exception 'This borrower has already been reviewed';
  end if;

  update public.lending_borrowers
  set kyc_status = p_decision,
      updated_at = now()
  where id = p_borrower_id
    and institution_id = p_institution_id;

  v_submission_status := case when p_decision = 'verified' then 'approved' else 'rejected' end;

  update public.lending_kyc_submissions
  set status = v_submission_status,
      reviewed_by = (select auth.uid()),
      reviewed_at = now(),
      review_note = nullif(trim(coalesce(p_note, '')), '')
  where institution_id = p_institution_id
    and borrower_id = p_borrower_id
    and status = 'pending';

  insert into public.lending_audit_logs (
    institution_id, actor_user_id, action, entity_type, entity_id, details
  ) values (
    p_institution_id,
    (select auth.uid()),
    case when p_decision = 'verified' then 'borrower_kyc_approved' else 'borrower_kyc_rejected' end,
    'borrower',
    p_borrower_id::text,
    jsonb_build_object('decision', p_decision, 'note', nullif(trim(coalesce(p_note, '')), ''))
  );
end;
$$;

revoke all on function public.lending_review_borrower(uuid, uuid, text, text) from public, anon;
grant execute on function public.lending_review_borrower(uuid, uuid, text, text) to authenticated;
