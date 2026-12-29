export type UserRole = "customer" | "founder" | "operator";

export type CapabilityCategory = "A" | "B" | "C";

export type CapabilityAvailability =
  | "AVAILABLE"
  | "HUMAN_ASSISTED"
  | "LIMITED"
  | "PLANNED"
  | "UNAVAILABLE";

export type SpecialistRole =
  | "intake"
  | "research"
  | "planning"
  | "execution"
  | "verification"
  | "human";

export type ExecutionMode = "live" | "simulated" | "human_assisted" | "unsupported";

export type ServiceMode = "one_time" | "ongoing";

export type EngagementType = "task" | "project" | "responsibility";

export type AuthorityLevel =
  | "ask_before_acting"
  | "work_within_rules"
  | "manage_responsibility";

export type IntentType =
  | "information"
  | "deliverable"
  | "action"
  | "service"
  | "ongoing_responsibility";

export type QuotationStatus =
  | "not_required"
  | "draft"
  | "sent"
  | "accepted"
  | "declined";

export type RequestStatus =
  | "intake"
  | "clarifying"
  | "proposed"
  | "approved"
  | "executing"
  | "verifying"
  | "completed"
  | "escalated"
  | "unsupported"
  | "failed"
  | "cancelled";

export type CommercialModel =
  | "free_pilot"
  | "one_time"
  | "recurring"
  | "custom_quote"
  | "consultation_required";

export type ApprovalStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "revision_requested";

export type PaymentStatus =
  | "not_required"
  | "pending_quote"
  | "unpaid"
  | "invoiced_manually"
  | "paid"
  | "waived";

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  companyName?: string;
  accountType?: "personal" | "business";
  defaultAuthorityLevel?: AuthorityLevel;
  onboardingCompleted?: boolean;
  role: UserRole;
  createdAt: string;
}

