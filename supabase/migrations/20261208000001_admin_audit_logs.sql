-- Phase 1: Admin AI Copilot Audit Logs
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references auth.users(id) on delete set null,
  admin_email text,
  action text not null,
  tool_name text,
  target_id text,
  payload_summary jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

create policy "Admins can view audit logs"
  on public.admin_audit_logs for select
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'admin'
    )
  );

create policy "Service role can insert audit logs"
  on public.admin_audit_logs for insert
  with check (true);

grant select on public.admin_audit_logs to authenticated;
