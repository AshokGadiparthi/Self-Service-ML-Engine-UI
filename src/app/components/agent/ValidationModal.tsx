/**
 * Validation Modal Component
 * Pre-action validation gate for critical operations
 */

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Alert, AlertDescription } from '../ui/alert';
import { ScrollArea } from '../ui/scroll-area';
import {
  AlertTriangle,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Shield,
} from 'lucide-react';
import { cn } from '../ui/utils';
import type { ValidateResponse, ValidationCheck } from '../../../services/agent/types';

interface ValidationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  validation: ValidateResponse | null;
  loading?: boolean;
  actionLabel?: string;
  onProceed?: () => void;
  onCancel?: () => void;
  allowProceedOnWarning?: boolean;
}

export function ValidationModal({
  open,
  onOpenChange,
  validation,
  loading = false,
  actionLabel = 'Proceed',
  onProceed,
  onCancel,
  allowProceedOnWarning = true,
}: ValidationModalProps) {
  const canProceed = validation?.can_proceed ?? false;
  const hasBlockers = (validation?.blockers?.length ?? 0) > 0;
  const hasWarnings = (validation?.warnings?.length ?? 0) > 0;

  const handleProceed = () => {
    onProceed?.();
    onOpenChange(false);
  };

  const handleCancel = () => {
    onCancel?.();
    onOpenChange(false);
  };

  const getVerdictConfig = (verdict: string) => {
    switch (verdict) {
      case 'ready':
        return {
          color: 'text-green-600',
          bgColor: 'bg-green-50',
          icon: <CheckCircle2 className="h-6 w-6 text-green-600" />,
          title: 'Ready to Proceed',
        };
      case 'caution':
        return {
          color: 'text-amber-600',
          bgColor: 'bg-amber-50',
          icon: <AlertTriangle className="h-6 w-6 text-amber-600" />,
          title: 'Proceed with Caution',
        };
      case 'not_ready':
        return {
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          icon: <XCircle className="h-6 w-6 text-red-600" />,
          title: 'Not Ready',
        };
      default:
        return {
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          icon: <AlertCircle className="h-6 w-6 text-gray-600" />,
          title: 'Validation Error',
        };
    }
  };

  const verdictConfig = validation ? getVerdictConfig(validation.verdict) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5 text-purple-600" />
            <DialogTitle>Readiness Check</DialogTitle>
          </div>
          <DialogDescription>
            Validating prerequisites before proceeding with your action
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-4">
            <Loader2 className="h-12 w-12 animate-spin text-purple-600" />
            <p className="text-sm text-gray-600">Running validation checks...</p>
          </div>
        ) : validation ? (
          <ScrollArea className="flex-1 pr-4">
            <div className="space-y-6">
              {/* Verdict Banner */}
              {verdictConfig && (
                <Alert className={cn('border-2', verdictConfig.bgColor)}>
                  <div className="flex items-start gap-3">
                    {verdictConfig.icon}
                    <div className="flex-1">
                      <h4 className={cn('font-semibold mb-1', verdictConfig.color)}>
                        {verdictConfig.title}
                      </h4>
                      {validation.recommendations.length > 0 && (
                        <p className="text-sm text-gray-700 mb-2">
                          {validation.recommendations[0]}
                        </p>
                      )}
                    </div>
                  </div>
                </Alert>
              )}

              {/* Risk Score */}
              {validation.risk_score !== undefined && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-gray-700">Risk Score</span>
                    <Badge
                      variant={validation.risk_score > 0.7 ? 'destructive' : 'outline'}
                      className="font-mono"
                    >
                      {(validation.risk_score * 10).toFixed(1)}/10
                    </Badge>
                  </div>
                  <Progress
                    value={validation.risk_score * 100}
                    className={cn(
                      'h-2',
                      validation.risk_score > 0.7
                        ? 'bg-red-500'
                        : validation.risk_score > 0.4
                        ? 'bg-amber-500'
                        : 'bg-green-500'
                    )}
                  />
                </div>
              )}

              {/* Blockers */}
              {hasBlockers && (
                <ValidationSection
                  title="Blockers"
                  subtitle="Must fix before proceeding"
                  checks={validation.blockers}
                  icon={<XCircle className="h-5 w-5 text-red-600" />}
                  color="red"
                />
              )}

              {/* Warnings */}
              {hasWarnings && (
                <ValidationSection
                  title="Warnings"
                  subtitle="Recommended to address"
                  checks={validation.warnings}
                  icon={<AlertTriangle className="h-5 w-5 text-amber-600" />}
                  color="amber"
                />
              )}

              {/* Passed Checks */}
              {validation.checks_passed && validation.checks_passed.length > 0 && (
                <ValidationSection
                  title="Passed Checks"
                  subtitle="All requirements met"
                  checks={validation.checks_passed}
                  icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
                  color="green"
                  collapsed
                />
              )}

              {/* Additional Recommendations */}
              {validation.recommendations.length > 1 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-medium text-gray-700">Recommendations</h4>
                  <ul className="space-y-1.5">
                    {validation.recommendations.slice(1).map((rec, index) => (
                      <li key={index} className="text-sm text-gray-600 flex items-start gap-2">
                        <span className="text-blue-500 mt-1">•</span>
                        <span className="flex-1">{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </ScrollArea>
        ) : (
          <div className="py-12 text-center text-gray-500">
            <AlertCircle className="h-12 w-12 mx-auto mb-3 text-gray-400" />
            <p className="text-sm">No validation data available</p>
          </div>
        )}

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>

          {hasBlockers ? (
            <Button variant="destructive" onClick={handleCancel}>
              Fix Issues
            </Button>
          ) : hasWarnings && !allowProceedOnWarning ? (
            <Button variant="secondary" onClick={handleProceed} disabled>
              {actionLabel}
            </Button>
          ) : (
            <Button
              onClick={handleProceed}
              disabled={!canProceed}
              className={cn(
                canProceed && !hasWarnings
                  ? 'bg-green-600 hover:bg-green-700'
                  : hasWarnings
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : ''
              )}
            >
              {hasWarnings ? `${actionLabel} Anyway` : actionLabel}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ============================================================================
// VALIDATION SECTION COMPONENT
// ============================================================================

interface ValidationSectionProps {
  title: string;
  subtitle: string;
  checks: ValidationCheck[];
  icon: React.ReactNode;
  color: 'red' | 'amber' | 'green';
  collapsed?: boolean;
}

function ValidationSection({
  title,
  subtitle,
  checks,
  icon,
  color,
  collapsed = false,
}: ValidationSectionProps) {
  const [isExpanded, setIsExpanded] = React.useState(!collapsed);

  const colorConfig = {
    red: {
      border: 'border-red-200',
      bg: 'bg-red-50',
      text: 'text-red-700',
      badge: 'bg-red-100 text-red-700',
    },
    amber: {
      border: 'border-amber-200',
      bg: 'bg-amber-50',
      text: 'text-amber-700',
      badge: 'bg-amber-100 text-amber-700',
    },
    green: {
      border: 'border-green-200',
      bg: 'bg-green-50',
      text: 'text-green-700',
      badge: 'bg-green-100 text-green-700',
    },
  };

  const config = colorConfig[color];

  return (
    <div className={cn('border-2 rounded-lg', config.border)}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={cn(
          'w-full flex items-center justify-between p-3',
          config.bg,
          'hover:opacity-90 transition-opacity'
        )}
      >
        <div className="flex items-center gap-3">
          {icon}
          <div className="text-left">
            <h4 className={cn('text-sm font-semibold', config.text)}>{title}</h4>
            <p className="text-xs text-gray-600">{subtitle}</p>
          </div>
        </div>
        <Badge className={config.badge}>{checks.length}</Badge>
      </button>

      {isExpanded && (
        <div className="p-3 space-y-2 border-t">
          {checks.map((check, index) => (
            <div key={index} className="space-y-1">
              <div className="flex items-start gap-2">
                <span className={cn('text-lg mt-0.5', config.text)}>•</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800">{check.message}</p>
                  {check.fix && (
                    <p className="text-xs text-gray-600 mt-1">
                      <span className="font-medium">Fix:</span> {check.fix}
                    </p>
                  )}
                  {check.check && (
                    <p className="text-xs text-gray-500 mt-1 font-mono">
                      Check: {check.check}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Import React for useState
import * as React from 'react';
