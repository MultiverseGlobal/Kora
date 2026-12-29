-- Pleroma MVP Initial Schema (Supabase / PostgreSQL)
-- Enforces tenant isolation via Row Level Security (RLS),
-- separates approval_status from payment_status, and logs immutable audit events.

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  company_name text,
  account_type text not null default 'personal' check (account_type in ('personal', 'business')),
  default_authority_level text not null default 'ask_before_acting' check (
    default_authority_level in ('ask_before_acting', 'work_within_rules', 'manage_responsibility')
  ),
  onboarding_completed boolean not null default false,
  role text not null default 'customer' check (role in ('customer', 'founder', 'operator')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 1b. Organizations (multi-org ready)
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  industry text,
  country text,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.organization_members (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'admin', 'member')),
  primary key (organization_id, user_id)
);

-- 2. Capability Registry
create table if not exists public.capabilities (
  id text primary key,
  name text not null,
  description text not null,
  category text not null check (category in ('A', 'B', 'C')),
  execution_mode text not null check (execution_mode in ('live', 'simulated', 'human_assisted', 'unsupported')),
  required_inputs jsonb not null default '[]'::jsonb,
  required_permissions jsonb not null default '[]'::jsonb,
  estimated_turnaround text not null,
  supports_ongoing boolean not null default false,
  verification_rules jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 3. Service Requests
create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  raw_prompt text not null,
  status text not null default 'intake' check (
    status in (
      'intake',
      'clarifying',
      'proposed',
      'approved',
      'executing',
      'verifying',
      'completed',
      'escalated',
      'unsupported',
      'failed',
      'cancelled'
    )
  ),
  capability_category text check (capability_category in ('A', 'B', 'C')),
  capability_id text references public.capabilities(id),
  service_mode text not null default 'one_time' check (service_mode in ('one_time', 'ongoing')),
  engagement_type text not null default 'task' check (engagement_type in ('task', 'project', 'responsibility')),
  intent_type text not null default 'service' check (
    intent_type in ('information', 'deliverable', 'action', 'service', 'ongoing_responsibility')
  ),
  attachments jsonb not null default '[]'::jsonb,
  structured_context jsonb not null default '{}'::jsonb,
  deliverable jsonb,
  completion_summary text,
  acceptance_status text not null default 'pending' check (
    acceptance_status in ('pending', 'accepted', 'correction_requested')
  ),
  acceptance_notes text,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Request Conversation Messages
create table if not exists public.request_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  sender_type text not null check (sender_type in ('customer', 'pleroma', 'founder', 'system')),
  content text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 5. Service Proposals (Approval & Payment states strictly separated)
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.requests(id) on delete cascade,
  scope_summary text not null,
  recommended_cadence text default 'one_time' check (recommended_cadence in ('one_time', 'retainer')),
  cadence_rationale text,
  included_items jsonb not null default '[]'::jsonb,
  excluded_items jsonb not null default '[]'::jsonb,
  deliverables jsonb not null default '[]'::jsonb,
  verification_criteria jsonb not null default '[]'::jsonb,
  approach_steps jsonb not null default '[]'::jsonb,
  estimated_time text not null,
  required_permissions jsonb not null default '[]'::jsonb,
  commercial_model text not null check (
    commercial_model in ('free_pilot', 'one_time', 'recurring', 'custom_quote', 'consultation_required')
  ),
  price_display text not null,
  price_breakdown jsonb not null default '{}'::jsonb,
  quotation_status text not null default 'not_required' check (
    quotation_status in ('not_required', 'draft', 'sent', 'accepted', 'declined')
  ),
  change_request_notes text,
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'rejected', 'revision_requested')),
  approved_at timestamptz,
  approved_by uuid references public.profiles(id),
  payment_status text not null default 'not_required' check (
    payment_status in ('not_required', 'pending_quote', 'unpaid', 'invoiced_manually', 'paid', 'waived')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. Execution Runs & Verification Records
create table if not exists public.execution_runs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  capability_id text not null references public.capabilities(id),
  execution_mode text not null check (execution_mode in ('live', 'simulated')),
  status text not null default 'running' check (status in ('running', 'verifying', 'succeeded', 'failed')),
  steps_log jsonb not null default '[]'::jsonb,
  verification_checks jsonb not null default '[]'::jsonb,
  verification_passed boolean,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

-- 7. Human Escalation Inbox
create table if not exists public.escalations (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'in_review', 'awaiting_customer', 'resolved')),
  assigned_to uuid references public.profiles(id),
  founder_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Ongoing Responsibilities
