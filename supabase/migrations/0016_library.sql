-- Gaffer: Library module.
-- Book catalog plus loans to students. Copies available is derived:
-- copies_total minus loans with returned_on null.

create table public.library_books (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  title text not null,
  author text,
  isbn text,
  copies_total integer not null default 1 check (copies_total >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create index library_books_school_id_idx on public.library_books (school_id);

create trigger library_books_set_updated_at
  before update on public.library_books
  for each row execute function public.set_updated_at();

alter table public.library_books enable row level security;

create policy library_books_select on public.library_books
  for select using (school_id = public.current_school_id());

create policy library_books_manage on public.library_books
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  );

create table public.library_loans (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null default public.current_school_id() references public.schools (id) on delete cascade,
  book_id uuid not null references public.library_books (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  borrowed_on date not null default current_date,
  due_on date,
  returned_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index library_loans_school_id_idx on public.library_loans (school_id);
create index library_loans_book_id_idx on public.library_loans (book_id);

create trigger library_loans_set_updated_at
  before update on public.library_loans
  for each row execute function public.set_updated_at();

alter table public.library_loans enable row level security;

create policy library_loans_select on public.library_loans
  for select using (school_id = public.current_school_id());

create policy library_loans_manage on public.library_loans
  for all using (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  )
  with check (
    school_id = public.current_school_id()
    and public.has_any_role(array['school_owner', 'headmaster', 'assistant_headmaster', 'administrator', 'librarian'])
  );
