import { AutomationStep, StepStatus } from './enums';

/**
 * Status of a single automation step
 * Used for tracking progress and displaying trace in UI (section 4.3)
 */
export interface StepInfo {
  /** The step identifier */
  step: AutomationStep;

  /** Human-readable step name */
  name: string;

  /** Current status of this step */
  status: StepStatus;

  /** When the step started */
  startedAt?: Date;

  /** When the step completed */
  completedAt?: Date;

  /** Duration in milliseconds */
  durationMs?: number;

  /** Error message if step failed */
  error?: string;

  /** Additional details/message */
  message?: string;
}

/**
 * Overall automation run status
 * Implements Observability requirements (section 4.3)
 */
export interface AutomationStatus {
  /** Unique request ID for tracing */
  requestId: string;

  /** When the automation started */
  startedAt: Date;

  /** When the automation completed (if finished) */
  completedAt?: Date;

  /** Total duration in milliseconds */
  totalDurationMs?: number;

  /** Current step being executed */
  currentStep: AutomationStep | null;

  /** Status of all steps */
  steps: StepInfo[];

  /** Whether the entire automation completed successfully */
  success: boolean;

  /** Overall error message if failed */
  error?: string;

  /** Path to screenshot if taken */
  screenshotPath?: string;
}

/**
 * Human-readable names for each automation step
 */
export const STEP_NAMES: Record<AutomationStep, string> = {
  [AutomationStep.INITIALIZING]: 'Initializing',
  [AutomationStep.BROWSER_LAUNCH]: 'Launching Browser',
  [AutomationStep.LOGIN]: 'Logging In',
  [AutomationStep.NAVIGATE_TO_CATALOG]: 'Navigating to Catalog',
  [AutomationStep.EXECUTE_SEARCH]: 'Executing Search',
  [AutomationStep.EXTRACT_RESULTS]: 'Extracting Results',
  [AutomationStep.SELECT_PRODUCT]: 'Selecting Product',
  [AutomationStep.ADD_TO_CART]: 'Adding to Cart',
  [AutomationStep.GO_TO_CHECKOUT]: 'Going to Checkout',
  [AutomationStep.FILL_SHIPPING_DETAILS]: 'Filling Shipping Details',
  [AutomationStep.TAKE_SCREENSHOT]: 'Taking Screenshot',
  [AutomationStep.COMPLETED]: 'Completed',
};

/**
 * Creates initial automation status with all steps pending
 *
 * @param requestId - Unique request identifier
 * @returns Initial AutomationStatus
 */
export function createInitialStatus(requestId: string): AutomationStatus {
  const steps: StepInfo[] = Object.values(AutomationStep).map((step) => ({
    step,
    name: STEP_NAMES[step],
    status: StepStatus.PENDING,
  }));

  return {
    requestId,
    startedAt: new Date(),
    currentStep: null,
    steps,
    success: false,
  };
}

/**
 * Marks a step as started (in progress)
 *
 * @param status - Current automation status
 * @param step - Step to mark as started
 * @param message - Optional message
 * @returns Updated status
 */
export function markStepStarted(
  status: AutomationStatus,
  step: AutomationStep,
  message?: string
): AutomationStatus {
  const steps = status.steps.map((s) =>
    s.step === step
      ? {
          ...s,
          status: StepStatus.IN_PROGRESS,
          startedAt: new Date(),
          message,
        }
      : s
  );

  return {
    ...status,
    currentStep: step,
    steps,
  };
}

/**
 * Marks a step as completed
 *
 * @param status - Current automation status
 * @param step - Step to mark as completed
 * @param message - Optional message
 * @returns Updated status
 */
export function markStepCompleted(
  status: AutomationStatus,
  step: AutomationStep,
  message?: string
): AutomationStatus {
  const now = new Date();

  const steps = status.steps.map((s) => {
    if (s.step === step) {
      const durationMs = s.startedAt
        ? now.getTime() - s.startedAt.getTime()
        : undefined;

      return {
        ...s,
        status: StepStatus.COMPLETED,
        completedAt: now,
        durationMs,
        message,
      };
    }
    return s;
  });

  return {
    ...status,
    steps,
  };
}

/**
 * Marks a step as failed
 *
 * @param status - Current automation status
 * @param step - Step that failed
 * @param error - Error message
 * @returns Updated status
 */
export function markStepFailed(
  status: AutomationStatus,
  step: AutomationStep,
  error: string
): AutomationStatus {
  const now = new Date();

  const steps = status.steps.map((s) => {
    if (s.step === step) {
      const durationMs = s.startedAt
        ? now.getTime() - s.startedAt.getTime()
        : undefined;

      return {
        ...s,
        status: StepStatus.FAILED,
        completedAt: now,
        durationMs,
        error,
      };
    }
    return s;
  });

  return {
    ...status,
    steps,
    success: false,
    error,
  };
}

/**
 * Marks a step as skipped
 *
 * @param status - Current automation status
 * @param step - Step to skip
 * @param reason - Reason for skipping
 * @returns Updated status
 */
export function markStepSkipped(
  status: AutomationStatus,
  step: AutomationStep,
  reason?: string
): AutomationStatus {
  const steps = status.steps.map((s) =>
    s.step === step
      ? {
          ...s,
          status: StepStatus.SKIPPED,
          message: reason,
        }
      : s
  );

  return {
    ...status,
    steps,
  };
}

/**
 * Marks the entire automation as completed
 *
 * @param status - Current automation status
 * @param success - Whether it was successful
 * @param screenshotPath - Path to screenshot
 * @returns Updated status
 */
export function markAutomationCompleted(
  status: AutomationStatus,
  success: boolean,
  screenshotPath?: string
): AutomationStatus {
  const now = new Date();
  const totalDurationMs = now.getTime() - status.startedAt.getTime();

  return {
    ...status,
    completedAt: now,
    totalDurationMs,
    currentStep: null,
    success,
    screenshotPath,
  };
}

/**
 * Gets a summary of step statuses
 *
 * @param status - Automation status
 * @returns Summary object
 */
export function getStatusSummary(status: AutomationStatus): {
  completed: number;
  failed: number;
  pending: number;
  skipped: number;
  total: number;
} {
  const summary = {
    completed: 0,
    failed: 0,
    pending: 0,
    skipped: 0,
    total: status.steps.length,
  };

  for (const step of status.steps) {
    switch (step.status) {
      case StepStatus.COMPLETED:
        summary.completed++;
        break;
      case StepStatus.FAILED:
        summary.failed++;
        break;
      case StepStatus.SKIPPED:
        summary.skipped++;
        break;
      default:
        summary.pending++;
    }
  }

  return summary;
}