create table if not exists public.responsibilities (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  source_request_id uuid references public.requests(id) on delete set null,
  title text not null,
  scope text not null,
  schedule text not null,
  permissions jsonb not null default '[]'::jsonb,
  authority_level text not null default 'ask_before_acting' check (
    authority_level in ('ask_before_acting', 'work_within_rules', 'manage_responsibility')
  ),
  expected_outcomes text not null,
  status text not null default 'active' check (status in ('proposed', 'active', 'paused', 'cancelled')),
  last_report text,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Customer Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  request_id uuid references public.requests(id) on delete cascade,
  title text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- 10. Immutable Audit Log
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  actor_role text not null,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 11. Request Timeline Events
create table if not exists public.request_events (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  stage text not null,
  label text not null,
  detail text,
  actor text not null default 'system',
  created_at timestamptz not null default now()
);

-- 12. Connected Accounts & Granular Permissions
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null,
  account_label text not null,
  webhook_url text,
  authority_level text not null default 'ask_before_acting' check (
    authority_level in ('ask_before_acting', 'work_within_rules', 'manage_responsibility')
  ),
  allowed_actions jsonb not null default '[]'::jsonb,
  financial_limit text,
  last_tested_at timestamptz,
  last_test_status text,
  status text not null default 'connected' check (status in ('connected', 'paused', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 13. Lead & Enquiry Management (First Live Service Capability)
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  sender_email text not null,
  message text not null,
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  qualification_reason text not null,
  draft_reply text not null,
  status text not null default 'pending_approval' check (status in ('pending_approval', 'approved', 'declined')),
  delivery_status text not null default 'not_sent' check (delivery_status in ('not_sent', 'sent', 'failed')),
  delivery_detail text,
  sent_at timestamptz,
  follow_up_at timestamptz,
  follow_up_status text not null default 'none' check (follow_up_status in ('none', 'scheduled', 'due', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. Persistent Operating Memory & Business Rules
create table if not exists public.operating_rules (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles(id) on delete cascade,
  category text not null default 'general' check (category in ('tone', 'qualification', 'pricing', 'boundary', 'general')),
  rule_text text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 15. Durable Background Jobs Queue
create table if not exists public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.requests(id) on delete cascade,
  customer_id uuid not null references public.profiles(id) on delete cascade,
  job_type text not null check (job_type in ('execute_workflow', 'followup_check', 'responsibility_checkin')),
  status text not null default 'queued' check (status in ('queued', 'running', 'completed', 'failed')),
  payload jsonb not null default '{}'::jsonb,
  run_after timestamptz not null default now(),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Enable Row Level Security
alter table public.profiles enable row level security;
alter table public.capabilities enable row level security;
alter table public.requests enable row level security;
alter table public.request_messages enable row level security;
alter table public.proposals enable row level security;
alter table public.execution_runs enable row level security;
alter table public.escalations enable row level security;
alter table public.responsibilities enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

-- Helper function: is current user founder/operator?
create or replace function public.is_staff()
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('founder', 'operator')
  );
$$;

-- RLS Policies
create policy "Users can view own profile or staff can view all"
  on public.profiles for select
  using (id = auth.uid() or public.is_staff());

create policy "Users can update own profile"
  on public.profiles for update
  using (id = auth.uid());

create policy "Capabilities readable by authenticated users"
  on public.capabilities for select
  to authenticated
  using (true);

create policy "Customers view own requests; staff view all"
  on public.requests for select
  using (customer_id = auth.uid() or public.is_staff());

create policy "Customers insert own requests"
  on public.requests for insert
  with check (customer_id = auth.uid());

create policy "Customers or staff update requests"
  on public.requests for update
  using (customer_id = auth.uid() or public.is_staff());

create policy "Messages visible to request owner or staff"
  on public.request_messages for select
  using (
    exists (
      select 1 from public.requests r
      where r.id = request_id and (r.customer_id = auth.uid() or public.is_staff())
    )
  );

create policy "Messages insertable by request owner or staff"
  on public.request_messages for insert
  with check (
    exists (
      select 1 from public.requests r
      where r.id = request_id and (r.customer_id = auth.uid() or public.is_staff())
    )
  );

create policy "Proposals visible to request owner or staff"
  on public.proposals for select
  using (
    exists (
      select 1 from public.requests r
      where r.id = request_id and (r.customer_id = auth.uid() or public.is_staff())
    )
  );

create policy "Execution runs visible to request owner or staff"
  on public.execution_runs for select
  using (
    exists (
      select 1 from public.requests r
      where r.id = request_id and (r.customer_id = auth.uid() or public.is_staff())
    )
  );

create policy "Escalations visible to owner or staff"
  on public.escalations for select
  using (customer_id = auth.uid() or public.is_staff());

create policy "Staff can update escalations"
  on public.escalations for update
  using (public.is_staff());

create policy "Responsibilities isolated to customer or staff"
  on public.responsibilities for all
  using (customer_id = auth.uid() or public.is_staff());

create policy "Notifications isolated to customer"
  on public.notifications for all
  using (customer_id = auth.uid());

create policy "Audit logs readable by staff"
  on public.audit_logs for select
  using (public.is_staff());
