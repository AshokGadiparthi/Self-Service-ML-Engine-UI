/**
 * AI Insights Dashboard - 6 Tabs
 * 0. Agent Control Center - AI Agent observability and monitoring (LANDING PAGE)
 * 1. EDA - Exploratory Data Analysis
 * 2. Feature Engineering - Feature Engineering Suggestions
 * 3. Registered Models - Model Registry Analysis & AI Insights
 * 4. Predictions - Model Prediction Explainer
 * 5. Monitoring - Model Drift Detection
 * 
 * Backend: http://192.168.1.147:8001/api/v1/agent
 * 100% API-ready with Registered Models integration
 */

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Textarea } from './ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Separator } from './ui/separator';
import { AIAgentDashboard } from './agent/AIAgentDashboard';
import { EDAResultsBeautiful } from './EDAResultsBeautiful';
import { EDAWithTreeNav } from './EDAWithTreeNav';
import { RegisteredModelsTab } from './RegisteredModelsTab';
import { FeatureEngineeringTab } from './FeatureEngineeringTab';
import {
  Sparkles,
  AlertTriangle,
  Info,
  Lightbulb,
  Brain,
  Loader2,
  CheckCircle2,
  TrendingUp,
  Zap,
  Target,
  Activity,
  Copy,
  Check,
  Database,
  Settings,
  GitBranch,
  LineChart,
  AlertCircle,
  ArrowRight,
  Play,
  BarChart3,
  Layers,
  Wrench,
} from 'lucide-react';
import { useProject } from '@/contexts/ProjectContext';
import { useDatasets } from '@/hooks/useDatasets';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from './ui/select';
import { toast } from 'sonner';
import { cn } from './ui/utils';
import { collectionService } from '@/services';
import type { DatasetCollection } from '@/types/datasetCollection';

const API_BASE = 'http://192.168.1.147:8001/api/v1/agent';

// ============================================================================
// TYPES
// ============================================================================

interface PredictionExplanation {
  row_id: string;
  actual: string | number;
  predicted: string | number;
  confidence: number;
  is_error: boolean;
  top_features: Array<{
    name: string;
    value: string | number;
    importance: number;
    contribution: 'positive' | 'negative';
  }>;
  explanation: string;
}

interface FeatureSuggestion {
  id: string;
  type: 'ratio' | 'binning' | 'extraction' | 'encoding' | 'interaction';
  name: string;
  description: string;
  formula: string;
  impact_score: number;
  reasoning: string;
  code_snippet?: string;
}

interface DriftAlert {
  feature: string;
  drift_score: number;
  severity: 'critical' | 'warning' | 'info';
  old_mean?: number;
  new_mean?: number;
  old_std?: number;
  new_std?: number;
  visualization_type: 'distribution' | 'timeseries';
}

interface AutoMLConfig {
  algorithms: Array<{
    name: string;
    recommended: boolean;
    reasoning: string;
    estimated_time: string;
    expected_accuracy_range: string;
  }>;
  preprocessing: {
    scaling: string;
    encoding: string;
    feature_selection: string;
  };
  hyperparameters: {
    cv_folds: number;
    test_size: number;
    random_state: number;
  };
  estimated_total_time: string;
}

// ============================================================================
// MOCK DATA (100% API-replaceable structure)
// ============================================================================

