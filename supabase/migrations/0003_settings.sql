-- Gaffer: allow school admins to reject a pending join request.
-- Scoped to is_active = false so this can never be used to remove an
-- already-approved staff/parent/student account through this policy.
create policy profiles_delete_pending_by_admins on public.profiles
  for delete using (
    is_active = false
    and school_id = public.current_school_id()
    and public.current_role() in ('school_owner', 'headmaster', 'administrator')
  );
