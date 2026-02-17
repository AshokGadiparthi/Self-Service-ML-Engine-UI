/**
 * Readiness Gauge Component
 * Displays data readiness score with circular gauge visualization
 */

import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { Gauge, Info, TrendingUp, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '../ui/utils';
import type { ReadinessResponse } from '../../../services/agent/types';

interface ReadinessGaugeProps {
  data: ReadinessResponse | null;
  loading?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showDetails?: boolean;
  className?: string;
}

export function ReadinessGauge({
  data,
  loading = false,
  size = 'md',
  showDetails = true,
  className,
}: ReadinessGaugeProps) {
  const score = data?.overall_score ?? 0;

  const getScoreColor = (score: number) => {
    if (score >= 80) return { color: 'text-green-600', bg: 'bg-green-500', ring: 'ring-green-500' };
    if (score >= 60) return { color: 'text-blue-600', bg: 'bg-blue-500', ring: 'ring-blue-500' };
    if (score >= 40) return { color: 'text-amber-600', bg: 'bg-amber-500', ring: 'ring-amber-500' };
    return { color: 'text-red-600', bg: 'bg-red-500', ring: 'ring-red-500' };
  };

  const getScoreIcon = (score: number) => {
    if (score >= 80) return <CheckCircle2 className="h-5 w-5 text-green-600" />;
    if (score >= 60) return <TrendingUp className="h-5 w-5 text-blue-600" />;
    if (score >= 40) return <AlertTriangle className="h-5 w-5 text-amber-600" />;
    return <AlertTriangle className="h-5 w-5 text-red-600" />;
  };

  const scoreColors = getScoreColor(score);

  const sizeConfig = {
    sm: { gauge: 80, stroke: 6, text: 'text-xl', label: 'text-xs' },
    md: { gauge: 120, stroke: 8, text: 'text-3xl', label: 'text-sm' },
    lg: { gauge: 160, stroke: 10, text: 'text-4xl', label: 'text-base' },
  };

  const config = sizeConfig[size];

  // SVG circle parameters
  const radius = (config.gauge - config.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  if (loading) {
    return (
      <Card className={cn('animate-pulse', className)}>
        <CardHeader className="pb-3">
          <div className="h-5 bg-gray-200 rounded w-32"></div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center">
            <div
              className="rounded-full bg-gray-200"
              style={{ width: config.gauge, height: config.gauge }}
            ></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Gauge className="h-4 w-4" />
            Data Readiness
          </CardTitle>
          {data && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <Info className="h-4 w-4 text-gray-400" />
                </TooltipTrigger>
                <TooltipContent side="left" className="max-w-xs">
                  <p className="text-xs">
                    Readiness score measures how prepared your data is for training.
                    Factors include completeness, quality, feature count, and row count.
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Circular Gauge */}
        <div className="flex items-center justify-center">
          <div className="relative" style={{ width: config.gauge, height: config.gauge }}>
            {/* Background Circle */}
            <svg className="transform -rotate-90" width={config.gauge} height={config.gauge}>
              <circle
                cx={config.gauge / 2}
                cy={config.gauge / 2}
                r={radius}
                stroke="currentColor"
                strokeWidth={config.stroke}
                fill="none"
                className="text-gray-200"
              />
              {/* Progress Circle */}
              <circle
                cx={config.gauge / 2}
                cy={config.gauge / 2}
                r={radius}
                stroke="currentColor"
                strokeWidth={config.stroke}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                strokeLinecap="round"
                className={cn('transition-all duration-1000 ease-out', scoreColors.color)}
              />
            </svg>

            {/* Center Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {getScoreIcon(score)}
              <p className={cn('font-bold', scoreColors.color, config.text)}>
                {score.toFixed(0)}
              </p>
              <p className={cn('text-gray-600 font-medium', config.label)}>
                Score
              </p>
            </div>
          </div>
        </div>

        {/* Verdict */}
        {data?.verdict && (
          <div className="text-center">
            <Badge
              variant="outline"
              className={cn('text-xs font-medium', scoreColors.color)}
            >
              {data.verdict}
            </Badge>
          </div>
        )}

        {/* Component Breakdown */}
        {showDetails && data?.components && (
          <div className="space-y-2 pt-2 border-t">
            <p className="text-xs font-medium text-gray-700 mb-2">Score Breakdown</p>
            
            {Object.entries(data.components).map(([key, component]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger className="flex items-center gap-1">
                        <span className="text-gray-600 capitalize">
                          {key.replace(/_/g, ' ')}
                        </span>
                        <Info className="h-3 w-3 text-gray-400" />
                      </TooltipTrigger>
                      <TooltipContent side="right" className="max-w-xs">
                        <p className="text-xs">{component.detail}</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  <span className="font-medium text-gray-700">
                    {component.score.toFixed(0)}
                  </span>
                </div>
                <Progress
                  value={component.score}
                  className={cn('h-1.5', scoreColors.bg)}
                />
              </div>
            ))}
          </div>
        )}

        {/* Suggestions */}
        {showDetails && data?.suggestions && data.suggestions.length > 0 && (
          <div className="space-y-2 pt-2 border-t">
            <p className="text-xs font-medium text-gray-700">Suggestions</p>
            <ul className="space-y-1">
              {data.suggestions.map((suggestion, index) => (
                <li key={index} className="text-xs text-gray-600 flex items-start gap-2">
                  <span className="text-amber-500 mt-0.5">•</span>
                  <span className="flex-1">{suggestion}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// COMPACT READINESS BADGE
// ============================================================================

interface ReadinessBadgeProps {
  score: number;
  verdict?: string;
  size?: 'sm' | 'md';
  showLabel?: boolean;
  className?: string;
}

export function ReadinessBadge({
  score,
  verdict,
  size = 'md',
  showLabel = true,
  className,
}: ReadinessBadgeProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'bg-green-100 text-green-700 border-green-300';
    if (score >= 60) return 'bg-blue-100 text-blue-700 border-blue-300';
    if (score >= 40) return 'bg-amber-100 text-amber-700 border-amber-300';
    return 'bg-red-100 text-red-700 border-red-300';
  };

  const sizeClass = size === 'sm' ? 'text-xs px-2 py-1' : 'text-sm px-3 py-1.5';

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full border font-medium',
        getScoreColor(score),
        sizeClass,
        className
      )}
    >
      <Gauge className={size === 'sm' ? 'h-3 w-3' : 'h-4 w-4'} />
      <span>{score.toFixed(0)}%</span>
      {showLabel && verdict && (
        <>
          <span className="opacity-50">•</span>
          <span>{verdict}</span>
        </>
      )}
    </div>
  );
}
