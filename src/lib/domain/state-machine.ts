import { ApprovalStatus, RequestStatus } from "@/types/domain";

const ALLOWED_TRANSITIONS: Record<RequestStatus, RequestStatus[]> = {
  intake: ["clarifying", "proposed", "escalated", "unsupported", "cancelled"],
  clarifying: ["clarifying", "proposed", "escalated", "unsupported", "cancelled"],
  proposed: ["approved", "clarifying", "escalated", "cancelled"],
  approved: ["executing", "escalated", "cancelled"],
  executing: ["verifying", "failed", "escalated"],
  verifying: ["completed", "failed", "escalated"],
  completed: [],
  escalated: ["clarifying", "proposed", "completed", "cancelled"],
  unsupported: ["escalated", "cancelled"],
  failed: ["clarifying", "escalated", "cancelled"],
  cancelled: [],
};

export function canTransitionRequest(from: RequestStatus, to: RequestStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * Hard gate: consequential execution cannot start unless the proposal
 * has been explicitly approved by the customer.
 */
export function assertExecutionAllowed(
  status: RequestStatus,
  approvalStatus?: ApprovalStatus
): void {
  if (status !== "approved") {
    throw new Error(`Execution blocked: request status is '${status}', expected 'approved'.`);
  }
  if (approvalStatus !== "approved") {
    throw new Error(
      `Execution blocked: proposal approval_status is '${approvalStatus ?? "missing"}', expected 'approved'.`
    );
  }
}
