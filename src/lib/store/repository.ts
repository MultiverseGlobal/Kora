import fs from "node:fs";
import path from "node:path";
import { createSupabaseDbClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import {
  AuditLogEntry,
  BackgroundJob,
  ConnectionItem,
  CustomerNotification,
  EscalationItem,
  ExecutionRun,
  LeadEnquiry,
  OngoingResponsibility,
  OperatingRule,
  Organization,
  RequestMessage,
  RequestTimelineEvent,
  ServiceProposal,
  ServiceRequest,
  UserProfile,
} from "@/types/domain";

interface LocalDbSchema {
  profiles: UserProfile[];
  organizations: Organization[];
  connections: ConnectionItem[];
  enquiries: LeadEnquiry[];
  operatingRules: OperatingRule[];
  backgroundJobs: BackgroundJob[];
  requests: ServiceRequest[];
  messages: RequestMessage[];
  proposals: ServiceProposal[];
  executionRuns: ExecutionRun[];
  escalations: EscalationItem[];
  responsibilities: OngoingResponsibility[];
  notifications: CustomerNotification[];
  auditLogs: AuditLogEntry[];
  timeline: RequestTimelineEvent[];
}

const DB_PATH = path.join(process.cwd(), ".pleroma-local-db.json");

function createEmptyDb(): LocalDbSchema {
  return {
    profiles: [],
    organizations: [],
    connections: [],
    enquiries: [],
    operatingRules: [],
    backgroundJobs: [],
    requests: [],
    messages: [],
    proposals: [],
    executionRuns: [],
    escalations: [],
    responsibilities: [],
    notifications: [],
    auditLogs: [],
    timeline: [],
  };
}

function readDb(): LocalDbSchema {
  if (!fs.existsSync(DB_PATH)) {
    const empty = createEmptyDb();
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2), "utf-8");
    return empty;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_PATH, "utf-8")) as Partial<LocalDbSchema>;
  return {
    ...createEmptyDb(),
    ...parsed,
  };
}

function writeDb(db: LocalDbSchema): void {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

// ---------- Profiles ----------

export async function getProfileById(id: string): Promise<UserProfile | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name ?? data.email,
      companyName: data.company_name ?? undefined,
      accountType: data.account_type ?? "personal",
      defaultAuthorityLevel: data.default_authority_level ?? "ask_before_acting",
      onboardingCompleted: Boolean(data.onboarding_completed),
      role: data.role,
      createdAt: data.created_at,
    };
  }
  return readDb().profiles.find((p) => p.id === id) ?? null;
}

export async function getProfileByEmail(email: string): Promise<UserProfile | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .ilike("email", email)
      .maybeSingle();
    if (!data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name ?? data.email,
      companyName: data.company_name ?? undefined,
      accountType: data.account_type ?? "personal",
      defaultAuthorityLevel: data.default_authority_level ?? "ask_before_acting",
      onboardingCompleted: Boolean(data.onboarding_completed),
      role: data.role,
      createdAt: data.created_at,
    };
  }
  return readDb().profiles.find((p) => p.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export async function upsertProfile(profile: UserProfile): Promise<UserProfile> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { error } = await supabase.from("profiles").upsert({
      id: profile.id,
      email: profile.email,
      full_name: profile.fullName,
      company_name: profile.companyName ?? null,
      account_type: profile.accountType ?? "personal",
      default_authority_level: profile.defaultAuthorityLevel ?? "ask_before_acting",
      onboarding_completed: Boolean(profile.onboardingCompleted),
      role: profile.role,
    });
    if (error) {
      // Fallback if 0002_v1_alignment columns are not yet migrated in Supabase
      await supabase.from("profiles").upsert({
        id: profile.id,
        email: profile.email,
        full_name: profile.fullName,
        company_name: profile.companyName ?? null,
        role: profile.role,
      });
    }
    return profile;
  }
  const db = readDb();
  const idx = db.profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) db.profiles[idx] = profile;
  else db.profiles.push(profile);
  writeDb(db);
  return profile;
}

// ---------- Requests ----------

