-- Gaffer: automatic audit logging via triggers, not per-action code that's
-- easy to forget to call. Fires regardless of which server action, edge
-- function, or admin tool performs the mutation.
create or replace function public.log_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  rec record;
  changes_json jsonb;
begin
  if TG_OP = 'DELETE' then
    rec := OLD;
    changes_json := to_jsonb(OLD);
  elsif TG_OP = 'UPDATE' then
    rec := NEW;
    changes_json := to_jsonb(NEW) - 'updated_at';
  else
    rec := NEW;
    changes_json := to_jsonb(NEW);
  end if;

  insert into public.audit_logs (school_id, actor_id, action, table_name, record_id, changes)
  values (rec.school_id, auth.uid(), TG_OP, TG_TABLE_NAME, rec.id, changes_json);

  return rec;
end;
$$;

create trigger students_audit_log
  after insert or update or delete on public.students
  for each row execute function public.log_audit_event();

create trigger classes_audit_log
  after insert or update or delete on public.classes
  for each row execute function public.log_audit_event();

create trigger guardians_audit_log
  after insert or update or delete on public.guardians
  for each row execute function public.log_audit_event();

-- Only update/delete for profiles: creation happens during signup via
-- handle_new_user, before there's a meaningful "actor" to attribute it to.
create trigger profiles_audit_log
  after update or delete on public.profiles
  for each row execute function public.log_audit_event();
