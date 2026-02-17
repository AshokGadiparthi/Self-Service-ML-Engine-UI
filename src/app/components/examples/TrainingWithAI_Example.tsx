/**
 * 🤖 AI-Enhanced Training Example
 * Shows validation gates and algorithm recommendations
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import { Play, Sparkles, CheckCircle2 } from 'lucide-react';
import { AIInsightsSidebar } from '../agent/AIInsightsSidebar';
import { FloatingAIChat } from '../agent/FloatingAIChat';
import { ValidationModal } from '../agent/ValidationModal';
import { useValidation, useRecommendations } from '../../../hooks/useAgent';
import { toast } from 'sonner';

export function TrainingWithAI() {
  const [selectedDataset, setSelectedDataset] = useState('');
  const [targetColumn, setTargetColumn] = useState('');
  const [selectedAlgorithm, setSelectedAlgorithm] = useState('');
  const [showValidation, setShowValidation] = useState(false);

  const { validate, result, loading: validating } = useValidation();

  // Get AI recommendations
  const {
    algorithms,
    featureSelection,
    loading: loadingRecs,
  } = useRecommendations({
    screen: 'training',
    dataset_id: selectedDataset,
    extra: { target_column: targetColumn },
    enabled: !!selectedDataset && !!targetColumn,
  });

  const handleStartTraining = async () => {
    // Validate before training
    try {
      const validation = await validate({
        action: 'start_training',
        screen: 'training',
        dataset_id: selectedDataset,
        extra: {
          target_column: targetColumn,
          algorithm: selectedAlgorithm,
        },
      });

      setShowValidation(true);
    } catch (error: any) {
      toast.error('Validation failed: ' + error.message);
    }
  };

  const handleProceedWithTraining = () => {
    // User confirmed validation, proceed with training
    toast.success('Starting training job...');
    // Your actual training logic here
    setShowValidation(false);
  };

  return (
    <div className="flex gap-6 h-[calc(100vh-8rem)]">
      {/* Main Content - 65% */}
      <div className="flex-1 space-y-6 overflow-auto">
        <div>
          <h1 className="text-3xl font-bold">Model Training</h1>
          <p className="text-muted-foreground mt-1">
            Configure and train your ML model with AI guidance
          </p>
        </div>

        {/* Dataset & Target Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Data Configuration</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Dataset</label>
              <Select value={selectedDataset} onValueChange={setSelectedDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="8f2b4f94-41e8-43c9-9278-ca86959bcfd4">
                    Loan Dataset (1000 rows)
                  </SelectItem>
                  <SelectItem value="e983ef9f-9e69-409c-bbdb-4b4ed77bb795">
                    Home Credit (100 rows)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Target Column</label>
              <Select value={targetColumn} onValueChange={setTargetColumn}>
                <SelectTrigger>
                  <SelectValue placeholder="Select target" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="loan_status">loan_status</SelectItem>
                  <SelectItem value="default">default</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* AI Algorithm Recommendations */}
        {algorithms.length > 0 && (
          <Card className="border-purple-200 bg-purple-50/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-purple-600" />
                AI Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {algorithms.slice(0, 3).map((algo) => (
                <Alert
                  key={algo.algorithm}
                  className="cursor-pointer hover:bg-white transition-colors"
                  onClick={() => setSelectedAlgorithm(algo.algorithm)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold">{algo.algorithm}</p>
                        <Badge
                          variant={algo.tier === 'recommended' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {algo.tier}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          Priority {algo.priority}
                        </Badge>
                      </div>
                      <AlertDescription className="text-xs">
                        {algo.reason}
                      </AlertDescription>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge variant="secondary" className="text-xs">
                          ⏱️ {algo.expected_training_time}
                        </Badge>
                        {algo.inference_latency && (
                          <Badge variant="secondary" className="text-xs">
                            🚀 {algo.inference_latency}
                          </Badge>
                        )}
                      </div>
                    </div>
                    {selectedAlgorithm === algo.algorithm && (
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                    )}
                  </div>
                </Alert>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Algorithm Selection */}
        <Card>
          <CardHeader>
            <CardTitle>Algorithm</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedAlgorithm} onValueChange={setSelectedAlgorithm}>
              <SelectTrigger>
                <SelectValue placeholder="Select algorithm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="XGBoost">XGBoost</SelectItem>
                <SelectItem value="RandomForest">Random Forest</SelectItem>
                <SelectItem value="LogisticRegression">Logistic Regression</SelectItem>
                <SelectItem value="LightGBM">LightGBM</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Feature Selection Recommendation */}
        {featureSelection && (
          <Card>
            <CardHeader>
              <CardTitle>Feature Selection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Total features:</span>
                  <Badge variant="outline">{featureSelection.total_features}</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Recommended max:</span>
                  <Badge variant="outline">{featureSelection.recommended_max}</Badge>
                </div>
                {featureSelection.to_drop.length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">To drop:</span>
                    <Badge variant="destructive">{featureSelection.to_drop.length}</Badge>
                  </div>
                )}
                {featureSelection.to_transform.length > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600">To transform:</span>
                    <Badge variant="secondary">{featureSelection.to_transform.length}</Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Train Button */}
        <Button
          size="lg"
          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
          onClick={handleStartTraining}
          disabled={!selectedDataset || !targetColumn || !selectedAlgorithm || validating}
        >
          <Play className="h-5 w-5 mr-2" />
          {validating ? 'Validating...' : 'Start Training'}
        </Button>
      </div>

      {/* AI Insights Sidebar - 35% */}
      <div className="w-96 shrink-0">
        <AIInsightsSidebar
          screen="training"
          dataset_id={selectedDataset}
          use_llm="auto"
          extra={{
            target_column: targetColumn,
            algorithm: selectedAlgorithm,
          }}
        />
      </div>

      {/* Validation Modal */}
      <ValidationModal
        open={showValidation}
        onOpenChange={setShowValidation}
        validation={result}
        loading={validating}
        actionLabel="Start Training"
        onProceed={handleProceedWithTraining}
        allowProceedOnWarning={true}
      />

      {/* Floating AI Chat */}
      <FloatingAIChat
        screen="training"
        dataset_id={selectedDataset}
      />
    </div>
  );
}