function mapRequestRow(r: Record<string, unknown>): ServiceRequest {
  return {
    id: r.id as string,
    customerId: r.customer_id as string,
    title: r.title as string,
    rawPrompt: r.raw_prompt as string,
    status: r.status as ServiceRequest["status"],
    capabilityCategory: (r.capability_category as ServiceRequest["capabilityCategory"]) ?? null,
    capabilityId: (r.capability_id as string) ?? null,
    serviceMode: r.service_mode as ServiceRequest["serviceMode"],
    engagementType: (r.engagement_type as ServiceRequest["engagementType"]) ?? "task",
    intentType: (r.intent_type as ServiceRequest["intentType"]) ?? "service",
    attachments: (r.attachments as ServiceRequest["attachments"]) ?? [],
    structuredContext: (r.structured_context as Record<string, string>) ?? {},
    deliverable: (r.deliverable as ServiceRequest["deliverable"]) ?? undefined,
    completionSummary: (r.completion_summary as string) ?? undefined,
    acceptanceStatus:
      (r.acceptance_status as ServiceRequest["acceptanceStatus"]) ?? "pending",
    acceptanceNotes: (r.acceptance_notes as string) ?? undefined,
    acceptedAt: (r.accepted_at as string) ?? undefined,
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export async function listRequestsForCustomer(customerId: string): Promise<ServiceRequest[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("requests")
      .select("*")
      .eq("customer_id", customerId)
      .order("updated_at", { ascending: false });
    return (data ?? []).map(mapRequestRow);
  }
  return readDb()
    .requests.filter((r) => r.customerId === customerId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function listAllRequests(): Promise<ServiceRequest[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("requests")
      .select("*")
      .order("updated_at", { ascending: false });
    return (data ?? []).map(mapRequestRow);
  }
  return [...readDb().requests].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getRequestBundle(requestId: string): Promise<{
  request: ServiceRequest;
  messages: RequestMessage[];
  proposal: ServiceProposal | null;
  executionRuns: ExecutionRun[];
  timeline: RequestTimelineEvent[];
} | null> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const [{ data: reqRow }, { data: msgRows }, { data: propRow }, { data: runRows }, { data: eventRows }] =
      await Promise.all([
        supabase.from("requests").select("*").eq("id", requestId).maybeSingle(),
        supabase
          .from("request_messages")
          .select("*")
          .eq("request_id", requestId)
          .order("created_at", { ascending: true }),
        supabase.from("proposals").select("*").eq("request_id", requestId).maybeSingle(),
        supabase
          .from("execution_runs")
          .select("*")
          .eq("request_id", requestId)
          .order("started_at", { ascending: false }),
        supabase
          .from("request_events")
          .select("*")
          .eq("request_id", requestId)
          .order("created_at", { ascending: true }),
      ]);

    if (!reqRow) return null;

    return {
      request: mapRequestRow(reqRow),
      messages: (msgRows ?? []).map((m) => ({
        id: m.id,
        requestId: m.request_id,
        senderType: m.sender_type,
        content: m.content,
        metadata: m.metadata ?? {},
        createdAt: m.created_at,
      })),
      proposal: propRow
        ? {
            id: propRow.id,
            requestId: propRow.request_id,
            scopeSummary: propRow.scope_summary,
            recommendedCadence: propRow.recommended_cadence ?? "one_time",
            cadenceRationale: propRow.cadence_rationale ?? undefined,
            includedItems: propRow.included_items ?? [],
            excludedItems: propRow.excluded_items ?? [],
            deliverables: propRow.deliverables ?? [],
            verificationCriteria: propRow.verification_criteria ?? [],
            approachSteps: propRow.approach_steps ?? [],
            estimatedTime: propRow.estimated_time,
            requiredPermissions: propRow.required_permissions ?? [],
            commercialModel: propRow.commercial_model,
            priceDisplay: propRow.price_display,
            quotationStatus: propRow.quotation_status ?? "not_required",
            changeRequestNotes: propRow.change_request_notes ?? undefined,
            approvalStatus: propRow.approval_status,
            approvedAt: propRow.approved_at ?? undefined,
            approvedBy: propRow.approved_by ?? undefined,
            paymentStatus: propRow.payment_status,
            createdAt: propRow.created_at,
          }
        : null,
      executionRuns: (runRows ?? []).map((e) => ({
        id: e.id,
        requestId: e.request_id,
        capabilityId: e.capability_id,
        executionMode: e.execution_mode,
        status: e.status,
        stepsLog: e.steps_log ?? [],
        verificationChecks: e.verification_checks ?? [],
        verificationPassed: e.verification_passed,
        startedAt: e.started_at,
        completedAt: e.completed_at ?? undefined,
      })),
      timeline: (eventRows ?? []).map((ev) => ({
        id: ev.id,
        requestId: ev.request_id,
        stage: ev.stage,
        label: ev.label,
        detail: ev.detail ?? undefined,
        actor: ev.actor,
        createdAt: ev.created_at,
      })),
    };
  }

  const db = readDb();
  const request = db.requests.find((r) => r.id === requestId);
  if (!request) return null;
  return {
    request,
    messages: db.messages
      .filter((m) => m.requestId === requestId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    proposal: db.proposals.find((p) => p.requestId === requestId) ?? null,
    executionRuns: db.executionRuns
      .filter((e) => e.requestId === requestId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt)),
    timeline: db.timeline
      .filter((t) => t.requestId === requestId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

export async function saveRequest(req: ServiceRequest): Promise<ServiceRequest> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const payload = {
      id: req.id,
      customer_id: req.customerId,
      title: req.title,
      raw_prompt: req.rawPrompt,
      status: req.status,
      capability_category: req.capabilityCategory,
      capability_id: req.capabilityId,
      service_mode: req.serviceMode,
      engagement_type: req.engagementType ?? "task",
      intent_type: req.intentType ?? "service",
      attachments: req.attachments ?? [],
      structured_context: req.structuredContext,
      deliverable: req.deliverable ?? null,
      completion_summary: req.completionSummary ?? null,
      acceptance_status: req.acceptanceStatus ?? "pending",
      acceptance_notes: req.acceptanceNotes ?? null,
      accepted_at: req.acceptedAt ?? null,
      updated_at: req.updatedAt,
    };

    let { error } = await supabase.from("requests").upsert(payload);

    // If capability_id FK failed because capability wasn't seeded in Supabase yet, seed it and retry
    if (error && req.capabilityId && /capability_id|foreign key/i.test(error.message)) {
      await supabase.from("capabilities").upsert({
        id: req.capabilityId,
        name: req.capabilityId,
        description: "Auto-registered capability",
        category: req.capabilityCategory ?? "A",
        execution_mode: "live",
        estimated_turnaround: "Within 10 minutes",
        active: true,
      });
      const retry = await supabase.from("requests").upsert(payload);
      error = retry.error;
    }

    if (error) {
      // Fallback if 0002_v1_alignment columns are not yet migrated
      const { error: fallbackErr } = await supabase.from("requests").upsert({
        id: req.id,
        customer_id: req.customerId,
        title: req.title,
        raw_prompt: req.rawPrompt,
        status: req.status,
        capability_category: req.capabilityCategory,
        capability_id: null,
        service_mode: req.serviceMode,
        structured_context: req.structuredContext,
        deliverable: req.deliverable ?? null,
        completion_summary: req.completionSummary ?? null,
        updated_at: req.updatedAt,
      });
      if (fallbackErr) {
        throw new Error(`Failed to save request: ${fallbackErr.message}`);
      }
    }
    return req;
  }
  const db = readDb();
  const idx = db.requests.findIndex((r) => r.id === req.id);
  if (idx >= 0) db.requests[idx] = req;
  else db.requests.push(req);
  writeDb(db);
  return req;
}

export async function addMessage(msg: RequestMessage): Promise<RequestMessage> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("request_messages").insert({
      id: msg.id,
      request_id: msg.requestId,
      sender_type: msg.senderType,
      content: msg.content,
      metadata: msg.metadata ?? {},
    });
    return msg;
  }
  const db = readDb();
  db.messages.push(msg);
  writeDb(db);
  return msg;
}