export interface LeadEnquiry {
  id: string;
  customerId: string;
  senderName: string;
  senderEmail: string;
  message: string;
  priority: "high" | "medium" | "low";
  qualificationReason: string;
  draftReply: string;
  status: "pending_approval" | "approved" | "declined";
  deliveryStatus?: "not_sent" | "sent" | "failed";
  deliveryDetail?: string;
  sentAt?: string;
  followUpAt?: string;
  followUpStatus?: "none" | "scheduled" | "due" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface OperatingRule {
  id: string;
  customerId: string;
  category: "tone" | "qualification" | "pricing" | "boundary" | "general";
  ruleText: string;
  active: boolean;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  industry?: string;
  country?: string;
  ownerId: string;
  createdAt: string;
}

export interface RequestAttachment {
  id: string;
  name: string;
  size: number;
  type: string;
  contentPreview?: string;
}

export interface RequestTimelineEvent {
  id: string;
  requestId: string;
  stage: string;
  label: string;
  detail?: string;
  actor: string;
  createdAt: string;
}

export interface CapabilityDefinition {
  id: string;
  name: string;
  description: string;
  category: CapabilityCategory;
  availability: CapabilityAvailability;
  executionMode: ExecutionMode;
  keywords: string[];
  requiredInputs: {
    key: string;
    label: string;
    question: string;
  }[];
  requiredPermissions: string[];
  estimatedTurnaround: string;
  supportsOngoing: boolean;
  verificationRules: string[];
  knownConstraints?: string[];
  active: boolean;
}

export interface SpecialistAssignment {
  assignmentId: string;
  requestId: string;
  role: SpecialistRole;
  objective: string;
  allowedTools: string[];
  acceptanceCriteria: string[];
  status: "completed" | "failed" | "needs_review";
  customerFriendlyUpdate: string;
  evidence: string;
}

export interface RequestMessage {
  id: string;
  requestId: string;
  senderType: "customer" | "pleroma" | "founder" | "system";
  content: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface PriceBreakdown {
  currency: string;
  serviceFee: number;
  thirdPartyCosts: number;
  specialistFee: number;
  usageCost: number;
  taxes: number;
}

export interface ConnectionItem {
  id: string;
  customerId: string;
  provider: string;
  accountLabel: string;
  webhookUrl?: string;
  authorityLevel: AuthorityLevel;
  allowedActions: string[];
  financialLimit?: string;
  lastTestedAt?: string;
  lastTestStatus?: string;
  status: "connected" | "paused" | "revoked";
  createdAt: string;
  updatedAt: string;
}

export interface ServiceProposal {
  id: string;
  requestId: string;
  scopeSummary: string;
  recommendedCadence?: "one_time" | "retainer";
  cadenceRationale?: string;
  includedItems?: string[];
  excludedItems?: string[];
  deliverables?: string[];
  verificationCriteria?: string[];
  approachSteps: string[];
  estimatedTime: string;
  requiredPermissions: string[];
  commercialModel: CommercialModel;
  priceDisplay: string;
  priceBreakdown?: PriceBreakdown;
  quotationStatus?: QuotationStatus;
  changeRequestNotes?: string;
  approvalStatus: ApprovalStatus;
  approvedAt?: string;
  approvedBy?: string;
  paymentStatus: PaymentStatus;
  createdAt: string;
}

export interface VerificationCheck {
  rule: string;
  passed: boolean;
  detail: string;
}

export interface ExecutionRun {
  id: string;
  requestId: string;
  capabilityId: string;
  executionMode: "live" | "simulated";
  status: "running" | "verifying" | "succeeded" | "failed";
  stepsLog: { step: string; detail: string; timestamp: string }[];
  verificationChecks: VerificationCheck[];
  verificationPassed: boolean | null;
  startedAt: string;
  completedAt?: string;
}

export interface ProofArtifact {
  id: string;
  label: string;
  kind: "oauth" | "webhook" | "browser" | "research" | "email";
  status: "verified" | "failed" | "skipped";
  backend: string;
  detail: string;
  url?: string;
  timestamp: string;
}

export interface RequestDeliverable {
  title: string;
  summary: string;
  sections: { heading: string; body: string }[];
  suggestions?: string[];
  artifacts?: ProofArtifact[];
  isSimulation: boolean;
  simulationNotice?: string;
  verifiedAt: string;
}

export interface ServiceRequest {
  id: string;
  customerId: string;
  title: string;
  rawPrompt: string;
  status: RequestStatus;
  capabilityCategory: CapabilityCategory | null;
  capabilityId: string | null;
  serviceMode: ServiceMode;
  engagementType?: EngagementType;
  intentType?: IntentType;
  attachments?: RequestAttachment[];
  structuredContext: Record<string, string>;
  deliverable?: RequestDeliverable;
  completionSummary?: string;
  acceptanceStatus?: "pending" | "accepted" | "correction_requested";
  acceptanceNotes?: string;
  acceptedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EscalationItem {
  id: string;
  requestId: string;
  customerId: string;
  customerEmail?: string;
  reason: string;
  status: "open" | "in_review" | "awaiting_customer" | "resolved";
  founderNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OngoingResponsibility {
  id: string;
  customerId: string;
  sourceRequestId?: string;
  title: string;
  scope: string;
  schedule: string;
  permissions: string[];
  authorityLevel?: AuthorityLevel;
  expectedOutcomes: string;
  status: "proposed" | "active" | "paused" | "cancelled";
  lastReport?: string;
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerNotification {
  id: string;
  customerId: string;
  requestId?: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface BackgroundJob {
  id: string;
  requestId?: string;
  customerId: string;
  jobType: "execute_workflow" | "followup_check" | "responsibility_checkin";
  status: "queued" | "running" | "completed" | "failed";
  payload: Record<string, unknown>;
  runAfter: string;
  attempts: number;
  lastError?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: UserRole | "system";
  action: string;
  entityType: string;
  entityId: string;
  details: Record<string, unknown>;
  createdAt: string;
}
