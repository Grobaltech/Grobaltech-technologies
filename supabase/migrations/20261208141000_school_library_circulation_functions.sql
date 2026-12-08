-- Keep tenant_id intact when a category is deleted; only clear the optional category reference.
alter table public.school_library_books
 drop constraint if exists school_library_books_school_id_category_id_fkey;
alter table public.school_library_books
 add constraint school_library_books_school_id_category_id_fkey
 foreign key (school_id,category_id)
 references public.school_library_categories(school_id,id)
 on delete set null (category_id);

-- Atomic issue and return operations; both run as the caller and remain subject to RLS.
create or replace function public.school_library_issue_copy(
 p_school_id uuid,p_copy_id uuid,p_student_id uuid,p_due_on date,p_notes text default null
) returns uuid language plpgsql security invoker set search_path='' as $$
declare loan_id uuid;
begin
 if p_due_on < current_date then raise exception 'Due date cannot be in the past'; end if;
 update public.school_library_copies set status='issued',updated_at=now()
 where id=p_copy_id and school_id=p_school_id and status='available';
 if not found then raise exception 'This copy is no longer available'; end if;
 insert into public.school_library_loans(school_id,copy_id,student_id,due_on,issued_by,issue_notes)
 values(p_school_id,p_copy_id,p_student_id,p_due_on,(select auth.uid()),nullif(trim(p_notes),''))
 returning id into loan_id;
 return loan_id;
end; $$;

create or replace function public.school_library_return_copy(
 p_school_id uuid,p_loan_id uuid,p_notes text default null
) returns void language plpgsql security invoker set search_path='' as $$
declare copy_id uuid;
begin
 update public.school_library_loans set status='returned',returned_at=now(),
 returned_by=(select auth.uid()),return_notes=nullif(trim(p_notes),''),updated_at=now()
 where id=p_loan_id and school_id=p_school_id and status='issued'
 returning school_library_loans.copy_id into copy_id;
 if copy_id is null then raise exception 'The loan is not active or could not be found'; end if;
 update public.school_library_copies set status='available',updated_at=now()
 where id=copy_id and school_id=p_school_id and status='issued';
 if not found then raise exception 'The copy status could not be updated'; end if;
end; $$;

revoke all on function public.school_library_issue_copy(uuid,uuid,uuid,date,text) from public,anon;
revoke all on function public.school_library_return_copy(uuid,uuid,text) from public,anon;
grant execute on function public.school_library_issue_copy(uuid,uuid,uuid,date,text) to authenticated;
grant execute on function public.school_library_return_copy(uuid,uuid,text) to authenticated;
