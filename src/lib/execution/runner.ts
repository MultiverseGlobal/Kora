import { runWorkflowEngine } from "@/lib/workflows/engine";
import {
  CapabilityDefinition,
  ConnectionItem,
  ExecutionRun,
  OperatingRule,
  RequestDeliverable,
  ServiceRequest,
  SpecialistAssignment,
} from "@/types/domain";

/**
 * Executes an approved Category A capability through Kora's bounded
 * multi-step Specialist Workflow Engine.
 */
export async function executeAndVerifyCapability(
  request: ServiceRequest,
  capability: CapabilityDefinition,
  operatingRules: OperatingRule[] = [],
  connections: ConnectionItem[] = []
): Promise<{
  run: ExecutionRun;
  deliverable?: RequestDeliverable;
  assignments: SpecialistAssignment[];
  completionSummary: string;
}> {
  return runWorkflowEngine({
    request,
    capability,
    operatingRules,
    connections,
  });
}
