/**
 * AI Insights Dashboard - EDA Tab (Improved UX)
 * Backend: http://192.168.1.147:8001
 * Priority P0-P2 improvements implemented
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Separator } from './ui/separator';
import {
  Sparkles,
  AlertTriangle,
  Info,
  Lightbulb,
  Brain,
  Database,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Send,
  CheckCircle2,
  TrendingUp,
  Zap,
  Target,
  Activity,
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { useDatasets } from '@/hooks/useDatasets';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from './ui/select';
import { toast } from 'sonner';
import { cn } from './ui/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './ui/collapsible';
import { collectionService } from '@/services';
import type { DatasetCollection } from '@/types/datasetCollection';

const API_BASE = 'http://192.168.1.147:8001/api/v1/agent';

// ============================================================================
// SMART QUESTION GENERATOR
// When user clicks "Deep AI" without typing context, generate a useful question
// ============================================================================

function generateSmartQuestion(
  screen: string,
  insightsData: any,
  datasetName: string
): string {
  const critical = insightsData?.counts?.critical || 0;
  const warning = insightsData?.counts?.warning || 0;
  const total = insightsData?.counts?.total || 0;

  // Extract top categories from insights for context
  const categories = [...new Set(
    (insightsData?.insights || []).map((i: any) => i.category)
  )].slice(0, 3).join(', ');

  // Extract rule IDs for Claude to reference
  const ruleIds = (insightsData?.insights || [])
    .map((i: any) => i.rule_id)
    .filter(Boolean)
    .slice(0, 6);

  let baseQuestion = '';
  
  if (screen === 'eda') {
    if (critical > 0) {
      baseQuestion = `I have ${critical} critical issues (${categories}) in my ${datasetName} dataset. Prioritize them and give me a step-by-step fix plan with expected impact on model performance.`;
    } else if (warning > 2) {
      baseQuestion = `My ${datasetName} dataset has ${warning} warnings across ${categories}. Which ones will hurt model performance the most? What should I fix vs safely ignore?`;
    } else {
      baseQuestion = `Analyze my ${datasetName} dataset (${total} findings across ${categories}). What's the fastest path to a production-ready model? Give me timeline estimates and expected accuracy range.`;
    }
  } else {
    baseQuestion = `Provide a comprehensive analysis of my ${datasetName} data. Highlight the most important findings and recommended next steps.`;
  }

  // Add structured output request for priority ranking, connections, and gaps
  // NOTE: Send ONLY structure, not example content - let Claude actually think!
  const structuredRequest = `

Then provide these three sections:

**PRIORITY_ORDER**: Re-rank these rule insights (${ruleIds.join(', ')}) by actual impact on model performance for THIS specific dataset. Which rules matter most? Which can wait? Use format: "1. [Rule-ID]: [Why this matters most for this data]"

**CONNECTIONS**: Which of these rules are related and should be addressed together? Look for dependencies, conflicts, or synergies. Format: "• [Rule-ID] + [Rule-ID]: [Why together is better]"

**GAPS**: What important issues did the rule-based system miss for this specific dataset? Think about statistical properties, domain considerations, or ML best practices that rules can't detect. Format as bullet points.`;

  return baseQuestion + structuredRequest;
}

// ============================================================================
// PARSE AI STRUCTURED RESPONSE
// Extract priority order, connections, and gaps from Claude's answer
// ============================================================================

interface ParsedAIResponse {
  narrative: string;
  priorityOrder: Array<{ ruleId: string; reason: string }>;
  connections: Array<{ rules: string[]; reason: string }>;
  gaps: string[];
}

function parseAIResponse(answer: string): ParsedAIResponse {
  const result: ParsedAIResponse = {
    narrative: '',
    priorityOrder: [],
    connections: [],
    gaps: [],
  };

  // Split by section markers (look for the horizontal line separator too)
  const priorityMatch = answer.match(/\*\*PRIORITY_ORDER\*\*:?\s*\n([\s\S]*?)(?=\*\*CONNECTIONS\*\*|\*\*GAPS\*\*|$)/i);
  const connectionsMatch = answer.match(/\*\*CONNECTIONS\*\*:?\s*\n([\s\S]*?)(?=\*\*GAPS\*\*|$)/i);
  const gapsMatch = answer.match(/\*\*GAPS\*\*:?\s*\n([\s\S]*?)(?=\n---|\n\*\*|$)/i);

  // Extract narrative (everything before PRIORITY_ORDER or before the first ---)
  const narrativeSplit = answer.split(/\n---\n|\*\*PRIORITY_ORDER\*\*/i);
  if (narrativeSplit[0]) {
    result.narrative = narrativeSplit[0].trim();
  }

  // Parse PRIORITY_ORDER - More flexible parsing
  if (priorityMatch) {
    const section = priorityMatch[1].trim();
    const lines = section.split('\n').filter(line => line.trim());
    
    lines.forEach(line => {
      // Match patterns like:
      // 1. FE-008: Reason
      // 1. [FE-008]: Reason
      // 1. FE-008 - Reason
      const match = line.match(/^\d+\.\s*\[?([A-Z]+-\d+)\]?[\s:–-]+(.+)/i);
      if (match) {
        result.priorityOrder.push({ 
          ruleId: match[1].trim(), 
          reason: match[2].trim() 
        });
      }
    });
  }

  // Parse CONNECTIONS - More flexible parsing
  if (connectionsMatch) {
    const section = connectionsMatch[1].trim();
    const lines = section.split('\n').filter(line => line.trim());
    
    lines.forEach(line => {
      // Match patterns like:
      // • FE-008 + FE-002: Reason
      // - FE-008 + FE-002: Reason
      // * [FE-008] + [FE-002]: Reason
      const match = line.match(/^[•\-*]\s*\[?([A-Z]+-\d+)\]?\s*\+\s*\[?([A-Z]+-\d+)\]?[\s:–-]+(.+)/i);
      if (match) {
        result.connections.push({ 
          rules: [match[1].trim(), match[2].trim()], 
          reason: match[3].trim() 
        });
      }
    });
  }

  // Parse GAPS - Most flexible (just bullet points)
  if (gapsMatch) {
    const section = gapsMatch[1].trim();
    const lines = section.split('\n').filter(line => line.trim());
    
    lines.forEach(line => {
      // Match any bullet point
      const match = line.match(/^[•\-*]\s*\*?\*?(.+)/);
      if (match) {
        const gap = match[1].trim();
        // Remove any markdown bold markers
        const cleaned = gap.replace(/\*\*/g, '');
        result.gaps.push(cleaned);
      }
    });
  }

  return result;
}