export async function saveProposal(proposal: ServiceProposal): Promise<ServiceProposal> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { error } = await supabase.from("proposals").upsert({
      id: proposal.id,
      request_id: proposal.requestId,
      scope_summary: proposal.scopeSummary,
      recommended_cadence: proposal.recommendedCadence ?? "one_time",
      cadence_rationale: proposal.cadenceRationale ?? null,
      included_items: proposal.includedItems ?? [],
      excluded_items: proposal.excludedItems ?? [],
      deliverables: proposal.deliverables ?? [],
      verification_criteria: proposal.verificationCriteria ?? [],
      approach_steps: proposal.approachSteps,
      estimated_time: proposal.estimatedTime,
      required_permissions: proposal.requiredPermissions,
      commercial_model: proposal.commercialModel,
      price_display: proposal.priceDisplay,
      quotation_status: proposal.quotationStatus ?? "not_required",
      change_request_notes: proposal.changeRequestNotes ?? null,
      approval_status: proposal.approvalStatus,
      approved_at: proposal.approvedAt ?? null,
      approved_by: proposal.approvedBy ?? null,
      payment_status: proposal.paymentStatus,
    });
    if (error) {
      await supabase.from("proposals").upsert({
        id: proposal.id,
        request_id: proposal.requestId,
        scope_summary: proposal.scopeSummary,
        approach_steps: proposal.approachSteps,
        estimated_time: proposal.estimatedTime,
        required_permissions: proposal.requiredPermissions,
        commercial_model: proposal.commercialModel,
        price_display: proposal.priceDisplay,
        approval_status: proposal.approvalStatus,
        approved_at: proposal.approvedAt ?? null,
        approved_by: proposal.approvedBy ?? null,
        payment_status: proposal.paymentStatus,
      });
    }
    return proposal;
  }
  const db = readDb();
  const idx = db.proposals.findIndex((p) => p.requestId === proposal.requestId);
  if (idx >= 0) db.proposals[idx] = proposal;
  else db.proposals.push(proposal);
  writeDb(db);
  return proposal;
}

