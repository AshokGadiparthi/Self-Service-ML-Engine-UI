/**
 * AI Insights Sidebar Component
 * Contextual insights panel for any screen
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Separator } from '../ui/separator';
import {
  Sparkles,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Filter,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../ui/utils';
import { InsightsList } from './InsightCard';
import { ReadinessGauge } from './ReadinessGauge';
import { useInsights, useReadiness, useFeedback } from '../../../hooks/useAgent';
import type { ScreenType, LLMUsage, SeverityLevel } from '../../../services/agent/types';

interface AIInsightsSidebarProps {
  screen: ScreenType;
  dataset_id?: string;
  project_id?: string;
  model_id?: string;
  user_id?: string;
  use_llm?: LLMUsage;
  showReadiness?: boolean;
  className?: string;
}

export function AIInsightsSidebar({
  screen,
  dataset_id,
  project_id,
  model_id,
  user_id,
  use_llm = 'auto',
  showReadiness = false,
  className,
}: AIInsightsSidebarProps) {
  const [filterSeverity, setFilterSeverity] = useState<SeverityLevel | 'all'>('all');

  const {
    insights,
    patterns,
    recommendations,
    counts,
    contextSummary,
    advice,
    source,
    loading,
    error,
    refetch,
  } = useInsights({
    screen,
    dataset_id,
    project_id,
    model_id,
    user_id,
    use_llm,
    enabled: true,
    refetchOnMount: true,
  });

  const {
    score: readinessScore,
    components: readinessComponents,
    verdict: readinessVerdict,
    suggestions: readinessSuggestions,
    loading: readinessLoading,
    refetch: refetchReadiness,
  } = useReadiness(dataset_id, showReadiness);

  const { submitFeedback } = useFeedback();

  const handleFeedback = (ruleId: string, helpful: boolean) => {
    submitFeedback(ruleId, helpful, user_id, screen);
  };

  const handleRefresh = () => {
    refetch();
    if (showReadiness) {
      refetchReadiness();
    }
  };

  return (
    <Card className={cn('h-full flex flex-col', className)}>
      <CardHeader className="pb-3 bg-gradient-to-r from-purple-50 to-blue-50 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            AI Insights
          </CardTitle>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </Button>
        </div>

        {/* Context Summary */}
        {contextSummary && (
          <div className="flex items-center gap-2 text-xs text-gray-600 mt-2">
            <span>
              {contextSummary.rows.toLocaleString()} rows × {contextSummary.columns} columns
            </span>
            <span>•</span>
            <span className="capitalize">{screen}</span>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 space-y-4 overflow-hidden">
        {/* Readiness Gauge */}
        {showReadiness && dataset_id && (
          <ReadinessGauge
            data={
              readinessScore
                ? {
                    overall_score: readinessScore,
                    components: readinessComponents!,
                    verdict: readinessVerdict!,
                    suggestions: readinessSuggestions,
                  }
                : null
            }
            loading={readinessLoading}
            size="md"
            showDetails={true}
          />
        )}

        {/* Tabs */}
        <Tabs defaultValue="insights" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="insights" className="text-xs">
              <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
              Insights
              {counts.total > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">
                  {counts.total}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="patterns" className="text-xs">
              <TrendingUp className="h-3.5 w-3.5 mr-1.5" />
              Patterns
              {counts.patterns > 0 && (
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 text-xs">
                  {counts.patterns}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="tips" className="text-xs">
              <Lightbulb className="h-3.5 w-3.5 mr-1.5" />
              Tips
            </TabsTrigger>
          </TabsList>

          {/* Insights Tab */}
          <TabsContent value="insights" className="flex-1 mt-4 min-h-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full space-y-3">
                <Loader2 className="h-10 w-10 animate-spin text-purple-600" />
                <p className="text-sm text-gray-600">Analyzing...</p>
                <p className="text-xs text-gray-500">
                  {source === 'anthropic' ? 'Using Claude AI' : 'Using rules engine'}
                </p>
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-full space-y-3 text-center">
                <AlertTriangle className="h-10 w-10 text-red-500" />
                <div>
                  <p className="text-sm text-gray-700 font-medium">Failed to load insights</p>
                  <p className="text-xs text-gray-500 mt-1">
                    The AI agent may be offline
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={handleRefresh}>
                  Try Again
                </Button>
              </div>
            ) : (
              <ScrollArea className="h-full pr-3">
                <div className="space-y-3">
                  {/* Severity Filter */}
                  {insights.length > 0 && (
                    <div className="flex items-center gap-2 pb-2">
                      <Filter className="h-4 w-4 text-gray-500" />
                      <div className="flex flex-wrap gap-1.5">
                        <FilterButton
                          active={filterSeverity === 'all'}
                          count={counts.total}
                          label="All"
                          onClick={() => setFilterSeverity('all')}
                        />
                        <FilterButton
                          active={filterSeverity === 'critical'}
                          count={counts.critical}
                          label="Critical"
                          color="red"
                          onClick={() => setFilterSeverity('critical')}
                        />
                        <FilterButton
                          active={filterSeverity === 'warning'}
                          count={counts.warning}
                          label="Warnings"
                          color="amber"
                          onClick={() => setFilterSeverity('warning')}
                        />
                      </div>
                    </div>
                  )}

                  {/* Insights List */}
                  <InsightsList
                    insights={insights}
                    onFeedback={handleFeedback}
                    filterSeverity={filterSeverity}
                    showEmpty={true}
                    maxHeight="none"
                  />
                </div>
              </ScrollArea>
            )}
          </TabsContent>

          {/* Patterns Tab */}
          <TabsContent value="patterns" className="flex-1 mt-4 min-h-0">
            <ScrollArea className="h-full pr-3">
              {patterns.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-3">
                  <TrendingUp className="h-10 w-10 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-600">No patterns detected</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Patterns will appear here once analysis is complete
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {patterns.map((pattern, index) => (
                    <Card key={index} className="border-l-4 border-l-blue-500">
                      <CardContent className="p-3">
                        <div className="flex items-start gap-2 mb-2">
                          <TrendingUp className="h-4 w-4 text-blue-600 mt-0.5" />
                          <div className="flex-1">
                            <p className="text-sm font-semibold text-gray-800 mb-1">
                              {pattern.pattern.replace(/_/g, ' ')}
                            </p>
                            <p className="text-xs text-gray-600 mb-2">
                              {pattern.description}
                            </p>
                          </div>
                        </div>

                        {pattern.affected_features.length > 0 && (
                          <div className="mb-2">
                            <p className="text-xs text-gray-600 mb-1">Affected features:</p>
                            <div className="flex flex-wrap gap-1">
                              {pattern.affected_features.slice(0, 5).map((feature, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">
                                  {feature}
                                </Badge>
                              ))}
                              {pattern.affected_features.length > 5 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{pattern.affected_features.length - 5} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="bg-blue-50 rounded-md p-2 border border-blue-200">
                          <p className="text-xs text-gray-700">
                            <span className="font-medium">Recommendation:</span>{' '}
                            {pattern.recommendation}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          {/* Tips Tab */}
          <TabsContent value="tips" className="flex-1 mt-4 min-h-0">
            <ScrollArea className="h-full pr-3">
              {recommendations && (
                <div className="space-y-4">
                  {/* Feature Selection */}
                  {recommendations.feature_selection && (
                    <RecommendationSection
                      title="Feature Selection"
                      icon={<Filter className="h-4 w-4" />}
                      items={[
                        `Total features: ${recommendations.feature_selection.total_features}`,
                        `Recommended max: ${recommendations.feature_selection.recommended_max}`,
                        recommendations.feature_selection.to_drop.length > 0 &&
                          `Drop ${recommendations.feature_selection.to_drop.length} features`,
                        recommendations.feature_selection.to_transform.length > 0 &&
                          `Transform ${recommendations.feature_selection.to_transform.length} features`,
                      ].filter(Boolean) as string[]}
                    />
                  )}

                  {/* Imputation */}
                  {recommendations.imputation && (
                    <RecommendationSection
                      title="Data Imputation"
                      icon={<AlertTriangle className="h-4 w-4" />}
                      items={[
                        `${recommendations.imputation.total_columns_affected} columns affected`,
                        recommendations.imputation.columns_to_drop.length > 0 &&
                          `Drop ${recommendations.imputation.columns_to_drop.length} columns with high missing rate`,
                        `Strategy: ${recommendations.imputation.overall_mechanism}`,
                      ].filter(Boolean) as string[]}
                    />
                  )}

                  {/* Knowledge Base */}
                  {recommendations.knowledge_base && (
                    <Card>
                      <CardContent className="p-3 space-y-2">
                        <div className="flex items-center gap-2 mb-2">
                          <Lightbulb className="h-4 w-4 text-yellow-600" />
                          <p className="text-sm font-semibold">Knowledge Base</p>
                        </div>
                        <p className="text-xs text-gray-600 mb-2">
                          {recommendations.knowledge_base.focus}
                        </p>

                        {recommendations.knowledge_base.key_questions.length > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-700 mb-1">
                              Key Questions:
                            </p>
                            <ul className="space-y-1">
                              {recommendations.knowledge_base.key_questions.map((q, i) => (
                                <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                                  <ChevronRight className="h-3 w-3 text-blue-500 mt-0.5 shrink-0" />
                                  <span>{q}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  )}

                  {/* AI Summary */}
                  {advice && (
                    <Card className="border-purple-200 bg-purple-50/30">
                      <CardContent className="p-3">
                        <div className="flex items-center gap-2 mb-2">
                          <Sparkles className="h-4 w-4 text-purple-600" />
                          <p className="text-sm font-semibold text-purple-900">AI Summary</p>
                        </div>
                        <div className="prose prose-xs max-w-none">
                          {advice.split('\n').map((line, index) => {
                            if (line.startsWith('###')) {
                              return (
                                <h4 key={index} className="text-xs font-semibold text-gray-900 mb-1">
                                  {line.replace('###', '').trim()}
                                </h4>
                              );
                            }
                            if (line.trim()) {
                              return (
                                <p key={index} className="text-xs text-gray-700 mb-1">
                                  {line}
                                </p>
                              );
                            }
                            return null;
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>

        {/* Source Badge */}
        {source && (
          <div className="pt-2 border-t">
            <Badge variant="outline" className="text-xs w-full justify-center">
              {source === 'anthropic' ? '🧠 Powered by Claude AI' : '⚡ Rules Engine'}
            </Badge>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

interface FilterButtonProps {
  active: boolean;
  count: number;
  label: string;
  color?: 'red' | 'amber';
  onClick: () => void;
}

function FilterButton({ active, count, label, color, onClick }: FilterButtonProps) {
  const colorClass = color === 'red' ? 'text-red-600' : color === 'amber' ? 'text-amber-600' : 'text-gray-700';

  return (
    <Button
      variant={active ? 'default' : 'outline'}
      size="sm"
      onClick={onClick}
      className={cn(
        'h-7 text-xs',
        active && 'bg-purple-600 hover:bg-purple-700',
        !active && colorClass
      )}
    >
      {label}
      {count > 0 && (
        <Badge variant={active ? 'secondary' : 'outline'} className="ml-1.5 h-4 px-1 text-xs">
          {count}
        </Badge>
      )}
    </Button>
  );
}

interface RecommendationSectionProps {
  title: string;
  icon: React.ReactNode;
  items: string[];
}

function RecommendationSection({ title, icon, items }: RecommendationSectionProps) {
  return (
    <Card>
      <CardContent className="p-3">
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <p className="text-sm font-semibold">{title}</p>
        </div>
        <ul className="space-y-1">
          {items.map((item, index) => (
            <li key={index} className="text-xs text-gray-600 flex items-start gap-1.5">
              <CheckCircle2 className="h-3 w-3 text-green-500 mt-0.5 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