const MOCK_PREDICTIONS_DATA = {
  model_name: 'XGBoost Classifier',
  model_id: 'model_abc123',
  overall_accuracy: 0.94,
  total_predictions: 1000,
  errors: 60,
  explanations: [
    {
      row_id: 'row_234',
      actual: 0,
      predicted: 1,
      confidence: 0.87,
      is_error: true,
      top_features: [
        { name: 'last_login_days', value: 45, importance: 0.42, contribution: 'negative' },
        { name: 'purchase_frequency', value: 12, importance: 0.28, contribution: 'positive' },
        { name: 'account_age', value: 730, importance: 0.18, contribution: 'positive' },
      ],
      explanation: 'Model over-relies on last_login_days (45 days) predicting churn, but high purchase_frequency (12/month) indicates active customer.',
    },
    {
      row_id: 'row_567',
      actual: 1,
      predicted: 0,
      confidence: 0.65,
      is_error: true,
      top_features: [
        { name: 'support_tickets', value: 8, importance: 0.35, contribution: 'negative' },
        { name: 'payment_failures', value: 3, importance: 0.31, contribution: 'negative' },
        { name: 'satisfaction_score', value: 2.1, importance: 0.22, contribution: 'negative' },
      ],
      explanation: 'Multiple warning signs (8 support tickets, 3 payment failures, low satisfaction) but model missed the combination.',
    },
  ],
  ai_insights: {
    top_issue: 'Over-reliance on temporal features',
    recommendation: 'Add behavioral features like purchase_recency, engagement_score to balance temporal bias',
    false_positives: 35,
    false_negatives: 25,
    feature_gaps: ['purchase_recency', 'engagement_trend', 'category_preference'],
  },
};

const MOCK_FEATURES_DATA = {
  dataset_name: 'customer_data',
  current_features: 15,
  suggestions: [
    {
      id: 'feat_1',
      type: 'ratio',
      name: 'income_per_age',
      description: 'Income normalized by age to identify high earners',
      formula: 'income / age',
      impact_score: 0.87,
      reasoning: 'Captures earning potential better than raw income. Young high earners behave differently.',
      code_snippet: "df['income_per_age'] = df['income'] / df['age']",
    },
    {
      id: 'feat_2',
      type: 'extraction',
      name: 'days_since_last_purchase',
      description: 'Extract recency from purchase history',
      formula: '(today - last_purchase_date).days',
      impact_score: 0.92,
      reasoning: 'Recency is a strong churn predictor. Currently missing from your feature set.',
      code_snippet: "df['days_since_last_purchase'] = (pd.Timestamp.now() - df['last_purchase_date']).dt.days",
    },
    {
      id: 'feat_3',
      type: 'binning',
      name: 'age_generation',
      description: 'Bin age into generational cohorts',
      formula: 'GenZ(<27), Millennial(27-42), GenX(43-58), Boomer(>58)',
      impact_score: 0.74,
      reasoning: 'Generational cohorts capture behavioral patterns better than continuous age.',
      code_snippet: "df['age_generation'] = pd.cut(df['age'], bins=[0,27,42,58,100], labels=['GenZ','Millennial','GenX','Boomer'])",
    },
    {
      id: 'feat_4',
      type: 'interaction',
      name: 'engagement_score',
      description: 'Composite engagement metric',
      formula: 'login_frequency * avg_session_time * purchase_frequency',
      impact_score: 0.89,
      reasoning: 'Single engagement metric is more powerful than individual components.',
      code_snippet: "df['engagement_score'] = df['login_frequency'] * df['avg_session_time'] * df['purchase_frequency']",
    },
    {
      id: 'feat_5',
      type: 'encoding',
      name: 'state_grouped',
      description: 'Group low-frequency states',
      formula: 'Top 10 states + Other',
      impact_score: 0.68,
      reasoning: 'Reduces dimensionality from 50 states to 11, preventing overfitting on rare states.',
      code_snippet: "top_states = df['state'].value_counts().head(10).index\ndf['state_grouped'] = df['state'].apply(lambda x: x if x in top_states else 'Other')",
    },
  ],
  estimated_improvement: '+4-7% accuracy',
};

const MOCK_DRIFT_DATA = {
  model_name: 'RandomForest Production',
  model_id: 'model_prod_xyz',
  deployed_date: '2024-01-15',
  current_accuracy: 0.87,
  baseline_accuracy: 0.94,
  accuracy_drop: -7,
  drift_detected: true,
  alerts: [
    {
      feature: 'income',
      drift_score: 0.34,
      severity: 'critical',
      old_mean: 50000,
      new_mean: 65000,
      old_std: 15000,
      new_std: 18000,
      visualization_type: 'distribution',
    },
    {
      feature: 'age',
      drift_score: 0.18,
      severity: 'warning',
      old_mean: 35,
      new_mean: 32,
      old_std: 12,
      new_std: 11,
      visualization_type: 'distribution',
    },
    {
      feature: 'purchase_frequency',
      drift_score: 0.12,
      severity: 'info',
      old_mean: 4.2,
      new_mean: 5.1,
      old_std: 2.1,
      new_std: 2.4,
      visualization_type: 'distribution',
    },
  ],
  root_cause: 'Feature "income" distribution shifted significantly (mean: $50K → $65K). This affects 67% of predictions.',
  recommendation: {
    solution: 'Retrain with last 3 months data OR normalize income feature using current distribution',
    expected_accuracy: '~92%',
    estimated_time: '2 hours',
    priority: 'high',
  },
};