export async function saveExecutionRun(run: ExecutionRun): Promise<ExecutionRun> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("execution_runs").upsert({
      id: run.id,
      request_id: run.requestId,
      capability_id: run.capabilityId,
      execution_mode: run.executionMode,
      status: run.status,
      steps_log: run.stepsLog,
      verification_checks: run.verificationChecks,
      verification_passed: run.verificationPassed,
      started_at: run.startedAt,
      completed_at: run.completedAt ?? null,
    });
    return run;
  }
  const db = readDb();
  const idx = db.executionRuns.findIndex((e) => e.id === run.id);
  if (idx >= 0) db.executionRuns[idx] = run;
  else db.executionRuns.push(run);
  writeDb(db);
  return run;
}

export async function saveEscalation(item: EscalationItem): Promise<EscalationItem> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("escalations").upsert({
      id: item.id,
      request_id: item.requestId,
      customer_id: item.customerId,
      reason: item.reason,
      status: item.status,
      founder_notes: item.founderNotes ?? null,
      updated_at: item.updatedAt,
    });
    return item;
  }
  const db = readDb();
  const idx = db.escalations.findIndex((e) => e.id === item.id);
  if (idx >= 0) db.escalations[idx] = item;
  else db.escalations.push(item);
  writeDb(db);
  return item;
}

