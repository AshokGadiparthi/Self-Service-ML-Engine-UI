/**
 * Insight Card Component
 * Displays AI-generated insights with severity-based styling
 */

import { useState } from 'react';
import { Card, CardContent } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ThumbsUp, ThumbsDown, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import { cn } from '../ui/utils';
import type { Insight, SeverityLevel } from '../../../services/agent/types';
import { SEVERITY_CONFIG } from '../../../services/agent/types';

interface InsightCardProps {
  insight: Insight;
  onFeedback?: (ruleId: string, helpful: boolean) => void;
  defaultExpanded?: boolean;
  showFeedback?: boolean;
  className?: string;
}

export function InsightCard({
  insight,
  onFeedback,
  defaultExpanded = true,
  showFeedback = true,
  className,
}: InsightCardProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [feedbackGiven, setFeedbackGiven] = useState<boolean | null>(null);

  const severityConfig = SEVERITY_CONFIG[insight.severity];

  const handleFeedback = (helpful: boolean) => {
    if (insight.rule_id && onFeedback) {
      onFeedback(insight.rule_id, helpful);
      setFeedbackGiven(helpful);
    }
  };

  const getBorderColor = () => {
    switch (insight.severity) {
      case 'critical':
        return 'border-l-red-500';
      case 'warning':
        return 'border-l-amber-500';
      case 'tip':
        return 'border-l-blue-500';
      case 'success':
        return 'border-l-green-500';
      default:
        return 'border-l-gray-500';
    }
  };

  const getBackgroundColor = () => {
    switch (insight.severity) {
      case 'critical':
        return 'bg-red-50/50';
      case 'warning':
        return 'bg-amber-50/50';
      case 'tip':
        return 'bg-blue-50/50';
      case 'success':
        return 'bg-green-50/50';
      default:
        return 'bg-gray-50/50';
    }
  };

  return (
    <Card
      className={cn(
        'border-l-4 transition-all hover:shadow-md',
        getBorderColor(),
        getBackgroundColor(),
        className
      )}
    >
      <CardContent className="p-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-start gap-2 flex-1">
            <span className="text-xl mt-0.5">{severityConfig.icon}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-sm leading-tight">
                  {insight.title}
                </h4>
                <Badge
                  variant="outline"
                  className="text-xs"
                  style={{ borderColor: severityConfig.color, color: severityConfig.color }}
                >
                  {severityConfig.label}
                </Badge>
              </div>
              <p className="text-sm text-gray-700 leading-relaxed">
                {insight.message}
              </p>
            </div>
          </div>

          {/* Expand/Collapse Button */}
          {(insight.action || insight.evidence || insight.tags) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-6 w-6 p-0 shrink-0"
            >
              {isExpanded ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="mt-3 space-y-2 pl-7">
            {/* Action */}
            {insight.action && (
              <div className="bg-white/80 rounded-md p-2.5 border border-gray-200">
                <div className="flex items-start gap-2">
                  <span className="text-base">💊</span>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-700 mb-1">Recommended Action</p>
                    <p className="text-xs text-gray-600 leading-relaxed">
                      {insight.action}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Evidence */}
            {insight.evidence && (
              <div className="bg-white/80 rounded-md p-2.5 border border-gray-200">
                <div className="flex items-start gap-2">
                  <span className="text-base">📊</span>
                  <div className="flex-1">
                    <p className="text-xs font-medium text-gray-700 mb-1">Evidence</p>
                    <p className="text-xs text-gray-600 font-mono leading-relaxed">
                      {insight.evidence}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Metrics */}
            {insight.metric_key && insight.metric_value !== null && (
              <div className="flex items-center gap-2 text-xs">
                <Badge variant="secondary" className="text-xs">
                  {insight.metric_key}: {insight.metric_value.toFixed(2)}
                </Badge>
                {insight.impact && (
                  <Badge
                    variant="outline"
                    className={cn(
                      'text-xs',
                      insight.impact === 'high' && 'border-red-500 text-red-700',
                      insight.impact === 'medium' && 'border-amber-500 text-amber-700',
                      insight.impact === 'low' && 'border-blue-500 text-blue-700'
                    )}
                  >
                    Impact: {insight.impact}
                  </Badge>
                )}
                {insight.confidence && (
                  <Badge variant="outline" className="text-xs">
                    Confidence: {(insight.confidence * 100).toFixed(0)}%
                  </Badge>
                )}
              </div>
            )}

            {/* Tags */}
            {insight.tags && insight.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {insight.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer with Feedback */}
        {showFeedback && insight.rule_id && (
          <div className="mt-3 pt-3 border-t border-gray-200 flex items-center justify-between pl-7">
            <p className="text-xs text-gray-500">
              {insight.category && `${insight.category} • `}
              {insight.rule_id}
            </p>

            {feedbackGiven === null ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleFeedback(true)}
                  className="h-7 px-2 text-xs hover:bg-green-50 hover:text-green-700"
                >
                  <ThumbsUp className="h-3.5 w-3.5 mr-1" />
                  Helpful
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleFeedback(false)}
                  className="h-7 px-2 text-xs hover:bg-red-50 hover:text-red-700"
                >
                  <ThumbsDown className="h-3.5 w-3.5 mr-1" />
                  Not helpful
                </Button>
              </div>
            ) : (
              <p className="text-xs text-gray-500">
                Thanks for your feedback! {feedbackGiven ? '👍' : '👎'}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// INSIGHTS LIST COMPONENT
// ============================================================================

interface InsightsListProps {
  insights: Insight[];
  onFeedback?: (ruleId: string, helpful: boolean) => void;
  filterSeverity?: SeverityLevel | 'all';
  showEmpty?: boolean;
  maxHeight?: string;
  className?: string;
}

export function InsightsList({
  insights,
  onFeedback,
  filterSeverity = 'all',
  showEmpty = true,
  maxHeight = '600px',
  className,
}: InsightsListProps) {
  const filteredInsights =
    filterSeverity === 'all'
      ? insights
      : insights.filter((i) => i.severity === filterSeverity);

  const groupedBySeverity = {
    critical: filteredInsights.filter((i) => i.severity === 'critical'),
    warning: filteredInsights.filter((i) => i.severity === 'warning'),
    tip: filteredInsights.filter((i) => i.severity === 'tip'),
    success: filteredInsights.filter((i) => i.severity === 'success'),
  };

  if (filteredInsights.length === 0 && !showEmpty) {
    return null;
  }

  if (filteredInsights.length === 0 && showEmpty) {
    return (
      <Card className={cn('border-dashed', className)}>
        <CardContent className="p-8 text-center">
          <Sparkles className="h-12 w-12 mx-auto mb-3 text-gray-400" />
          <p className="text-sm text-gray-600 mb-1">No insights available</p>
          <p className="text-xs text-gray-500">
            AI insights will appear here once analysis is complete
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-3', className)} style={{ maxHeight, overflowY: 'auto' }}>
      {/* Critical First */}
      {groupedBySeverity.critical.map((insight, index) => (
        <InsightCard
          key={`critical-${index}`}
          insight={insight}
          onFeedback={onFeedback}
          defaultExpanded={true}
        />
      ))}

      {/* Warnings */}
      {groupedBySeverity.warning.map((insight, index) => (
        <InsightCard
          key={`warning-${index}`}
          insight={insight}
          onFeedback={onFeedback}
          defaultExpanded={false}
        />
      ))}

      {/* Tips */}
      {groupedBySeverity.tip.map((insight, index) => (
        <InsightCard
          key={`tip-${index}`}
          insight={insight}
          onFeedback={onFeedback}
          defaultExpanded={false}
        />
      ))}

      {/* Success (collapsed by default) */}
      {groupedBySeverity.success.map((insight, index) => (
        <InsightCard
          key={`success-${index}`}
          insight={insight}
          onFeedback={onFeedback}
          defaultExpanded={false}
        />
      ))}
    </div>
  );
}