const MOCK_AUTOML_DATA = {
  dataset_name: 'churn_data',
  dataset_shape: { rows: 10000, features: 50 },
  problem_type: 'binary_classification',
  class_balance: { class_0: 0.65, class_1: 0.35 },
  algorithms: [
    {
      name: 'XGBoost',
      recommended: true,
      reasoning: 'Best for tabular data with your size. Handles mixed types well. Fast training.',
      estimated_time: '8-12 min',
      expected_accuracy_range: '91-95%',
    },
    {
      name: 'LightGBM',
      recommended: true,
      reasoning: 'Faster than XGBoost for large datasets. Similar accuracy. Good for production.',
      estimated_time: '5-8 min',
      expected_accuracy_range: '90-94%',
    },
    {
      name: 'RandomForest',
      recommended: true,
      reasoning: 'Robust baseline. Less prone to overfitting. Interpretable feature importance.',
      estimated_time: '10-15 min',
      expected_accuracy_range: '88-92%',
    },
    {
      name: 'Logistic Regression',
      recommended: false,
      reasoning: 'Too simple for 50 features. Will underfit. Use only for quick baseline.',
      estimated_time: '1-2 min',
      expected_accuracy_range: '75-82%',
    },
    {
      name: 'Neural Network',
      recommended: false,
      reasoning: 'Dataset too small (need >50K rows). Will overfit. Skip.',
      estimated_time: '20-30 min',
      expected_accuracy_range: '70-85%',
    },
    {
      name: 'SVM',
      recommended: false,
      reasoning: 'Too slow with 50 features. Scaling issues. Not recommended.',
      estimated_time: '45-60 min',
      expected_accuracy_range: '82-88%',
    },
  ],
  preprocessing: {
    scaling: 'StandardScaler (XGBoost handles raw, but scaling helps others)',
    encoding: 'One-hot for categorical, target encoding for high-cardinality',
    feature_selection: 'Keep all 50 features, XGBoost will handle feature importance',
  },
  hyperparameters: {
    cv_folds: 5,
    test_size: 0.2,
    random_state: 42,
  },
  reasoning: {
    cv_folds: 'You have class imbalance (65/35). Use 5 folds, not 10, to maintain class distribution.',
    test_size: 'Standard 80/20 split works well with 10K rows.',
  },
  estimated_total_time: '15 minutes',
  config_json: {
    algorithms: ['XGBoost', 'LightGBM', 'RandomForest'],
    preprocessing: {
      scaling: 'standard',
      encoding: 'mixed',
      handle_missing: 'auto',
    },
    cv_folds: 5,
    test_size: 0.2,
    random_state: 42,
    early_stopping: true,
  },
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function AIInsightsDashboard() {
  const { currentProject } = useProject();
  const { datasets, loading: datasetsLoading } = useDatasets(currentProject?.id);
  
  // Multi-table collections for merged datasets
  const [multiTableCollections, setMultiTableCollections] = useState<DatasetCollection[]>([]);
  const [collectionsLoading, setCollectionsLoading] = useState(false);

  // Active tab - Default to Agent Control Center (landing page)
  const [activeTab, setActiveTab] = useState('agent');

  // Tab 1: EDA (full functionality restored)
  const [selectedDataset, setSelectedDataset] = useState<string>('');
  const [additionalContext, setAdditionalContext] = useState('');
  const [edaLoading, setEdaLoading] = useState(false);
  const [edaLoadingAsk, setEdaLoadingAsk] = useState(false);
  const [edaInsightsData, setEdaInsightsData] = useState<any>(null);
  const [edaRecommendationsData, setEdaRecommendationsData] = useState<any>(null);
  const [edaReadinessData, setEdaReadinessData] = useState<any>(null);
  const [edaHasAnalyzed, setEdaHasAnalyzed] = useState(false);
  const [edaIsDeepAIMode, setEdaIsDeepAIMode] = useState(false);
  const [edaAskData, setEdaAskData] = useState<any>(null);
  
  // Tab 2: Feature Engineering
  const [featuresDatasetId, setFeaturesDatasetId] = useState<string>('');

  // Tab 3: ML Flow (moved from Tab 5)
  
  // Tab 4: Predictions
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [predictionsData, setPredictionsData] = useState<any>(null);
  const [predictionsLoading, setPredictionsLoading] = useState(false);

  // Tab 5: Monitoring
  const [monitoringModelId, setMonitoringModelId] = useState<string>('');
  const [driftData, setDriftData] = useState<any>(null);
  const [driftLoading, setDriftLoading] = useState(false);

  // Tab 3: ML Flow
  const [automlDatasetId, setAutomlDatasetId] = useState<string>('');
  const [automlData, setAutomlData] = useState<any>(null);
  const [automlLoading, setAutomlLoading] = useState(false);
  const [copiedConfig, setCopiedConfig] = useState(false);

  // Fetch collections for merged datasets
  useEffect(() => {
    const fetchCollections = async () => {
      if (currentProject?.id) {
        setCollectionsLoading(true);
        try {
          const collections = await collectionService.list(currentProject.id);
          setMultiTableCollections(collections);
        } catch (error) {
          console.error('Failed to fetch collections:', error);
        } finally {
          setCollectionsLoading(false);
        }
      }
    };
    fetchCollections();
  }, [currentProject?.id]);

  // Get merged datasets from collections
  const mergedDatasets = multiTableCollections
    .map(collection => {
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

  // Mock models list (replace with real API)
  const mockModels = [
    { id: 'model_1', name: 'XGBoost Classifier', accuracy: 0.94, status: 'trained' },
    { id: 'model_2', name: 'RandomForest', accuracy: 0.92, status: 'trained' },
    { id: 'model_3', name: 'LightGBM', accuracy: 0.93, status: 'trained' },
    { id: 'model_prod_xyz', name: 'RandomForest Production', accuracy: 0.87, status: 'deployed' },
  ];

  // ============================================================================
  // TAB 1: EDA ANALYSIS
  // ============================================================================

  const handleEdaAnalyze = async (useLLM: boolean = false) => {
    if (!selectedDataset) {
      toast.error('Please select a dataset first');
      return;
    }

    const currentDataset = datasets.find(d => d.id === selectedDataset) ||
                          mergedDatasets.find(d => d.id === selectedDataset);
    const datasetName = currentDataset?.name || 'dataset';

    console.group('🤖 EDA ANALYSIS');
    console.log('Dataset:', datasetName, selectedDataset);
    console.log('Project:', currentProject?.id);
    console.log('Mode:', useLLM ? 'Deep AI' : 'Rules');
    console.groupEnd();

    setEdaLoading(true);
    setEdaHasAnalyzed(true);
    setEdaIsDeepAIMode(useLLM);
    
    setEdaInsightsData(null);
    setEdaRecommendationsData(null);
    setEdaReadinessData(null);
    setEdaAskData(null);

    try {
      // Call all 3 APIs in parallel (like old implementation)
      const [insightsResult, recommendationsResult, readinessResult] = await Promise.allSettled([
        // API #1: /insights
        fetch(`${API_BASE}/insights`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            screen: 'eda',
            dataset_id: selectedDataset,
            project_id: currentProject?.id || 'test-project',
            user_id: 'ashok',
            use_llm: 'never',
          }),
        }).then(r => r.json()),

        // API #2: /recommend
        fetch(`${API_BASE}/recommend`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            screen: 'eda',
            dataset_id: selectedDataset,
            project_id: currentProject?.id || 'test-project',
          }),
        }).then(r => r.json()),

        // API #3: /readiness
        fetch(`${API_BASE}/readiness?dataset_id=${selectedDataset}`).then(r => r.json()),
      ]);

      // Process results
      if (insightsResult.status === 'fulfilled') {
        console.log('✅ Insights:', insightsResult.value);
        setEdaInsightsData(insightsResult.value);
      } else {
        console.error('❌ Insights failed:', insightsResult.reason);
      }

      if (recommendationsResult.status === 'fulfilled') {
        console.log('✅ Recommendations:', recommendationsResult.value);
        setEdaRecommendationsData(recommendationsResult.value);
      } else {
        console.error('❌ Recommendations failed:', recommendationsResult.reason);
      }

      if (readinessResult.status === 'fulfilled') {
        console.log('✅ Readiness:', readinessResult.value);
        setEdaReadinessData(readinessResult.value);
      } else {
        console.error('❌ Readiness failed:', readinessResult.reason);
      }
      
      setEdaLoading(false);
      
      // Step 2: If Deep AI mode, call /ask
      if (useLLM) {
        setEdaLoadingAsk(true);
        
        const question = additionalContext.trim() || `Analyze my ${datasetName} dataset and provide key insights and recommendations.`;
        
        console.log('📡 Calling /ask API with question:', question);
        const askResponse = await fetch(`${API_BASE}/ask`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            screen: 'eda',
            question,
            dataset_id: selectedDataset,
            project_id: currentProject?.id || 'test-project',
            user_id: 'ashok',
            use_llm: 'always',
          }),
        });

        if (!askResponse.ok) {
          const errorText = await askResponse.text();
          console.error('❌ Ask API Error:', askResponse.status, errorText);
          throw new Error(`Ask API returned ${askResponse.status}`);
        }
        
        const askData = await askResponse.json();
        console.log('✅ AI answer received:', askData);
        setEdaAskData(askData);
        setEdaLoadingAsk(false);
        
        toast.success('Deep AI analysis complete');
      } else {
        toast.success('Rules analysis complete');
      }
    } catch (error) {
      console.error('❌ EDA analysis failed:', error);
      toast.error(error instanceof Error ? error.message : 'Analysis failed. Please try again.');
      setEdaLoading(false);
      setEdaLoadingAsk(false);
    }
  };

  // ============================================================================
  // TAB 4: PREDICTIONS EXPLAINER
  // ============================================================================

  const handleAnalyzePredictions = async () => {
    if (!selectedModel) {
      toast.error('Please select a model first');
      return;
    }

    setPredictionsLoading(true);
    
    try {
      // TODO: Replace with real API call
      // const response = await fetch(`${API_BASE}/predictions/explain`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     model_id: selectedModel,
      //     project_id: currentProject?.id,
      //   }),
      // });
      // const data = await response.json();
      
      // Mock delay to simulate API
      await new Promise(resolve => setTimeout(resolve, 1500));
      setPredictionsData(MOCK_PREDICTIONS_DATA);
      toast.success('Prediction analysis complete');
    } catch (error) {
      toast.error('Failed to analyze predictions');
      console.error(error);
    } finally {
      setPredictionsLoading(false);
    }
  };

  // ============================================================================
  // TAB 5: MODEL MONITORING
  // ============================================================================

  const handleAnalyzeDrift = async () => {
    if (!monitoringModelId) {
      toast.error('Please select a deployed model first');
      return;
    }

    setDriftLoading(true);
    
    try {
      // TODO: Replace with real API call
      // const response = await fetch(`${API_BASE}/monitoring/drift?model_id=${monitoringModelId}`, {
      //   method: 'GET',
      //   headers: { 'Content-Type': 'application/json' },
      // });
      // const data = await response.json();
      
      await new Promise(resolve => setTimeout(resolve, 1800));
      setDriftData(MOCK_DRIFT_DATA);
      toast.success('Drift analysis complete');
    } catch (error) {
      toast.error('Failed to analyze drift');
      console.error(error);
    } finally {
      setDriftLoading(false);
    }
  };

  // ============================================================================
  // TAB 3: ML FLOW CONFIG
  // ============================================================================

  const handleGenerateConfig = async () => {
    if (!automlDatasetId) {
      toast.error('Please select a dataset first');
      return;
    }

    setAutomlLoading(true);
    
    try {
      // TODO: Replace with real API call
      // const response = await fetch(`${API_BASE}/automl/config`, {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     dataset_id: automlDatasetId,
      //     project_id: currentProject?.id,
      //   }),
      // });
      // const data = await response.json();
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      setAutomlData(MOCK_AUTOML_DATA);
      toast.success('AutoML configuration generated');
    } catch (error) {
      toast.error('Failed to generate config');
      console.error(error);
    } finally {
      setAutomlLoading(false);
    }
  };

  const handleCopyConfig = () => {
    if (!automlData?.config_json) return;
    navigator.clipboard.writeText(JSON.stringify(automlData.config_json, null, 2));
    setCopiedConfig(true);
    toast.success('Configuration copied to clipboard');
    setTimeout(() => setCopiedConfig(false), 2000);
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="h-full flex flex-col bg-gray-50/50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">AI Insights</h1>
            <p className="text-sm text-gray-500 mt-1">
              AI-powered analysis across your ML workflow
            </p>
          </div>
          <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
            <Sparkles className="w-3 h-3 mr-1" />
            Powered by Claude
          </Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
        <div className="bg-white border-b border-gray-200 px-6">
          <TabsList className="bg-transparent h-auto p-0 gap-1">
            <TabsTrigger
              value="agent"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Brain className="w-4 h-4 mr-2" />
              Agent Control Center
            </TabsTrigger>
            <TabsTrigger
              value="eda"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Database className="w-4 h-4 mr-2" />
              EDA
            </TabsTrigger>
            <TabsTrigger
              value="features"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Zap className="w-4 h-4 mr-2" />
              Feature Engineering
            </TabsTrigger>
            <TabsTrigger
              value="mlflow"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Settings className="w-4 h-4 mr-2" />
              Registered Models
            </TabsTrigger>
            <TabsTrigger
              value="predictions"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Target className="w-4 h-4 mr-2" />
              Predictions
            </TabsTrigger>
            <TabsTrigger
              value="monitoring"
              className="data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border-b-2 data-[state=active]:border-purple-600 rounded-none px-4 py-3"
            >
              <Activity className="w-4 h-4 mr-2" />
              Monitoring
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-auto">
          {/* TAB 0: AGENT CONTROL CENTER */}
          <TabsContent value="agent" className="h-full m-0">
            <AIAgentDashboard />
          </TabsContent>

          {/* TAB 1: EDA */}
          <TabsContent value="eda" className="h-full m-0">
            <EDAWithTreeNav
              datasets={[...mergedDatasets, ...datasets]}
              selectedDataset={datasets.find(d => d.id === selectedDataset) || mergedDatasets.find(d => d.id === selectedDataset) || null}
              onDatasetSelect={(dataset) => setSelectedDataset(dataset.id)}
              edaInsightsData={edaInsightsData}
              edaRecommendationsData={edaRecommendationsData}
              edaAskData={edaAskData}
              isDeepAIMode={edaIsDeepAIMode}
              onRunRulesAnalysis={() => handleEdaAnalyze(false)}
              onRunDeepAI={(question) => {
                if (question) {
                  setAdditionalContext(question);
                  // Need to call after state update
                  setTimeout(() => handleEdaAnalyze(true), 0);
                } else {
                  handleEdaAnalyze(true);
                }
              }}
              isLoadingInsights={edaLoading}
              isLoadingAsk={edaLoadingAsk}
              additionalContext={additionalContext}
              onAdditionalContextChange={setAdditionalContext}
            />
          </TabsContent>

          {/* TAB 4: PREDICTIONS EXPLAINER */}
          <TabsContent value="predictions" className="h-full m-0 p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              {/* Controls */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-purple-600" />
                    Prediction Explainer
                  </CardTitle>
                  <CardDescription>
                    Understand why your model makes specific predictions
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Select value={selectedModel} onValueChange={setSelectedModel}>
                      <SelectTrigger className="w-[300px]">
                        <SelectValue placeholder="Select trained model..." />
                      </SelectTrigger>
                      <SelectContent>
                        {mockModels
                          .filter(m => m.status === 'trained')
                          .map(model => (
                            <SelectItem key={model.id} value={model.id}>
                              {model.name} ({(model.accuracy * 100).toFixed(1)}% acc)
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={handleAnalyzePredictions}
                      disabled={!selectedModel || predictionsLoading}
                    >
                      {predictionsLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 mr-2" />
                          Explain Predictions
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Results */}
              {predictionsData && (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-4 gap-4">
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Overall Accuracy
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                          {(predictionsData.overall_accuracy * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {predictionsData.total_predictions - predictionsData.errors} / {predictionsData.total_predictions} correct
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Total Errors
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                          {predictionsData.errors}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          {((predictionsData.errors / predictionsData.total_predictions) * 100).toFixed(1)}% error rate
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          False Positives
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-amber-600">
                          {predictionsData.ai_insights.false_positives}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Predicted 1, Actual 0
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          False Negatives
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                          {predictionsData.ai_insights.false_negatives}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Predicted 0, Actual 1
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* AI Insights */}
                  <Card className="border-purple-200 bg-purple-50/30">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Brain className="w-5 h-5 text-purple-600" />
                        AI Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">🎯 Top Issue</h4>
                        <p className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-purple-200">
                          {predictionsData.ai_insights.top_issue}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">💡 Recommendation</h4>
                        <p className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-purple-200">
                          {predictionsData.ai_insights.recommendation}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">🔍 Missing Features</h4>
                        <div className="flex flex-wrap gap-2">
                          {predictionsData.ai_insights.feature_gaps.map((feature: string) => (
                            <Badge key={feature} variant="outline" className="bg-white border-purple-300">
                              {feature}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Error Examples */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Error Analysis</CardTitle>
                      <CardDescription>
                        Detailed explanation of specific prediction errors
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {predictionsData.explanations.map((exp: PredictionExplanation) => (
                        <Card key={exp.row_id} className="border-red-200 bg-red-50/30">
                          <CardHeader className="pb-3">
                            <div className="flex items-center justify-between">
                              <CardTitle className="text-sm font-mono">
                                Row: {exp.row_id}
                              </CardTitle>
                              <Badge variant="destructive">
                                Error: Predicted {exp.predicted}, Actual {exp.actual}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div>
                              <h5 className="text-xs font-semibold text-gray-600 mb-2">
                                Top Contributing Features
                              </h5>
                              <div className="space-y-2">
                                {exp.top_features.map(feature => (
                                  <div
                                    key={feature.name}
                                    className="flex items-center justify-between bg-white rounded p-2 text-sm"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono text-gray-900">{feature.name}</span>
                                      <Badge variant="outline" className="text-xs">
                                        {feature.value}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs text-gray-500">
                                        importance: {(feature.importance * 100).toFixed(0)}%
                                      </span>
                                      <Badge
                                        variant={feature.contribution === 'positive' ? 'default' : 'secondary'}
                                        className="text-xs"
                                      >
                                        {feature.contribution}
                                      </Badge>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                            <div className="bg-white rounded-lg p-3 border border-red-200">
                              <p className="text-sm text-gray-800">
                                <strong className="text-red-700">Why it failed:</strong>{' '}
                                {exp.explanation}
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>

          {/* TAB 2: FEATURE ENGINEERING */}
          <TabsContent value="features" className="h-full m-0 p-0">
            <FeatureEngineeringTab 
              currentProjectId={currentProject?.id}
              currentDatasetId={featuresDatasetId}
              datasets={datasets}
              datasetsLoading={datasetsLoading}
              collections={multiTableCollections}
              collectionsLoading={collectionsLoading}
            />
          </TabsContent>

          {/* TAB 5: MODEL MONITORING */}
          <TabsContent value="monitoring" className="h-full m-0 p-6">
            <div className="max-w-6xl mx-auto space-y-6">
              {/* Controls */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-purple-600" />
                    Model Monitoring
                  </CardTitle>
                  <CardDescription>
                    Detect and diagnose data drift in production models
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-3">
                    <Select value={monitoringModelId} onValueChange={setMonitoringModelId}>
                      <SelectTrigger className="w-[300px]">
                        <SelectValue placeholder="Select deployed model..." />
                      </SelectTrigger>
                      <SelectContent>
                        {mockModels
                          .filter(m => m.status === 'deployed')
                          .map(model => (
                            <SelectItem key={model.id} value={model.id}>
                              {model.name} (deployed)
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={handleAnalyzeDrift}
                      disabled={!monitoringModelId || driftLoading}
                    >
                      {driftLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Brain className="w-4 h-4 mr-2" />
                          Analyze Drift
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Results */}
              {driftData && (
                <>
                  {/* Status Cards */}
                  <div className="grid grid-cols-4 gap-4">
                    <Card className={driftData.drift_detected ? 'border-red-300' : 'border-green-300'}>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Drift Status
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-2">
                          {driftData.drift_detected ? (
                            <>
                              <AlertCircle className="w-6 h-6 text-red-600" />
                              <span className="text-lg font-bold text-red-600">Detected</span>
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="w-6 h-6 text-green-600" />
                              <span className="text-lg font-bold text-green-600">Healthy</span>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Baseline Accuracy
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                          {(driftData.baseline_accuracy * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Deployed: {driftData.deployed_date}
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Current Accuracy
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                          {(driftData.current_accuracy * 100).toFixed(1)}%
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Last 7 days
                        </p>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium text-gray-600">
                          Accuracy Drop
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-bold text-red-600">
                          {driftData.accuracy_drop}%
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                          Below threshold
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* AI Analysis */}
                  <Card className="border-purple-200 bg-purple-50/30">
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Brain className="w-5 h-5 text-purple-600" />
                        AI Root Cause Analysis
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">🔍 Root Cause</h4>
                        <p className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-purple-200">
                          {driftData.root_cause}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 mb-2">💡 Recommendation</h4>
                        <div className="bg-white rounded-lg p-3 border border-purple-200 space-y-2">
                          <p className="text-sm text-gray-700">
                            <strong>Solution:</strong> {driftData.recommendation.solution}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-gray-600">
                            <span>⏱️ Time: {driftData.recommendation.estimated_time}</span>
                            <span>📊 Expected: {driftData.recommendation.expected_accuracy}</span>
                            <Badge variant="destructive" className="text-xs">
                              Priority: {driftData.recommendation.priority}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Drift Details */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Feature Drift Details</CardTitle>
                      <CardDescription>
                        Distribution changes in input features
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {driftData.alerts.map((alert: DriftAlert) => {
                        const severityColors = {
                          critical: 'border-red-300 bg-red-50/50',
                          warning: 'border-amber-300 bg-amber-50/50',
                          info: 'border-blue-300 bg-blue-50/50',
                        };

                        const severityBadges = {
                          critical: 'destructive',
                          warning: 'secondary',
                          info: 'outline',
                        };

                        return (
                          <Card key={alert.feature} className={severityColors[alert.severity]}>
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-sm font-mono">
                                  {alert.feature}
                                </CardTitle>
                                <div className="flex items-center gap-2">
                                  <Badge variant={severityBadges[alert.severity] as any}>
                                    {alert.severity}
                                  </Badge>
                                  <Badge variant="outline">
                                    Drift: {(alert.drift_score * 100).toFixed(0)}%
                                  </Badge>
                                </div>
                              </div>
                            </CardHeader>
                            <CardContent>
                              <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                  <p className="text-xs text-gray-600 mb-1">Baseline</p>
                                  <p className="font-mono">
                                    μ = {alert.old_mean?.toFixed(2)}, σ = {alert.old_std?.toFixed(2)}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-gray-600 mb-1">Current</p>
                                  <p className="font-mono">
                                    μ = {alert.new_mean?.toFixed(2)}, σ = {alert.new_std?.toFixed(2)}
                                  </p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </CardContent>
                  </Card>
                </>
              )}
            </div>
          </TabsContent>

          {/* TAB 3: REGISTERED MODELS */}
          <TabsContent value="mlflow" className="h-full m-0">
            <RegisteredModelsTab
              currentProjectId={currentProject?.id}
              currentUserId={currentProject?.userId}
            />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}