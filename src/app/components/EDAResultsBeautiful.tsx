import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import {
  AlertCircle,
  AlertTriangle,
  Info,
  Lightbulb,
  CheckCircle2,
  Copy,
  ChevronDown,
  ChevronUp,
  Brain,
  Zap,
  Target,
  Shield,
  TrendingUp,
  Database,
} from 'lucide-react';

interface EDAResultsProps {
  edaInsightsData: any;
  edaRecommendationsData: any;
  edaAskData: any;
  isDeepAIMode: boolean;
}

export function EDAResultsBeautiful({
  edaInsightsData,
  edaRecommendationsData,
  edaAskData,
  isDeepAIMode,
}: EDAResultsProps) {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [expandedInsights, setExpandedInsights] = useState<Set<number>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());

  // Group insights by category
  const groupedInsights = useMemo(() => {
    if (!edaInsightsData?.insights) return {};
    
    const groups: Record<string, any[]> = {};
    edaInsightsData.insights.forEach((insight: any) => {
      const category = insight.category || 'Other';
      if (!groups[category]) groups[category] = [];
      groups[category].push(insight);
    });
    return groups;
  }, [edaInsightsData]);

  // Initialize all categories as expanded on first load
  useMemo(() => {
    if (Object.keys(groupedInsights).length > 0 && expandedCategories.size === 0) {
      setExpandedCategories(new Set(Object.keys(groupedInsights)));
    }
  }, [groupedInsights]);

  // Filter insights by severity
  const filteredInsights = useMemo(() => {
    if (!edaInsightsData?.insights) return [];
    if (selectedFilter === 'all') return edaInsightsData.insights;
    return edaInsightsData.insights.filter((i: any) => i.severity === selectedFilter);
  }, [edaInsightsData, selectedFilter]);

  // Count by severity
  const counts = useMemo(() => {
    if (!edaInsightsData?.insights) return { critical: 0, warning: 0, info: 0, tip: 0, success: 0 };
    const c = { critical: 0, warning: 0, info: 0, tip: 0, success: 0 };
    edaInsightsData.insights.forEach((i: any) => {
      if (c.hasOwnProperty(i.severity)) {
        c[i.severity as keyof typeof c]++;
      }
    });
    return c;
  }, [edaInsightsData]);

  const toggleExpand = (idx: number) => {
    const newSet = new Set(expandedInsights);
    if (newSet.has(idx)) {
      newSet.delete(idx);
    } else {
      newSet.add(idx);
    }
    setExpandedInsights(newSet);
  };

  const toggleCategoryExpand = (category: string) => {
    const newSet = new Set(expandedCategories);
    if (newSet.has(category)) {
      newSet.delete(category);
    } else {
      newSet.add(category);
    }
    setExpandedCategories(newSet);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const severityConfig = {
    critical: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-300', badge: 'bg-red-100 text-red-800' },
    warning: { icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-300', badge: 'bg-amber-100 text-amber-800' },
    info: { icon: Info, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-300', badge: 'bg-blue-100 text-blue-800' },
    tip: { icon: Lightbulb, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-300', badge: 'bg-green-100 text-green-800' },
    success: { icon: CheckCircle2, color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-300', badge: 'bg-green-100 text-green-800' },
  };

  const categoryIcons: Record<string, any> = {
    'Feature Health': TrendingUp,
    'Data Quality': Database,
    'Target Variable': Target,
    'Data Leakage': Shield,
    'Feature Engineering': Lightbulb,
  };

  return (
    <div className="space-y-6">
      {/* AI Answer (if Deep AI mode) */}
      {edaAskData?.answer && (
        <Card className="border-2 border-purple-200 bg-purple-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Brain className="h-5 w-5 text-purple-600" />
                AI Expert Analysis
              </CardTitle>
              <Badge className="bg-purple-600 text-white">AI Enhanced</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none">
              <p className="whitespace-pre-wrap text-gray-800">{edaAskData.answer}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards + Filters - Combined Row */}
      <div className="space-y-4">
        {/* Top Row: Summary Cards */}
        <div className="grid grid-cols-4 gap-3">
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2 pt-3">
              <CardTitle className="text-xs font-medium text-gray-600 uppercase">Dataset</CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="text-2xl font-bold mb-0.5">
                {edaInsightsData?.context_summary?.rows || 0} × {edaInsightsData?.context_summary?.columns || 0}
              </div>
              <p className="text-xs text-gray-500">
                {edaInsightsData?.context_summary?.numeric_count || 0} numeric,{' '}
                {edaInsightsData?.context_summary?.categorical_count || 0} categorical
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2 pt-3">
              <CardTitle className="text-xs font-medium text-gray-600 uppercase">Quality</CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="text-2xl font-bold mb-0.5 text-green-600">
                {edaInsightsData?.context_summary?.quality_score || 0}/100
              </div>
              <p className="text-xs text-gray-500">
                {edaInsightsData?.context_summary?.completeness || 0}% complete
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2 pt-3">
              <CardTitle className="text-xs font-medium text-gray-600 uppercase">Readiness</CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="text-2xl font-bold mb-0.5 text-blue-600">
                {edaInsightsData?.context_summary?.data_readiness_score || 0}%
              </div>
              <p className="text-xs text-gray-500">
                {edaInsightsData?.context_summary?.readiness?.difficulty || 'unknown'} difficulty
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-2 pt-3">
              <CardTitle className="text-xs font-medium text-gray-600 uppercase">Insights</CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="text-2xl font-bold mb-0.5 text-purple-600">
                {edaInsightsData?.insights?.length || 0}
              </div>
              <p className="text-xs text-gray-500">
                {counts.critical} critical, {counts.warning} warnings
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row: Filters */}
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Filter:</span>
          <div className="flex flex-wrap gap-2">
            <Button
              variant={selectedFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedFilter('all')}
              className="h-8"
            >
              All ({edaInsightsData?.insights?.length || 0})
            </Button>
            {counts.warning > 0 && (
              <Button
                variant={selectedFilter === 'warning' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedFilter('warning')}
                className="h-8"
              >
                <AlertTriangle className="w-3 h-3 mr-1" />
                Warning ({counts.warning})
              </Button>
            )}
            {counts.info > 0 && (
              <Button
                variant={selectedFilter === 'info' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedFilter('info')}
                className="h-8"
              >
                <Info className="w-3 h-3 mr-1" />
                Info ({counts.info})
              </Button>
            )}
            {counts.tip > 0 && (
              <Button
                variant={selectedFilter === 'tip' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedFilter('tip')}
                className="h-8"
              >
                <Lightbulb className="w-3 h-3 mr-1" />
                Tips ({counts.tip})
              </Button>
            )}
            {counts.success > 0 && (
              <Button
                variant={selectedFilter === 'success' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedFilter('success')}
                className="h-8"
              >
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Good ({counts.success})
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* All Insights - Grouped by Category */}
      <div className="space-y-6">
        <h3 className="text-lg font-semibold">All Insights</h3>

        {Object.entries(groupedInsights).map(([category, insights]) => {
          const filteredCategoryInsights = selectedFilter === 'all' 
            ? insights 
            : insights.filter((i: any) => i.severity === selectedFilter);
          
          if (filteredCategoryInsights.length === 0) return null;

          const CategoryIcon = categoryIcons[category] || Info;
          const isCategoryExpanded = expandedCategories.has(category);

          return (
            <div key={category} className="space-y-2">
              {/* Category Header - Clickable to toggle */}
              <button
                onClick={() => toggleCategoryExpand(category)}
                className="flex items-center gap-2 pb-1.5 border-b w-full text-left hover:bg-gray-50 p-2 rounded transition-colors"
              >
                {isCategoryExpanded ? (
                  <ChevronUp className="w-4 h-4 text-gray-600" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-gray-600" />
                )}
                <CategoryIcon className="w-5 h-5 text-gray-600" />
                <h4 className="font-semibold text-gray-900">{category}</h4>
                <Badge variant="secondary">{filteredCategoryInsights.length}</Badge>
              </button>

              {/* Insights in this category */}
              {isCategoryExpanded && filteredCategoryInsights.map((insight: any, idx: number) => {
                const config = severityConfig[insight.severity as keyof typeof severityConfig] || severityConfig.info;
                const Icon = config.icon;
                const isExpanded = expandedInsights.has(idx);

                return (
                  <Card
                    key={idx}
                    className={`${config.border} ${config.bg} border-l-4 hover:shadow-md transition-shadow`}
                  >
                    <CardHeader className="pb-1 pt-3 px-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2 flex-1">
                          <Icon className={`w-4 h-4 mt-0.5 ${config.color} shrink-0`} />
                          <CardTitle className="text-sm font-semibold leading-tight">
                            {insight.title}
                          </CardTitle>
                        </div>
                        <Badge className={`${config.badge} shrink-0 text-xs px-2 py-0`} variant="outline">
                          {insight.severity}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-1.5 pt-0 px-4 pb-3">
                      {/* Message */}
                      <p className="text-sm text-gray-800 leading-snug">{insight.message}</p>

                      {/* Evidence */}
                      {insight.evidence && (
                        <div className="bg-white/70 p-2 rounded border border-gray-200">
                          <p className="text-xs font-semibold text-gray-600 mb-0.5">Evidence:</p>
                          <p className="text-xs text-gray-700 leading-tight">{insight.evidence}</p>
                        </div>
                      )}

                      {/* Expandable Action */}
                      {insight.action && (
                        <div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleExpand(idx)}
                            className="text-xs h-6 px-2 -ml-2 mt-0.5"
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp className="w-3 h-3 mr-1" />
                                Hide Recommended Action
                              </>
                            ) : (
                              <>
                                <ChevronDown className="w-3 h-3 mr-1" />
                                Show Recommended Action
                              </>
                            )}
                          </Button>

                          {isExpanded && (
                            <div className="mt-2 bg-blue-50 border border-blue-200 p-3 rounded">
                              <p className="text-xs font-semibold text-blue-900 mb-1 flex items-center gap-1">
                                <Lightbulb className="w-3 h-3" />
                                Recommended Action:
                              </p>
                              <p className="text-xs text-gray-800 leading-relaxed">{insight.action}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Metadata Footer */}
                      <div className="flex items-center gap-4 text-xs text-gray-600 pt-2 border-t">
                        {insight.impact && <span>Impact: <strong>{insight.impact}</strong></span>}
                        {insight.confidence !== undefined && <span>• Confidence: <strong>{Math.round(insight.confidence * 100)}%</strong></span>}
                        {insight.rule_id && <span>• Rule: <strong>{insight.rule_id}</strong></span>}
                      </div>

                      {/* Helpful? */}
                      <div className="flex items-center gap-2 pt-1">
                        <span className="text-xs text-gray-600">Helpful?</span>
                        <Button variant="ghost" size="sm" className="h-6 px-2 text-xs">
                          👍
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 px-2 text-xs">
                          👎
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Detected Patterns */}
      {edaInsightsData?.patterns && edaInsightsData.patterns.length > 0 && (
        <Card className="border-blue-300 bg-blue-50/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-blue-600" />
              Detected Patterns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {edaInsightsData.patterns.map((pattern: any, idx: number) => (
              <div key={idx} className="bg-white p-4 rounded-lg border border-blue-200">
                <h5 className="font-semibold text-sm mb-2">{pattern.title}</h5>
                <p className="text-sm text-gray-700 mb-2">{pattern.message}</p>
                {pattern.affected && (
                  <p className="text-xs text-gray-600 mb-2">
                    <strong>Affected:</strong> {pattern.affected}
                  </p>
                )}
                {pattern.action && (
                  <div className="mt-2 pt-2 border-t border-blue-200">
                    <p className="text-xs font-semibold text-gray-600 mb-1">Action:</p>
                    <p className="text-xs text-gray-700">{pattern.action}</p>
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Algorithm Recommendations */}
      {edaRecommendationsData?.algorithms && edaRecommendationsData.algorithms.length > 0 && (
        <Card className="border-purple-300 bg-purple-50/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Zap className="w-5 h-5 text-purple-600" />
              Algorithm Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {edaRecommendationsData.algorithms.map((algo: any, idx: number) => (
              <Card key={idx} className="bg-white">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <Badge className="bg-purple-600 text-white text-base px-3 py-1">
                        #{idx + 1}
                      </Badge>
                      <div>
                        <CardTitle className="text-base">{algo.algorithm || algo.name}</CardTitle>
                        {algo.strategy && (
                          <Badge variant="outline" className="mt-1">
                            {algo.strategy}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {algo.config && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(algo.config, null, 2))}
                        className="flex items-center gap-1"
                      >
                        <Copy className="w-3 h-3" />
                        Copy Config
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {algo.reason && (
                    <p className="text-sm text-gray-700">{algo.reason}</p>
                  )}
                  {algo.config && (
                    <div className="bg-gray-900 text-gray-100 p-3 rounded text-xs font-mono overflow-x-auto">
                      <pre>{JSON.stringify(algo.config, null, 2)}</pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Data Readiness Score */}
      {edaInsightsData?.context_summary?.readiness && (
        <Card className="border-green-300 bg-green-50/30">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Data Readiness Score: {edaInsightsData.context_summary.data_readiness_score}%
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Score Breakdown */}
            <div className="grid grid-cols-5 gap-3">
              {['completeness', 'quality', 'features', 'target', 'complexity'].map((key) => {
                const value = edaInsightsData.context_summary.readiness[key] || 0;
                const formattedValue = typeof value === 'number' ? Math.round(value) : value;
                
                return (
                  <div key={key} className="text-center">
                    <div className="text-2xl font-bold text-gray-900">
                      {formattedValue}%
                    </div>
                    <div className="text-xs text-gray-600 capitalize mt-1">{key}</div>
                    {key === 'complexity' && (
                      <div className="text-xs text-gray-500">(Lower is better)</div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Strengths */}
            {edaInsightsData.context_summary.readiness.strengths?.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-green-700 mb-2 flex items-center gap-1">
                  ✅ Strengths:
                </h4>
                <ul className="space-y-1">
                  {edaInsightsData.context_summary.readiness.strengths.map((strength: string, idx: number) => (
                    <li key={idx} className="text-sm text-gray-700">
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bottlenecks */}
            {edaInsightsData.context_summary.readiness.bottlenecks?.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-amber-700 mb-2 flex items-center gap-1">
                  ⚠️ Bottlenecks:
                </h4>
                <ul className="space-y-1">
                  {edaInsightsData.context_summary.readiness.bottlenecks.map((bottleneck: string, idx: number) => (
                    <li key={idx} className="text-sm text-gray-700">
                      {bottleneck}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Footer Meta */}
      <div className="flex items-center justify-between text-xs text-gray-500 pt-4 border-t">
        <div className="flex items-center gap-4">
          <span>⚡ Source: {isDeepAIMode ? 'rules + AI' : 'rules_only'}</span>
          <span>⏱️ {isDeepAIMode ? '~8s' : '<100ms'}</span>
          <span>💰 Cost: {isDeepAIMode ? '~$0.02' : '$0.00 (rules only)'}</span>
        </div>
      </div>
    </div>
  );
}