export async function listEscalations(): Promise<EscalationItem[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("escalations")
      .select("*")
      .order("updated_at", { ascending: false });
    return (data ?? []).map((e) => ({
      id: e.id,
      requestId: e.request_id,
      customerId: e.customer_id,
      reason: e.reason,
      status: e.status,
      founderNotes: e.founder_notes ?? undefined,
      createdAt: e.created_at,
      updatedAt: e.updated_at,
    }));
  }
  return [...readDb().escalations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function listResponsibilitiesForCustomer(
  customerId: string
): Promise<OngoingResponsibility[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("responsibilities")
      .select("*")
      .eq("customer_id", customerId)
      .order("updated_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      sourceRequestId: r.source_request_id ?? undefined,
      title: r.title,
      scope: r.scope,
      schedule: r.schedule,
      permissions: r.permissions ?? [],
      expectedOutcomes: r.expected_outcomes,
      status: r.status,
      lastReport: r.last_report ?? undefined,
      lastCheckedAt: r.last_checked_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }
  return readDb()
    .responsibilities.filter((r) => r.customerId === customerId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function listAllResponsibilities(): Promise<OngoingResponsibility[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("responsibilities")
      .select("*")
      .order("updated_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      sourceRequestId: r.source_request_id ?? undefined,
      title: r.title,
      scope: r.scope,
      schedule: r.schedule,
      permissions: r.permissions ?? [],
      expectedOutcomes: r.expected_outcomes,
      status: r.status,
      lastReport: r.last_report ?? undefined,
      lastCheckedAt: r.last_checked_at ?? undefined,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
    }));
  }
  return [...readDb().responsibilities].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveResponsibility(
  item: OngoingResponsibility
): Promise<OngoingResponsibility> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("responsibilities").upsert({
      id: item.id,
      customer_id: item.customerId,
      source_request_id: item.sourceRequestId ?? null,
      title: item.title,
      scope: item.scope,
      schedule: item.schedule,
      permissions: item.permissions,
      expected_outcomes: item.expectedOutcomes,
      status: item.status,
      last_report: item.lastReport ?? null,
      last_checked_at: item.lastCheckedAt ?? null,
      updated_at: item.updatedAt,
    });
    return item;
  }
  const db = readDb();
  const idx = db.responsibilities.findIndex((r) => r.id === item.id);
  if (idx >= 0) db.responsibilities[idx] = item;
  else db.responsibilities.push(item);
  writeDb(db);
  return item;
}

export async function addNotification(
  notification: CustomerNotification
): Promise<CustomerNotification> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("notifications").insert({
      id: notification.id,
      customer_id: notification.customerId,
      request_id: notification.requestId ?? null,
      title: notification.title,
      body: notification.body,
      read: notification.read,
    });
    return notification;
  }
  const db = readDb();
  db.notifications.push(notification);
  writeDb(db);
  return notification;
}

export async function listNotificationsForCustomer(
  customerId: string
): Promise<CustomerNotification[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((n) => ({
      id: n.id,
      customerId: n.customer_id,
      requestId: n.request_id ?? undefined,
      title: n.title,
      body: n.body,
      read: n.read,
      createdAt: n.created_at,
    }));
  }
  return readDb()
    .notifications.filter((n) => n.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function recordAuditLog(entry: Omit<AuditLogEntry, "id" | "createdAt">) {
  const full: AuditLogEntry = {
    ...entry,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("audit_logs").insert({
      id: full.id,
      actor_id: full.actorId,
      actor_role: full.actorRole,
      action: full.action,
      entity_type: full.entityType,
      entity_id: full.entityId,
      details: full.details,
    });
    return full;
  }
  const db = readDb();
  db.auditLogs.push(full);
  writeDb(db);
  return full;
}

export async function listAuditLogs(limit = 50): Promise<AuditLogEntry[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []).map((a) => ({
      id: a.id,
      actorId: a.actor_id,
      actorRole: a.actor_role,
      action: a.action,
      entityType: a.entity_type,
      entityId: a.entity_id,
      details: a.details ?? {},
      createdAt: a.created_at,
    }));
  }
  return [...readDb().auditLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

// ---------- Timeline Events ----------

export async function addTimelineEvent(
  event: Omit<RequestTimelineEvent, "id" | "createdAt">
): Promise<RequestTimelineEvent> {
  const full: RequestTimelineEvent = {
    ...event,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("request_events").insert({
      id: full.id,
      request_id: full.requestId,
      stage: full.stage,
      label: full.label,
      detail: full.detail ?? null,
      actor: full.actor,
    });
    return full;
  }
  const db = readDb();
  db.timeline.push(full);
  writeDb(db);
  return full;
}

// ---------- Organizations ----------

export async function listOrganizationsForUser(userId: string): Promise<Organization[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("organizations")
      .select("*")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((o) => ({
      id: o.id,
      name: o.name,
      industry: o.industry ?? undefined,
      country: o.country ?? undefined,
      ownerId: o.owner_id,
      createdAt: o.created_at,
    }));
  }
  return readDb().organizations.filter((o) => o.ownerId === userId);
}

