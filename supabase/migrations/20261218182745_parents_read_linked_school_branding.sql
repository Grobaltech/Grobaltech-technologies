create policy "parents read branding for linked learners"
on public.school_branding
for select
to authenticated
using (
  exists (
    select 1
    from public.guardians g
    join public.student_guardians sg on sg.guardian_id = g.id
    join public.students st on st.id = sg.student_id
    where g.auth_user_id = (select auth.uid())
      and g.school_id = school_branding.school_id
      and st.school_id = school_branding.school_id
  )
);