// Severity configuration with proper icons and colors
const SEVERITY_CONFIG = {
  critical: {
    icon: AlertTriangle,
    emoji: '🔴',
    borderColor: 'border-red-200',
    bgColor: 'bg-red-50',
    iconColor: 'text-red-600',
    textColor: 'text-red-900',
    badgeClass: 'bg-red-600 text-white',
    filterClass: 'bg-red-600 hover:bg-red-700',
  },
  warning: {
    icon: AlertTriangle,
    emoji: '⚠️',
    borderColor: 'border-amber-200',
    bgColor: 'bg-amber-50',
    iconColor: 'text-amber-600',
    textColor: 'text-amber-900',
    badgeClass: 'bg-amber-600 text-white',
    filterClass: 'bg-amber-600 hover:bg-amber-700',
  },
  info: {
    icon: Info,
    emoji: 'ℹ️',
    borderColor: 'border-blue-200',
    bgColor: 'bg-blue-50',
    iconColor: 'text-blue-600',
    textColor: 'text-blue-900',
    badgeClass: 'bg-blue-600 text-white',
    filterClass: 'bg-blue-600 hover:bg-blue-700',
  },
  tip: {
    icon: Lightbulb,
    emoji: '💡',
    borderColor: 'border-purple-200',
    bgColor: 'bg-purple-50',
    iconColor: 'text-purple-600',
    textColor: 'text-purple-900',
    badgeClass: 'bg-purple-600 text-white',
    filterClass: 'bg-purple-600 hover:bg-purple-700',
  },
  success: {
    icon: CheckCircle2,
    emoji: '✅',
    borderColor: 'border-green-200',
    bgColor: 'bg-green-50',
    iconColor: 'text-green-600',
    textColor: 'text-green-900',
    badgeClass: 'bg-green-600 text-white',
    filterClass: 'bg-green-600 hover:bg-green-700',
  },
};