export async function saveOrganization(org: Organization): Promise<Organization> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("organizations").upsert({
      id: org.id,
      name: org.name,
      industry: org.industry ?? null,
      country: org.country ?? null,
      owner_id: org.ownerId,
    });
    return org;
  }
  const db = readDb();
  const idx = db.organizations.findIndex((o) => o.id === org.id);
  if (idx >= 0) db.organizations[idx] = org;
  else db.organizations.push(org);
  writeDb(db);
  return org;
}

// ---------- Connections & Granular Permissions ----------

export async function listConnectionsForCustomer(
  customerId: string
): Promise<ConnectionItem[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("connections")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((c) => ({
      id: c.id,
      customerId: c.customer_id,
      provider: c.provider,
      accountLabel: c.account_label,
      webhookUrl: c.webhook_url ?? undefined,
      authorityLevel: c.authority_level,
      allowedActions: c.allowed_actions ?? [],
      financialLimit: c.financial_limit ?? undefined,
      lastTestedAt: c.last_tested_at ?? undefined,
      lastTestStatus: c.last_test_status ?? undefined,
      status: c.status,
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    }));
  }
  return readDb().connections.filter((c) => c.customerId === customerId);
}

export async function saveConnection(conn: ConnectionItem): Promise<ConnectionItem> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("connections").upsert({
      id: conn.id,
      customer_id: conn.customerId,
      provider: conn.provider,
      account_label: conn.accountLabel,
      webhook_url: conn.webhookUrl ?? null,
      authority_level: conn.authorityLevel,
      allowed_actions: conn.allowedActions,
      financial_limit: conn.financialLimit ?? null,
      last_tested_at: conn.lastTestedAt ?? null,
      last_test_status: conn.lastTestStatus ?? null,
      status: conn.status,
      updated_at: conn.updatedAt,
    });
    return conn;
  }
  const db = readDb();
  const idx = db.connections.findIndex((c) => c.id === conn.id);
  if (idx >= 0) db.connections[idx] = conn;
  else db.connections.push(conn);
  writeDb(db);
  return conn;
}

export async function listTimelineForCustomer(
  customerId: string
): Promise<RequestTimelineEvent[]> {
  const requests = await listRequestsForCustomer(customerId);
  const reqIds = new Set(requests.map((r) => r.id));
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("request_events")
      .select("*")
      .in("request_id", Array.from(reqIds))
      .order("created_at", { ascending: false })
      .limit(60);
    return (data ?? []).map((ev) => ({
      id: ev.id,
      requestId: ev.request_id,
      stage: ev.stage,
      label: ev.label,
      detail: ev.detail ?? undefined,
      actor: ev.actor,
      createdAt: ev.created_at,
    }));
  }
  return readDb()
    .timeline.filter((t) => reqIds.has(t.requestId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 60);
}

// ---------- Lead & Enquiry Management ----------

export async function listEnquiriesForCustomer(customerId: string): Promise<LeadEnquiry[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("enquiries")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((e) => ({
      id: e.id,
      customerId: e.customer_id,
      senderName: e.sender_name,
      senderEmail: e.sender_email,
      message: e.message,
      priority: e.priority,
      qualificationReason: e.qualification_reason,
      draftReply: e.draft_reply,
      status: e.status,
      deliveryStatus: e.delivery_status ?? "not_sent",
      deliveryDetail: e.delivery_detail ?? undefined,
      sentAt: e.sent_at ?? undefined,
      followUpAt: e.follow_up_at ?? undefined,
      followUpStatus: e.follow_up_status ?? "none",
      createdAt: e.created_at,
      updatedAt: e.updated_at,
    }));
  }
  return readDb()
    .enquiries.filter((e) => e.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveEnquiry(item: LeadEnquiry): Promise<LeadEnquiry> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("enquiries").upsert({
      id: item.id,
      customer_id: item.customerId,
      sender_name: item.senderName,
      sender_email: item.senderEmail,
      message: item.message,
      priority: item.priority,
      qualification_reason: item.qualificationReason,
      draft_reply: item.draftReply,
      status: item.status,
      delivery_status: item.deliveryStatus ?? "not_sent",
      delivery_detail: item.deliveryDetail ?? null,
      sent_at: item.sentAt ?? null,
      follow_up_at: item.followUpAt ?? null,
      follow_up_status: item.followUpStatus ?? "none",
      updated_at: item.updatedAt,
    });
    return item;
  }
  const db = readDb();
  const idx = db.enquiries.findIndex((e) => e.id === item.id);
  if (idx >= 0) db.enquiries[idx] = item;
  else db.enquiries.push(item);
  writeDb(db);
  return item;
}

