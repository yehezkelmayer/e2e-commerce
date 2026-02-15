/**
 * Retry Helper - Implements retry/backoff mechanism
 */

type ProgressCallback = (log: unknown) => void;
const noop: ProgressCallback = () => {};

export interface RetryConfig {
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableErrors?: string[];
}

const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxAttempts: 3,
  initialDelayMs: 1000,
  maxDelayMs: 10000,
  backoffMultiplier: 2,
  retryableErrors: ['Timeout', 'Navigation', 'Execution context was destroyed', 'Target closed', 'net::ERR', 'ECONNRESET', 'ETIMEDOUT'],
};

export interface RetryResult<T> {
  success: boolean;
  result?: T;
  error?: Error;
  attempts: number;
  totalTimeMs: number;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  config: Partial<RetryConfig> = {},
  operationName: string = 'operation',
  progressCallback: ProgressCallback = noop,
): Promise<RetryResult<T>> {
  const finalConfig = { ...DEFAULT_RETRY_CONFIG, ...config };
  const startTime = Date.now();
  let lastError: Error | undefined;
  let delay = finalConfig.initialDelayMs;

  for (let attempt = 1; attempt <= finalConfig.maxAttempts; attempt++) {
    try {
      progressCallback({ step: 'RetryMechanism', status: 'IN_PROGRESS', message: `Attempt ${attempt}/${finalConfig.maxAttempts} for: ${operationName}` });
      const result = await operation();
      return {
        success: true,
        result,
        attempts: attempt,
        totalTimeMs: Date.now() - startTime,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
      progressCallback({ step: 'RetryMechanism', status: 'IN_PROGRESS', message: `Attempt ${attempt} failed for ${operationName}: ${lastError.message}` });

      const isRetryable = isRetryableError(lastError, finalConfig.retryableErrors);
      if (!isRetryable) {
        progressCallback({ step: 'RetryMechanism', status: 'FAILED', message: `Error for ${operationName} is not retryable, stopping.` });
        break;
      }

      if (attempt < finalConfig.maxAttempts) {
        progressCallback({ step: 'RetryMechanism', status: 'IN_PROGRESS', message: `Waiting ${delay}ms before next attempt...` });
        await sleep(delay);
        delay = Math.min(delay * finalConfig.backoffMultiplier, finalConfig.maxDelayMs);
      }
    }
  }

  return {
    success: false,
    error: lastError,
    attempts: finalConfig.maxAttempts,
    totalTimeMs: Date.now() - startTime,
  };
}

function isRetryableError(error: Error, retryablePatterns?: string[]): boolean {
  if (!retryablePatterns || retryablePatterns.length === 0) return true;
  const errorString = `${error.name} ${error.message}`;
  return retryablePatterns.some(pattern => errorString.toLowerCase().includes(pattern.toLowerCase()));
}

export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export function retryable(config: Partial<RetryConfig> = {}) {
  return function (
    _target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;
    descriptor.value = async function (...args: any[]) {
      // Attempt to find a progress callback in the arguments
      const progressCallback = args.find(arg => typeof arg === 'function') || noop;
      const result = await withRetry(() => originalMethod.apply(this, args), config, propertyKey, progressCallback);
      if (!result.success) throw result.error || new Error(`${propertyKey} failed after ${result.attempts} attempts`);
      return result.result;
    };
    return descriptor;
  };
}

export async function waitForCondition(
  condition: () => Promise<boolean> | boolean,
  timeoutMs: number = 10000,
  intervalMs: number = 500,
  description: string = 'condition',
  progressCallback: ProgressCallback = noop,
): Promise<void> {
  const startTime = Date.now();
  progressCallback({ step: 'WaitForCondition', status: 'IN_PROGRESS', message: `Waiting for: ${description}` });
  while (Date.now() - startTime < timeoutMs) {
    try {
      if (await condition()) {
        progressCallback({ step: 'WaitForCondition', status: 'COMPLETED', message: `Condition met: ${description}` });
        return;
      }
    } catch { /* ignore */ }
    await sleep(intervalMs);
  }
  throw new Error(`Timeout waiting for: ${description} (${timeoutMs}ms)`);
}
