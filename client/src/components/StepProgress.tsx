/**
 * StepProgress - Displays automation progress/trace
 * Implements section 4.3: "הצגת trace בסיסי ב-UI"
 */

import type { StepInfo } from '../types';
import { StepStatus, STEP_DISPLAY_NAMES } from '../types';

interface StepProgressProps {
  steps: StepInfo[];
  currentStep: string | null;
}

export function StepProgress({ steps, currentStep }: StepProgressProps) {
  const getStatusColor = (status: StepStatus): string => {
    switch (status) {
      case StepStatus.COMPLETED:
        return '#4CAF50'; // Green
      case StepStatus.IN_PROGRESS:
        return '#2196F3'; // Blue
      case StepStatus.FAILED:
        return '#f44336'; // Red
      case StepStatus.SKIPPED:
        return '#9e9e9e'; // Gray
      default:
        return '#e0e0e0'; // Light gray
    }
  };

  const getStatusIcon = (status: StepStatus): string => {
    switch (status) {
      case StepStatus.COMPLETED:
        return '✓';
      case StepStatus.IN_PROGRESS:
        return '●';
      case StepStatus.FAILED:
        return '✗';
      case StepStatus.SKIPPED:
        return '○';
      default:
        return '○';
    }
  };

  return (
    <div style={{ padding: '16px' }}>
      <h3 style={{ marginBottom: '16px', color: '#333' }}>Automation Progress</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {steps.map((step, index) => {
          const isActive = step.step === currentStep;
          const statusColor = getStatusColor(step.status);

          return (
            <div
              key={step.step}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px',
                backgroundColor: isActive ? '#e3f2fd' : '#f5f5f5',
                borderRadius: '8px',
                borderLeft: `4px solid ${statusColor}`,
                transition: 'all 0.3s ease',
              }}
            >
              {/* Step Number */}
              <div
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '50%',
                  backgroundColor: statusColor,
                  color: 'white',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 'bold',
                  fontSize: '14px',
                }}
              >
                {step.status === StepStatus.PENDING ? index + 1 : getStatusIcon(step.status)}
              </div>

              {/* Step Info */}
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontWeight: isActive ? 'bold' : 'normal',
                    color: '#333',
                  }}
                >
                  {STEP_DISPLAY_NAMES[step.step] || step.name}
                </div>

                {/* Duration */}
                {step.durationMs !== undefined && (
                  <div style={{ fontSize: '12px', color: '#666' }}>
                    {(step.durationMs / 1000).toFixed(1)}s
                  </div>
                )}

                {/* Error message */}
                {step.error && (
                  <div style={{ fontSize: '12px', color: '#f44336', marginTop: '4px' }}>
                    {step.error}
                  </div>
                )}

                {/* Message */}
                {step.message && !step.error && (
                  <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
                    {step.message}
                  </div>
                )}
              </div>

              {/* Status Badge */}
              <div
                style={{
                  padding: '4px 8px',
                  borderRadius: '12px',
                  backgroundColor: statusColor,
                  color: 'white',
                  fontSize: '11px',
                  fontWeight: 'bold',
                  textTransform: 'uppercase',
                }}
              >
                {step.status}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
