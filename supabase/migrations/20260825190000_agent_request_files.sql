create table if not exists public.agent_request_files (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.agent_requests(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  storage_path text not null,
  file_name text not null,
  mime_type text,
  file_size bigint,
  version integer not null default 1,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_request_files_request_id on public.agent_request_files(request_id);
create index if not exists idx_agent_request_files_company_id on public.agent_request_files(company_id);

alter table public.agent_request_files enable row level security;

create policy "agent_request_files_select_company_members"
on public.agent_request_files for select to authenticated
using (
  company_id in (select company_id from public.profiles where id = auth.uid())
  or uploaded_by = auth.uid()
);

create policy "agent_request_files_insert_agent"
on public.agent_request_files for insert to authenticated
with check (uploaded_by = auth.uid());

create policy "agent_request_files_update_owner"
on public.agent_request_files for update to authenticated
using (uploaded_by = auth.uid())
with check (uploaded_by = auth.uid());