export function AIInsightsDashboard() {
  const { currentProject } = useProject();
  const { datasets } = useDatasets(currentProject?.id);
  
  const [selectedDataset, setSelectedDataset] = useState<string>('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingAsk, setLoadingAsk] = useState(false);
  
  // API Response States
  const [insightsData, setInsightsData] = useState<any>(null);
  const [recommendationsData, setRecommendationsData] = useState<any>(null);
  const [readinessData, setReadinessData] = useState<any>(null);
  const [askData, setAskData] = useState<any>(null);
  const [askTiming, setAskTiming] = useState<number>(0); // Track AI call duration
  
  // UI States
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [hasAnalyzed, setHasAnalyzed] = useState(false);
  const [isDeepAIMode, setIsDeepAIMode] = useState(false);

  // Multi-Table Collections State (for merged datasets)
  const [multiTableCollections, setMultiTableCollections] = useState<DatasetCollection[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);

  // Fetch multi-table collections
  useEffect(() => {
    const fetchCollections = async () => {
      if (currentProject?.id) {
        setCollectionsLoading(true);
        try {
          const collections = await collectionService.list(currentProject.id);
          console.log('📦 AI Insights: Loaded collections:', collections);
          setMultiTableCollections(collections);
        } catch (error) {
          console.error('❌ Failed to fetch collections:', error);
          // Don't show error toast, just fail silently
        } finally {
          setCollectionsLoading(false);
        }
      }
    };
    
    fetchCollections();
  }, [currentProject?.id]);

  // Get merged/derived datasets from collections
  const mergedDatasets = multiTableCollections
    .map(collection => {
      // Find the derived dataset in the tables array
      const derivedTable = collection.tables?.find(table => table.role === 'derived');
      if (derivedTable && derivedTable.datasetId) {
        return {
          id: derivedTable.datasetId,
          name: collection.name,
          collectionName: collection.name,
          rowCount: derivedTable.rowCount,
          columnCount: derivedTable.columnCount,
          isMerged: true,
        };
      }
      return null;
    })
    .filter((dataset): dataset is NonNullable<typeof dataset> => dataset !== null);

  // Auto-select first dataset (prefer merged, then single)
  useEffect(() => {
    if (!selectedDataset) {
      if (mergedDatasets.length > 0) {
        setSelectedDataset(mergedDatasets[0].id);
      } else if (datasets.length > 0) {
        setSelectedDataset(datasets[0].id);
      }
    }
  }, [datasets, mergedDatasets, selectedDataset]);

  const handleAnalyze = async (useLLM: boolean = false, overrideQuestion?: string) => {
    if (!selectedDataset) {
      toast.error('Please select a dataset first');
      return;
    }

    // Check both merged and single datasets
    const currentDataset = datasets.find(d => d.id === selectedDataset) ||
                          mergedDatasets.find(d => d.id === selectedDataset);
    const datasetName = currentDataset?.name || 'dataset';

    // Use override question if provided, otherwise use state
    const contextToUse = overrideQuestion !== undefined ? overrideQuestion : additionalContext;

    console.group('🤖 AI INSIGHTS ANALYSIS - EDA TAB');
    console.log('📊 Dataset:', datasetName, `(${selectedDataset})`);
    console.log('📝 Project ID:', currentProject?.id);
    console.log('💬 User Context:', contextToUse || '(auto-generate)');
    console.log('🔬 Mode:', useLLM ? 'Deep AI Analysis' : 'Rules Analysis');
    console.log('⏰ Started at:', new Date().toLocaleTimeString());
    console.groupEnd();

    setLoading(true);
    setHasAnalyzed(true);
    setIsDeepAIMode(useLLM);  // Track which mode we're in
    
    // Clear previous results
    setInsightsData(null);
    setRecommendationsData(null);
    setReadinessData(null);
    setAskData(null);

    const startTime = performance.now();

    // ══════════════════════════════════════════════════════════════════
    // STEP 1: ALWAYS RUN RULES (Both buttons do this)
    // ══════════════════════════════════════════════════════════════════
    const [insightsResult, recsResult, readinessResult] = await Promise.allSettled([
      
      // API Call #1: Insights (ALWAYS use_llm: "never")
      (async () => {
        const requestBody = {
          screen: 'eda',
          dataset_id: selectedDataset,
          project_id: currentProject?.id || 'test-project',
          user_id: 'ashok',
          use_llm: 'never',  // ← ALWAYS "never" for both buttons
        };

        console.group('📡 API CALL #1: POST /insights');
        console.log('URL:', `${API_BASE}/insights`);
        console.log('Request Body:', JSON.stringify(requestBody, null, 2));
        
        const callStart = performance.now();
        const response = await fetch(`${API_BASE}/insights`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
        const callEnd = performance.now();
        
        const data = await response.json();
        
        console.log('✅ Response Status:', response.status, response.statusText);
        console.log('⏱️ Response Time:', Math.round(callEnd - callStart), 'ms');
        console.log('📦 Response Data:', {
          insights_count: data.insights?.length || 0,
          patterns_count: data.patterns?.length || 0,
          critical: data.counts?.critical || 0,
          warning: data.counts?.warning || 0,
          info: data.counts?.info || 0,
          tip: data.counts?.tip || 0,
          success: data.counts?.success || 0,
          total: data.counts?.total || 0,
          source: data.source,
          timing: data.timing,
        });
        console.log('📊 Context Summary:', data.context_summary); // ADD THIS LINE TO DEBUG
        console.groupEnd();
        
        return data;
      })(),

      // API Call #2: Recommendations
      (async () => {
        const requestBody = {
          screen: 'eda',
          dataset_id: selectedDataset,
          project_id: currentProject?.id || 'test-project',
        };

        console.group('📡 API CALL #2: POST /recommend');
        console.log('URL:', `${API_BASE}/recommend`);
        console.log('Request Body:', JSON.stringify(requestBody, null, 2));
        
        const callStart = performance.now();
        const response = await fetch(`${API_BASE}/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
        const callEnd = performance.now();
        
        const data = await response.json();
        
        console.log('✅ Response Status:', response.status, response.statusText);
        console.log('⏱️ Response Time:', Math.round(callEnd - callStart), 'ms');
        console.log('📦 Response Data:', {
          algorithms_count: data.algorithms?.length || 0,
          top_algorithm: data.algorithms?.[0]?.algorithm || 'N/A',
          scaling: data.scaling?.recommended || 'N/A',
          features: `${data.feature_selection?.total_features || 0} → ${data.feature_selection?.features_after_dropping || 0}`,
        });
        console.groupEnd();
        
        return data;
      })(),

      // API Call #3: Readiness
      (async () => {
        const url = `${API_BASE}/readiness?dataset_id=${selectedDataset}`;

        console.group('📡 API CALL #3: GET /readiness');
        console.log('URL:', url);
        
        const callStart = performance.now();
        const response = await fetch(url);
        const callEnd = performance.now();
        
        const data = await response.json();
        
        console.log('✅ Response Status:', response.status, response.statusText);
        console.log('⏱️ Response Time:', Math.round(callEnd - callStart), 'ms');
        console.log('📦 Response Data:', {
          overall_score: data.overall_score,
          difficulty: data.estimated_difficulty,
          completeness: data.completeness_score,
          quality: data.quality_score,
        });
        console.groupEnd();
        
        return data;
      })(),
    ]);

    // Process results
    let insights = null;
    if (insightsResult.status === 'fulfilled') {
      insights = insightsResult.value;
      setInsightsData(insights);
    } else {
      console.error('❌ Insights API failed:', insightsResult.reason);
      toast.error('Failed to fetch insights');
    }

    if (recsResult.status === 'fulfilled') {
      setRecommendationsData(recsResult.value);
    } else {
      console.error('❌ Recommendations API failed:', recsResult.reason);
    }

    if (readinessResult.status === 'fulfilled') {
      setReadinessData(readinessResult.value);
    } else {
      console.error('❌ Readiness API failed:', readinessResult.reason);
    }

    const rulesTime = performance.now() - startTime;
    console.log(`⚡ Rules: ${Math.round(rulesTime)}ms | ${insights?.counts?.total || 0} insights | $0.00`);

    setLoading(false);

    // ══════════════════════════════════════════════════════════════════
    // STEP 2: DEEP AI MODE — Call /ask (ONLY for Deep AI button)
    // ══════════════════════════════════════════════════════════════════
    if (useLLM) {
      console.log('🚀 DEEP AI MODE ACTIVATED - Starting /ask call...');
      setLoadingAsk(true);

      // Build the question (user's text or auto-generated)
      const question = contextToUse.trim()
        ? contextToUse.trim()
        : generateSmartQuestion('eda', insights, datasetName);

      console.log(`🤖 Asking Claude: "${question.substring(0, 80)}..."`);
      console.log(`📝 Full question: "${question}"`);
      
      const requestBody = {
        screen: 'eda',
        question,  // ← This is what makes Deep AI different!
        dataset_id: selectedDataset,
        project_id: currentProject?.id || 'test-project',
        user_id: 'ashok',
        use_llm: 'always',
      };

      console.group('📡 API CALL #4: POST /ask (Deep AI Mode)');
      console.log('URL:', `${API_BASE}/ask`);
      console.log('Request Body:', JSON.stringify(requestBody, null, 2));
      
      try {
        const callStart = performance.now();
        const response = await fetch(`${API_BASE}/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });
        const callEnd = performance.now();
        
        const data = await response.json();
        
        console.log('✅ Response Status:', response.status, response.statusText);
        console.log('⏱️ Response Time:', Math.round(callEnd - callStart), 'ms');
        console.log('📦 Response Data:', {
          answer_length: data.answer?.length || 0,
          follow_ups: data.follow_up_questions?.length || 0,
          source: data.source,
          confidence: data.confidence,
        });
        console.groupEnd();
        
        setAskData(data);
        setAskTiming(callEnd - callStart);

        const aiTime = callEnd - callStart;
        console.log(`🤖 AI answer: ${Math.round(aiTime)}ms | Source: ${data?.source} | ~$0.02`);
      } catch (error) {
        console.error('❌ Ask API failed:', error);
        console.groupEnd();
        toast.error('AI analysis failed, but rule-based insights are still available');
      }
      
      setLoadingAsk(false);
    }

    const totalTime = performance.now() - startTime;
    console.log(`✨ Total: ${Math.round(totalTime)}ms | Cost: ${useLLM ? '~$0.02' : '$0.00'}`);
  };

  // Dynamic severity filter calculation
  const severityCounts = insightsData?.insights?.reduce((acc: any, insight: any) => {
    acc[insight.severity] = (acc[insight.severity] || 0) + 1;
    return acc;
  }, {}) || {};

  const filters = [
    { key: 'all', label: 'All', count: insightsData?.insights?.length || 0 },
    severityCounts.critical && { key: 'critical', label: 'Critical', count: severityCounts.critical },
    severityCounts.warning && { key: 'warning', label: 'Warning', count: severityCounts.warning },
    severityCounts.info && { key: 'info', label: 'Info', count: severityCounts.info },
    severityCounts.tip && { key: 'tip', label: 'Tips', count: severityCounts.tip },
    severityCounts.success && { key: 'success', label: 'Good', count: severityCounts.success },
  ].filter(Boolean) as Array<{ key: string; label: string; count: number }>;

  const filteredInsights = insightsData?.insights?.filter((insight: any) => {
    if (severityFilter === 'all') return true;
    return insight.severity === severityFilter;
  }) || [];

  // Group insights by category
  const groupedInsights = filteredInsights.reduce((acc: any, insight: any) => {
    const category = insight.category || 'Other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(insight);
    return acc;
  }, {});

  const categories = Object.keys(groupedInsights);

  // Suggested questions
  const suggestedQuestions = [
    'Focus on customer churn prediction',
    'Check for data leakage risks',
    'Analyze feature importance',
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Sparkles className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h1 className="text-2xl font-semibold text-gray-900">AI Insights - EDA</h1>
                <p className="text-sm text-gray-600">Exploratory Data Analysis with AI-powered recommendations</p>
              </div>
            </div>

            {/* Dataset Selector */}
            <Select value={selectedDataset} onValueChange={setSelectedDataset}>
              <SelectTrigger className="w-80">
                <SelectValue placeholder="Select dataset..." />
              </SelectTrigger>
              <SelectContent>
                {/* Merged Datasets Group */}
                {mergedDatasets.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="flex items-center gap-2 text-xs">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      MERGED DATASETS
                      <Badge variant="secondary" className="ml-auto text-[10px] h-4 px-1">
                        {mergedDatasets.length}
                      </Badge>
                    </SelectLabel>
                    {mergedDatasets.map((dataset) => (
                      <SelectItem key={dataset.id} value={dataset.id}>
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-4 w-4 text-amber-500" />
                          <span>{dataset.name}</span>
                          {dataset.rowCount && dataset.columnCount && (
                            <span className="text-xs text-gray-400">
                              ({dataset.rowCount}×{dataset.columnCount})
                            </span>
                          )}
                          <Badge variant="outline" className="ml-1 text-[9px] h-4 px-1.5 border-amber-500/30 text-amber-700 bg-amber-500/5">
                            Final
                          </Badge>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
                
                {/* Single Datasets Group */}
                {datasets.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="flex items-center gap-2 text-xs">
                      <Database className="h-3.5 w-3.5 text-gray-500" />
                      SINGLE DATASETS
                      <Badge variant="secondary" className="ml-auto text-[10px] h-4 px-1">
                        {datasets.length}
                      </Badge>
                    </SelectLabel>
                    {datasets.map((dataset) => (
                      <SelectItem key={dataset.id} value={dataset.id}>
                        <div className="flex items-center gap-2">
                          <Database className="h-4 w-4 text-gray-500" />
                          <span>{dataset.name}</span>
                          <span className="text-xs text-gray-400">
                            ({dataset.rows}×{dataset.columns})
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Exploratory Data Analysis</CardTitle>
            <CardDescription>
              Get comprehensive AI insights about data quality, patterns, and ML readiness
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Analysis Trigger */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-2 block">
                  Additional Context (Optional)
                </label>
                <Textarea
                  placeholder="Ask specific questions or provide context for deeper analysis..."
                  value={additionalContext}
                  onChange={(e) => setAdditionalContext(e.target.value)}
                  rows={3}
                  className="resize-none"
                />
                
                {/* Suggested Questions */}
                {!additionalContext && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs text-gray-500">Suggested:</span>
                    {suggestedQuestions.map((q, idx) => (
                      <Badge
                        key={idx}
                        variant="outline"
                        className="cursor-pointer hover:bg-purple-50"
                        onClick={() => setAdditionalContext(q)}
                      >
                        {q}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              {/* Two-Button Strategy */}
              <div className="grid grid-cols-2 gap-4">
                <Button
                  onClick={() => handleAnalyze(false)}
                  disabled={loading || loadingAsk || !selectedDataset}
                  variant="outline"
                  size="lg"
                  className="border-2"
                >
                  {loading && !loadingAsk ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Zap className="h-5 w-5 mr-2" />
                      ⚡ Rules Analysis
                      <Badge variant="secondary" className="ml-2">Free • {'<'}100ms</Badge>
                    </>
                  )}
                </Button>

                <Button
                  onClick={() => handleAnalyze(true)}
                  disabled={loading || loadingAsk || !selectedDataset}
                  size="lg"
                  className={cn(
                    additionalContext.trim() && 'ring-2 ring-purple-500 ring-offset-2'
                  )}
                >
                  {loading || loadingAsk ? (
                    <>
                      <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                      {loadingAsk ? 'Asking Claude...' : 'Analyzing...'}
                    </>
                  ) : (
                    <>
                      <Brain className="h-5 w-5 mr-2" />
                      🤖 Deep AI Analysis
                      <Badge variant="secondary" className="ml-2 bg-white text-purple-600">~$0.02 • ~8s</Badge>
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Results Section */}
            {loading && (
              <div className="text-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-purple-600 mx-auto mb-4" />
                <p className="text-gray-600 mb-2">AI is analyzing your data...</p>
                <p className="text-xs text-gray-500">
                  Open browser console (F12) to see API call details
                </p>
              </div>
            )}

            {!loading && hasAnalyzed && (
              <>
                <Separator />

                {/* AI Loading Indicator - Show while AI is thinking */}
                {loadingAsk && (
                  <Card className="border-2 border-purple-200 bg-purple-50">
                    <CardContent className="py-8">
                      <div className="flex items-center justify-center gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                        <div>
                          <p className="font-medium text-purple-900">Claude is analyzing your data...</p>
                          <p className="text-sm text-purple-700">This may take 8-10 seconds</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Only show results if NOT in Deep AI mode OR if AI has completed */}
                {(!isDeepAIMode || askData) && (
                  <>
                    {/* AI Answer (if context provided) */}
                    {askData && askData.answer && (() => {
                      const parsed = parseAIResponse(askData.answer);
                      return (
                        <Card className="border-2 border-purple-200 bg-purple-50">
                          <CardHeader>
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-lg flex items-center gap-2">
                                <Brain className="h-5 w-5 text-purple-600" />
                                AI Expert Analysis
                              </CardTitle>
                              <Badge className="bg-purple-600 text-white">
                                AI Enhanced
                              </Badge>
                            </div>
                            <Badge variant="outline" className="w-fit">
                              {askData.source} • Confidence: {Math.round((askData.confidence || 0) * 100)}%
                            </Badge>
                          </CardHeader>
                          <CardContent className="space-y-6">
                            {/* Strategic Narrative */}
                            {parsed.narrative && (
                              <div className="prose prose-sm max-w-none">
                                <p className="whitespace-pre-wrap text-gray-800">{parsed.narrative}</p>
                              </div>
                            )}

                            {/* Priority Order - AI Re-ranking */}
                            {parsed.priorityOrder.length > 0 && (
                              <div className="bg-white/80 rounded-lg p-4 border border-purple-300">
                                <h4 className="text-sm font-semibold text-purple-900 mb-3 flex items-center gap-2">
                                  📋 Recommended Priority Order
                                  <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">from AI</Badge>
                                </h4>
                                <ol className="space-y-2">
                                  {parsed.priorityOrder.map((item, idx) => (
                                    <li key={idx} className="flex items-start gap-3">
                                      <Badge className="bg-purple-600 text-white shrink-0">{idx + 1}</Badge>
                                      <div className="text-sm">
                                        <span className="font-mono text-purple-700 font-medium">{item.ruleId}:</span>{' '}
                                        <span className="text-gray-800">{item.reason}</span>
                                      </div>
                                    </li>
                                  ))}
                                </ol>
                              </div>
                            )}

                            {/* Connections - Cross-insight relationships */}
                            {parsed.connections.length > 0 && (
                              <div className="bg-white/80 rounded-lg p-4 border border-purple-300">
                                <h4 className="text-sm font-semibold text-purple-900 mb-3 flex items-center gap-2">
                                  🔗 Connected Issues
                                  <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">from AI</Badge>
                                </h4>
                                <ul className="space-y-2">
                                  {parsed.connections.map((conn, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-sm">
                                      <span className="text-purple-600 mt-0.5">•</span>
                                      <div>
                                        <span className="font-mono text-purple-700 font-medium">
                                          {conn.rules.join(' + ')}:
                                        </span>{' '}
                                        <span className="text-gray-800">{conn.reason}</span>
                                      </div>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Gaps - What rules missed */}
                            {parsed.gaps.length > 0 && (
                              <div className="bg-white/80 rounded-lg p-4 border border-purple-300">
                                <h4 className="text-sm font-semibold text-purple-900 mb-3 flex items-center gap-2">
                                  🔍 What Rules Missed
                                  <Badge variant="outline" className="text-xs bg-purple-100 text-purple-700">from AI</Badge>
                                </h4>
                                <ul className="space-y-2">
                                  {parsed.gaps.map((gap, idx) => (
                                    <li key={idx} className="flex items-start gap-2 text-sm">
                                      <span className="text-purple-600 mt-0.5">•</span>
                                      <span className="text-gray-800">{gap}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Follow-up questions */}
                            {askData.follow_up_questions && askData.follow_up_questions.length > 0 && (
                              <div className="pt-4 border-t border-purple-200">
                                <p className="text-sm font-medium mb-2 text-purple-900">💡 Ask follow-up:</p>
                                <div className="flex flex-wrap gap-2">
                                  {askData.follow_up_questions.map((q: string, idx: number) => (
                                    <Badge
                                      key={idx}
                                      variant="secondary"
                                      className="cursor-pointer hover:bg-purple-200 bg-white border-purple-300"
                                      onClick={() => {
                                        setAdditionalContext(q);
                                        handleAnalyze(true, q);
                                      }}
                                    >
                                      {q}
                                    </Badge>
                                  ))}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      );
                    })()}
                  </>
                )}

                {/* Summary Cards - only show after AI completes if in Deep AI mode */}
                {(!isDeepAIMode || askData) && (insightsData || readinessData) && (
                  <div className="grid grid-cols-4 gap-4">
                    {/* Dataset Info */}
                    {insightsData?.context_summary && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium text-gray-600">
                            Dataset
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {insightsData.context_summary.rows} × {insightsData.context_summary.columns}
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {insightsData.context_summary.numeric_count} numeric, {insightsData.context_summary.categorical_count} categorical
                          </p>
                        </CardContent>
                      </Card>
                    )}

                    {/* Quality Score */}
                    {insightsData?.context_summary && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium text-gray-600">
                            Quality
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className={cn(
                            'text-2xl font-bold',
                            insightsData.context_summary.quality_score >= 90 ? 'text-green-600' :
                            insightsData.context_summary.quality_score >= 70 ? 'text-blue-600' :
                            insightsData.context_summary.quality_score >= 50 ? 'text-amber-600' : 'text-red-600'
                          )}>
                            {Math.round(insightsData.context_summary.quality_score || 0)}/100
                          </div>
                          <p className="text-xs text-gray-500 mt-1">
                            {Math.round(insightsData.context_summary.completeness || 0)}% complete
                          </p>
                        </CardContent>
                      </Card>
                    )}

                    {/* Readiness Score */}
                    {readinessData && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium text-gray-600">
                            Readiness
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className={cn(
                            'text-2xl font-bold',
                            readinessData.overall_score >= 90 ? 'text-green-600' :
                            readinessData.overall_score >= 70 ? 'text-blue-600' :
                            readinessData.overall_score >= 50 ? 'text-amber-600' : 'text-red-600'
                          )}>
                            {Math.round(readinessData.overall_score || 0)}%
                          </div>
                          <p className="text-xs text-gray-500 mt-1 capitalize">
                            {readinessData.estimated_difficulty} difficulty
                          </p>
                        </CardContent>
                      </Card>
                    )}

                    {/* Insights Count */}
                    {insightsData?.counts && (
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm font-medium text-gray-600">
                            Insights
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="text-2xl font-bold">
                            {insightsData.counts.total}
                          </div>
                          <p className="text-xs text-red-600 mt-1">
                            {insightsData.counts.critical || 0} critical, {insightsData.counts.warning || 0} warnings
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                {/* Dynamic Severity Filter */}
                {(!isDeepAIMode || askData) && filters.length > 1 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-600">Filter:</span>
                    {filters.map((filter) => {
                      const config = filter.key === 'all' ? null : SEVERITY_CONFIG[filter.key as keyof typeof SEVERITY_CONFIG];
                      return (
                        <Button
                          key={filter.key}
                          variant={severityFilter === filter.key ? 'default' : 'outline'}
                          size="sm"
                          onClick={() => setSeverityFilter(filter.key)}
                          className={cn(
                            severityFilter === filter.key && config?.filterClass
                          )}
                        >
                          {config?.emoji} {filter.label} ({filter.count})
                        </Button>
                      );
                    })}
                  </div>
                )}

                {/* Grouped Insights */}
                {(!isDeepAIMode || askData) && (categories.length > 0 ? (
                  <div className="space-y-4">
                    <h3 className="font-medium text-gray-900">
                      {severityFilter === 'all' ? 'All Insights' : `${filters.find(f => f.key === severityFilter)?.label} Insights`}
                    </h3>
                    {categories.map((category) => (
                      <CategoryGroup
                        key={category}
                        category={category}
                        insights={groupedInsights[category]}
                      />
                    ))}
                  </div>
                ) : (
                  insightsData && (
                    <div className="text-center py-8">
                      <Lightbulb className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                      <p className="text-gray-600">No {severityFilter} insights found</p>
                    </div>
                  )
                ))}

                {/* Patterns */}
                {insightsData?.patterns && insightsData.patterns.length > 0 && (
                  <Card className="border-2 border-orange-200 bg-orange-50">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Target className="h-5 w-5 text-orange-600" />
                        Detected Patterns
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {insightsData.patterns.map((pattern: any, idx: number) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border border-orange-200">
                          <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
                            <div className="flex-1">
                              <h4 className="font-medium text-orange-900">{pattern.title}</h4>
                              <p className="text-sm text-gray-700 mt-1">{pattern.explanation}</p>
                              {pattern.affected_features && (
                                <p className="text-xs text-gray-600 mt-2">
                                  Affected: {pattern.affected_features.join(', ')}
                                </p>
                              )}
                              {pattern.recommended_action && (
                                <div className="mt-2 p-2 bg-orange-100 rounded text-xs">
                                  <strong>Action:</strong> {pattern.recommended_action}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Algorithm Recommendations */}
                {recommendationsData?.algorithms && (
                  <AlgorithmRecommendations algorithms={recommendationsData.algorithms} />
                )}

                {/* Readiness Details */}
                {readinessData && (
                  <Card className="border-2 border-blue-200 bg-blue-50">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Activity className="h-5 w-5 text-blue-600" />
                        Data Readiness Score: {Math.round(readinessData.overall_score)}%
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Score Breakdown */}
                      <div className="grid grid-cols-5 gap-3">
                        <ScoreCard label="Completeness" score={readinessData.completeness_score} />
                        <ScoreCard label="Quality" score={readinessData.quality_score} />
                        <ScoreCard label="Features" score={readinessData.feature_score} />
                        <ScoreCard label="Target" score={readinessData.target_score} />
                        <ScoreCard label="Simplicity" score={100 - (readinessData.complexity_score || 0)} inverted />
                      </div>

                      {/* Strengths */}
                      {readinessData.strengths && readinessData.strengths.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">✅ Strengths:</h4>
                          <ul className="space-y-1">
                            {readinessData.strengths.map((s: string, idx: number) => (
                              <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                                <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                                {s}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Bottlenecks */}
                      {readinessData.bottlenecks && readinessData.bottlenecks.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-700 mb-2">⚠️ Bottlenecks:</h4>
                          <ul className="space-y-1">
                            {readinessData.bottlenecks.map((b: string, idx: number) => (
                              <li key={idx} className="text-sm text-gray-600 flex items-start gap-2">
                                <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
                                {b}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* API Performance Footer */}
                {(!isDeepAIMode || askData) && insightsData && (() => {
                  const rulesTime = Math.round(Object.values(insightsData.timing || {}).reduce((a: any, b: any) => a + b, 0));
                  
                  if (askData && askTiming > 0) {
                    // Deep AI mode - show breakdown
                    const totalTime = rulesTime + askTiming;
                    return (
                      <div className="flex items-center justify-between text-xs text-gray-500 pt-4 border-t">
                        <div className="flex items-center gap-4">
                          <span>⚡ Source: {askData.source} (with rules)</span>
                          <span>⏱️ {(totalTime / 1000).toFixed(1)}s (rules: {rulesTime}ms + AI: {Math.round(askTiming)}ms)</span>
                          <span>💰 Cost: ~$0.02 (AI analysis)</span>
                        </div>
                      </div>
                    );
                  } else {
                    // Rules-only mode
                    return (
                      <div className="flex items-center justify-between text-xs text-gray-500 pt-4 border-t">
                        <div className="flex items-center gap-4">
                          <span>⚡ Source: {insightsData.source}</span>
                          <span>⏱️ {rulesTime}ms</span>
                          <span>💰 Cost: $0.00 (rules only)</span>
                        </div>
                      </div>
                    );
                  }
                })()}
              </>
            )}

            {!hasAnalyzed && !loading && (
              <div className="text-center py-12 text-gray-500">
                <Brain className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="font-medium">Ready to analyze</p>
                <p className="text-sm mt-1">Select a dataset and choose an analysis method</p>
                <div className="mt-4 text-xs text-gray-400 space-y-1">
                  <p>⚡ Rules Analysis: Fast, free, rule-based insights</p>
                  <p>🤖 Deep AI Analysis: LLM-powered, contextual recommendations</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================================================
// CATEGORY GROUP
// ============================================================================

interface CategoryGroupProps {
  category: string;
  insights: any[];
}

function CategoryGroup({ category, insights }: CategoryGroupProps) {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger className="w-full">
          <CardHeader className="cursor-pointer hover:bg-gray-50 transition-colors">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                {category}
                <Badge variant="secondary">{insights.length}</Badge>
              </CardTitle>
            </div>
          </CardHeader>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="space-y-3 pt-0">
            {insights.map((insight, idx) => (
              <InsightCard key={idx} insight={insight} />
            ))}
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

// ============================================================================
// INSIGHT CARD
// ============================================================================

interface InsightCardProps {
  insight: any;
}

function InsightCard({ insight }: InsightCardProps) {
  const severity = insight.severity || 'info';
  const config = SEVERITY_CONFIG[severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.info;
  const Icon = config.icon;

  return (
    <div className={cn('border-2 rounded-lg p-4', config.borderColor, config.bgColor)}>
      <div className="flex items-start gap-3">
        <div className={cn('p-2 rounded-lg bg-white')}>
          <Icon className={cn('h-5 w-5', config.iconColor)} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-2">
            <h4 className={cn('font-medium', config.textColor)}>{insight.title}</h4>
            <Badge className={cn(config.badgeClass, 'text-xs capitalize flex-shrink-0')}>
              {severity}
            </Badge>
          </div>
          
          <p className="text-sm text-gray-700 mb-2">{insight.message}</p>
          
          {insight.evidence && (
            <div className="bg-white/60 rounded p-2 text-xs text-gray-600 mb-2">
              <strong>Evidence:</strong> {insight.evidence}
            </div>
          )}
          
          {insight.action && (
            <div className="bg-white/80 rounded p-3 text-sm mb-3">
              <div className="flex items-start gap-2">
                <Send className="h-4 w-4 text-purple-600 mt-0.5 flex-shrink-0" />
                <div>
                  <span className="font-medium text-gray-900">Recommended Action:</span>
                  <p className="text-gray-700 mt-1">{insight.action}</p>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center gap-4 pt-3 border-t border-gray-200">
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <span>Impact: <strong className="uppercase">{insight.impact || 'medium'}</strong></span>
              {insight.confidence && (
                <span>• Confidence: <strong>{Math.round(insight.confidence * 100)}%</strong></span>
              )}
              {insight.rule_id && (
                <span>• Rule: <strong>{insight.rule_id}</strong></span>
              )}
            </div>
            <div className="ml-auto flex items-center gap-1">
              <span className="text-xs text-gray-500">Helpful?</span>
              <Button variant="ghost" size="sm" className="h-6 px-2">
                <ThumbsUp className="h-3 w-3" />
              </Button>
              <Button variant="ghost" size="sm" className="h-6 px-2">
                <ThumbsDown className="h-3 w-3" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// ALGORITHM RECOMMENDATIONS
// ============================================================================

interface AlgorithmRecommendationsProps {
  algorithms: any[];
}

function AlgorithmRecommendations({ algorithms }: AlgorithmRecommendationsProps) {
  return (
    <Card className="border-2 border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-green-600" />
          Algorithm Recommendations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {algorithms.map((algo, idx) => (
          <AlgorithmCard key={idx} algorithm={algo} rank={idx + 1} />
        ))}
      </CardContent>
    </Card>
  );
}

interface AlgorithmCardProps {
  algorithm: any;
  rank: number;
}

function AlgorithmCard({ algorithm, rank }: AlgorithmCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(algorithm.config, null, 2));
    setCopied(true);
    toast.success('Configuration copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-lg p-4 border-2 border-green-200">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <Badge variant={algorithm.tier === 'recommended' ? 'default' : 'secondary'} className="bg-green-600">
            #{rank}
          </Badge>
          <h4 className="font-medium text-green-900 text-lg">{algorithm.algorithm}</h4>
          <Badge variant="outline" className="capitalize">{algorithm.tier}</Badge>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopy}
          className="gap-2"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy Config
            </>
          )}
        </Button>
      </div>
      
      <p className="text-sm text-gray-700 mb-3">{algorithm.reason}</p>
      
      {algorithm.config && (
        <div className="bg-gray-50 rounded p-3 border border-gray-200">
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(algorithm.config).map(([key, value]) => (
              <div key={key}>
                <span className="font-medium text-gray-600">{key}:</span>{' '}
                <span className="text-gray-900">{JSON.stringify(value)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SCORE CARD
// ============================================================================

interface ScoreCardProps {
  label: string;
  score: number;
  inverted?: boolean;
}

function ScoreCard({ label, score, inverted }: ScoreCardProps) {
  const displayScore = Math.round(score || 0);
  const colorClass = 
    displayScore >= 90 ? 'text-green-600' :
    displayScore >= 70 ? 'text-blue-600' :
    displayScore >= 50 ? 'text-amber-600' : 'text-red-600';

  return (
    <div>
      <div className="text-xs text-gray-600 mb-1">{label}</div>
      <div className={cn('text-lg font-bold', colorClass)}>
        {displayScore}%
      </div>
      {inverted && <div className="text-xs text-gray-500">(Lower is better)</div>}
    </div>
  );
}