// ---------- Persistent Operating Memory & Rules ----------

export async function listOperatingRules(customerId: string): Promise<OperatingRule[]> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("operating_rules")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: false });
    return (data ?? []).map((r) => ({
      id: r.id,
      customerId: r.customer_id,
      category: r.category,
      ruleText: r.rule_text,
      active: Boolean(r.active),
      createdAt: r.created_at,
    }));
  }
  return readDb()
    .operatingRules.filter((r) => r.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveOperatingRule(rule: OperatingRule): Promise<OperatingRule> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("operating_rules").upsert({
      id: rule.id,
      customer_id: rule.customerId,
      category: rule.category,
      rule_text: rule.ruleText,
      active: rule.active,
    });
    return rule;
  }
  const db = readDb();
  const idx = db.operatingRules.findIndex((r) => r.id === rule.id);
  if (idx >= 0) db.operatingRules[idx] = rule;
  else db.operatingRules.push(rule);
  writeDb(db);
  return rule;
}

export async function deleteOperatingRule(customerId: string, ruleId: string): Promise<void> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase
      .from("operating_rules")
      .delete()
      .eq("id", ruleId)
      .eq("customer_id", customerId);
    return;
  }
  const db = readDb();
  db.operatingRules = db.operatingRules.filter(
    (r) => !(r.id === ruleId && r.customerId === customerId)
  );
  writeDb(db);
}

// ---------- Durable Background Jobs ----------

export async function enqueueJob(job: BackgroundJob): Promise<BackgroundJob> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("background_jobs").insert({
      id: job.id,
      request_id: job.requestId ?? null,
      customer_id: job.customerId,
      job_type: job.jobType,
      status: job.status,
      payload: job.payload,
      run_after: job.runAfter,
      attempts: job.attempts,
      last_error: job.lastError ?? null,
    });
    return job;
  }
  const db = readDb();
  db.backgroundJobs.push(job);
  writeDb(db);
  return job;
}

export async function listDueJobs(): Promise<BackgroundJob[]> {
  const nowIso = new Date().toISOString();
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    const { data } = await supabase
      .from("background_jobs")
      .select("*")
      .eq("status", "queued")
      .lte("run_after", nowIso)
      .order("run_after", { ascending: true })
      .limit(20);
    return (data ?? []).map((j) => ({
      id: j.id,
      requestId: j.request_id ?? undefined,
      customerId: j.customer_id,
      jobType: j.job_type,
      status: j.status,
      payload: j.payload ?? {},
      runAfter: j.run_after,
      attempts: j.attempts,
      lastError: j.last_error ?? undefined,
      createdAt: j.created_at,
      updatedAt: j.updated_at,
    }));
  }
  return readDb().backgroundJobs.filter(
    (j) => j.status === "queued" && j.runAfter <= nowIso
  );
}

export async function saveJob(job: BackgroundJob): Promise<BackgroundJob> {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseDbClient();
    await supabase.from("background_jobs").upsert({
      id: job.id,
      request_id: job.requestId ?? null,
      customer_id: job.customerId,
      job_type: job.jobType,
      status: job.status,
      payload: job.payload,
      run_after: job.runAfter,
      attempts: job.attempts,
      last_error: job.lastError ?? null,
      updated_at: job.updatedAt,
    });
    return job;
  }
  const db = readDb();
  const idx = db.backgroundJobs.findIndex((j) => j.id === job.id);
  if (idx >= 0) db.backgroundJobs[idx] = job;
  else db.backgroundJobs.push(job);
  writeDb(db);
  return job;
}
