/**
 * EDA with Tree-Based Navigation
 * Left sidebar: Dataset tree + Search + Analysis buttons
 * Right panel: Results
 */

import { useState, useMemo } from 'react';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import {
  Search,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Folder,
  FolderOpen,
  Database,
  Zap,
  Brain,
  Sparkles,
  AlertCircle,
  AlertTriangle,
  Info,
  Lightbulb,
  CheckCircle2,
  Copy,
  Target,
  Shield,
  TrendingUp,
  MessageSquare,
} from 'lucide-react';
import { EDAResultsBeautiful } from './EDAResultsBeautiful';

interface EDAWithTreeNavProps {
  datasets: any[];
  selectedDataset: any | null;
  onDatasetSelect: (dataset: any) => void;
  edaInsightsData: any;
  edaRecommendationsData: any;
  edaAskData: any;
  isDeepAIMode: boolean;
  onRunRulesAnalysis: () => void;
  onRunDeepAI: (question?: string) => void;
  isLoadingInsights: boolean;
  isLoadingAsk: boolean;
  additionalContext?: string;
  onAdditionalContextChange?: (context: string) => void;
}

export function EDAWithTreeNav({
  datasets,
  selectedDataset,
  onDatasetSelect,
  edaInsightsData,
  edaRecommendationsData,
  edaAskData,
  isDeepAIMode,
  onRunRulesAnalysis,
  onRunDeepAI,
  isLoadingInsights,
  isLoadingAsk,
  additionalContext,
  onAdditionalContextChange,
}: EDAWithTreeNavProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['datasets']));
  const [aiQuestion, setAiQuestion] = useState('');

  // Filter datasets based on search
  const filteredDatasets = useMemo(() => {
    if (!searchQuery) return datasets;
    const query = searchQuery.toLowerCase();
    return datasets.filter(
      (d) =>
        d.name?.toLowerCase().includes(query) ||
        d.fileName?.toLowerCase().includes(query)
    );
  }, [datasets, searchQuery]);

  const toggleCategory = (category: string) => {
    const newSet = new Set(expandedCategories);
    if (newSet.has(category)) {
      newSet.delete(category);
    } else {
      newSet.add(category);
    }
    setExpandedCategories(newSet);
  };

  const handleAIChat = () => {
    if (aiQuestion.trim()) {
      onRunDeepAI(aiQuestion);
      setAiQuestion('');
    }
  };

  return (
    <div className="flex h-full">
      {/* LEFT SIDEBAR - Tree Navigation */}
      <div className="w-80 border-r bg-gray-50 flex flex-col h-full overflow-hidden">
        {/* Search Bar - Fixed at top */}
        <div className="p-4 border-b bg-white">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Search datasets..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Tree Navigation - Scrollable */}
        <div className="flex-1 overflow-y-auto">
          {/* Datasets Section */}
          <div className="py-2">
            <button
              onClick={() => toggleCategory('datasets')}
              className="flex items-center gap-2 w-full px-4 py-2 hover:bg-gray-100 transition-colors"
            >
              {expandedCategories.has('datasets') ? (
                <ChevronDown className="w-4 h-4 text-gray-600" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-600" />
              )}
              {expandedCategories.has('datasets') ? (
                <FolderOpen className="w-4 h-4 text-blue-600" />
              ) : (
                <Folder className="w-4 h-4 text-blue-600" />
              )}
              <span className="font-semibold text-sm">Datasets</span>
              <Badge variant="secondary" className="ml-auto text-xs">
                {datasets.length}
              </Badge>
            </button>

            {/* Dataset List */}
            {expandedCategories.has('datasets') && (
              <div className="ml-6 mt-1">
                {datasets.length === 0 ? (
                  <div className="px-4 py-2 text-xs text-gray-500">No datasets found</div>
                ) : (
                  datasets.map((dataset) => (
                    <button
                      key={dataset.id}
                      onClick={() => onDatasetSelect(dataset)}
                      className={`flex items-center gap-2 w-full px-4 py-2 hover:bg-gray-100 transition-colors rounded-md ${
                        selectedDataset?.id === dataset.id
                          ? 'bg-blue-50 border-l-2 border-blue-600'
                          : ''
                      }`}
                    >
                      <Database className="w-4 h-4 text-gray-600 shrink-0" />
                      <div className="flex-1 text-left min-w-0">
                        <div className="text-sm font-medium truncate">{dataset.name}</div>
                        {(dataset.rows || dataset.rowCount) && (
                          <div className="text-xs text-gray-500">
                            {dataset.rows || dataset.rowCount} × {dataset.columns || dataset.columnCount || 0}
                          </div>
                        )}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT PANEL - Results */}
      <div className="flex-1 flex flex-col overflow-hidden bg-white">
        {/* Header - Always Visible */}
        <div className="px-6 pt-6 pb-4 bg-white border-b">
          {selectedDataset ? (
            <>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1">
                  <h2 className="text-2xl font-bold mb-1">{selectedDataset.name}</h2>
                  <p className="text-sm text-gray-500">
                    Exploratory Data Analysis • AI-powered insights for your dataset
                  </p>
                </div>
                {isDeepAIMode && (
                  <Badge className="bg-purple-600 text-white gap-1 shrink-0">
                    <Sparkles className="w-3 h-3" />
                    Powered by Claude
                  </Badge>
                )}
              </div>
            </>
          ) : (
            <div className="mb-3">
              <h2 className="text-2xl font-bold mb-1">AI Insights</h2>
              <p className="text-sm text-gray-500">
                AI-powered analysis across your ML workflow
              </p>
            </div>
          )}

          {/* Action Buttons + Ask AI Input - Always visible but disabled when no dataset */}
          <div className="flex items-center gap-3 pt-3 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={onRunRulesAnalysis}
              disabled={!selectedDataset || isLoadingInsights}
              className="h-9"
            >
              <Zap className="w-4 h-4 mr-2" />
              Rules
            </Button>
            <span className="text-sm text-gray-400 font-medium">(OR)</span>
            <Button
              size="sm"
              onClick={() => onRunDeepAI()}
              disabled={!selectedDataset || isLoadingAsk}
              className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed h-9"
            >
              <Brain className="w-4 h-4 mr-2" />
              Search
            </Button>
            <div className="flex-1 flex items-center gap-2">
              <div className="relative flex-1">
                <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Ask AI a specific question..."
                  value={aiQuestion}
                  onChange={(e) => setAiQuestion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAIChat();
                  }}
                  disabled={!selectedDataset || isLoadingAsk}
                  className="pl-9 h-9"
                />
              </div>
              <Button
                size="sm"
                onClick={handleAIChat}
                disabled={!selectedDataset || !aiQuestion.trim() || isLoadingAsk}
                className="h-9 px-3"
              >
                <Sparkles className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
          {!selectedDataset ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Ready to Analyze
                </h3>
                <p className="text-sm text-gray-500 max-w-md mb-6">
                  Run Rules Analysis for instant insights, or use Deep AI Analysis for comprehensive
                  evaluation with actionable recommendations.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button
                    variant="outline"
                    onClick={onRunRulesAnalysis}
                    disabled={true}
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Rules Analysis
                  </Button>
                  <Button
                    onClick={() => onRunDeepAI()}
                    disabled={true}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    Deep AI Analysis
                  </Button>
                </div>
              </div>
            </div>
          ) : isLoadingInsights || isLoadingAsk ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-sm font-medium text-gray-900 mb-1">
                  {isLoadingAsk ? 'Claude is analyzing your data...' : 'Running analysis...'}
                </p>
                <p className="text-xs text-gray-500">
                  {isLoadingAsk ? 'This may take 8-10 seconds' : 'Please wait...'}
                </p>
              </div>
            </div>
          ) : edaInsightsData ? (
            <div className="h-full overflow-y-auto p-6">
              <EDAResultsBeautiful
                edaInsightsData={edaInsightsData}
                edaRecommendationsData={edaRecommendationsData}
                edaAskData={edaAskData}
                isDeepAIMode={isDeepAIMode}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-lg">
                <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Sparkles className="w-10 h-10 text-blue-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Ready to Analyze
                </h3>
                <p className="text-sm text-gray-500 mb-6">
                  Run Rules Analysis for instant insights, or use Deep AI Analysis for comprehensive
                  evaluation with actionable recommendations.
                </p>
                <div className="flex gap-3 justify-center">
                  <Button
                    variant="outline"
                    onClick={onRunRulesAnalysis}
                    disabled={isLoadingInsights}
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    Rules Analysis
                  </Button>
                  <Button
                    onClick={() => onRunDeepAI()}
                    disabled={isLoadingAsk}
                    className="bg-purple-600 hover:bg-purple-700"
                  >
                    <Brain className="w-4 h-4 mr-2" />
                    Deep AI Analysis
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}