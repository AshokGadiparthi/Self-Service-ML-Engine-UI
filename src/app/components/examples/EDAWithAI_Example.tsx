/**
 * 🤖 AI-Enhanced EDA Example
 * Complete example showing AI integration with EDA screen
 */

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { LineChart, Download, RefreshCw } from 'lucide-react';
import { AIInsightsSidebar } from '../agent/AIInsightsSidebar';
import { FloatingAIChat } from '../agent/FloatingAIChat';
import { ReadinessBadge } from '../agent/ReadinessGauge';
import { useProject } from '../../../contexts/ProjectContext';
import { useDatasets } from '../../../hooks/useDatasets';
import { useReadiness } from '../../../hooks/useAgent';

export function EDAWithAI() {
  const { currentProject } = useProject();
  const { datasets } = useDatasets(currentProject?.id);
  const [selectedDataset, setSelectedDataset] = useState<string>('');
  const [targetColumn, setTargetColumn] = useState('');

  // Get readiness score for header display
  const { score, verdict } = useReadiness(selectedDataset, !!selectedDataset);

  return (
    <div className="space-y-6">
      {/* Header with Readiness Badge */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 rounded-lg flex items-center justify-center shadow-lg">
            <LineChart className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
              Exploratory Data Analysis
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <p className="text-muted-foreground">
                AI-powered data profiling & insights
              </p>
              {score && (
                <ReadinessBadge
                  score={score}
                  verdict={verdict}
                  size="sm"
                  showLabel={false}
                />
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Dataset Selection */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Dataset</label>
              <Select value={selectedDataset} onValueChange={setSelectedDataset}>
                <SelectTrigger>
                  <SelectValue placeholder="Select dataset" />
                </SelectTrigger>
                <SelectContent>
                  {datasets?.map((dataset) => (
                    <SelectItem key={dataset.id} value={dataset.id}>
                      {dataset.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">Target Column (Optional)</label>
              <Select value={targetColumn} onValueChange={setTargetColumn}>
                <SelectTrigger>
                  <SelectValue placeholder="Select target" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="loan_status">loan_status</SelectItem>
                  <SelectItem value="default">default</SelectItem>
                  <SelectItem value="approved">approved</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content Area with AI Insights */}
      {selectedDataset && (
        <div className="flex gap-6">
          {/* EDA Results - 65% */}
          <div className="flex-1 space-y-6">
            {/* Summary Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Dataset Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Rows</p>
                    <p className="text-2xl font-bold">2,450</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Columns</p>
                    <p className="text-2xl font-bold">15</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Missing %</p>
                    <p className="text-2xl font-bold">2.3%</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Quality Score</p>
                    <p className="text-2xl font-bold">94%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Distributions */}
            <Card>
              <CardHeader>
                <CardTitle>Feature Distributions</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Your existing distribution charts */}
                <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                  <p className="text-gray-500">Distribution charts here</p>
                </div>
              </CardContent>
            </Card>

            {/* Correlations */}
            <Card>
              <CardHeader>
                <CardTitle>Correlation Matrix</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Your existing correlation heatmap */}
                <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                  <p className="text-gray-500">Correlation heatmap here</p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* AI Insights Sidebar - 35% */}
          <div className="w-96 shrink-0">
            <AIInsightsSidebar
              screen="eda"
              dataset_id={selectedDataset}
              project_id={currentProject?.id}
              use_llm="auto"  // Smart: uses LLM only for complex datasets
              showReadiness={true}  // Show readiness gauge at top
              className="sticky top-6"
            />
          </div>
        </div>
      )}

      {/* Floating AI Chat - Available everywhere */}
      <FloatingAIChat
        screen="eda"
        dataset_id={selectedDataset}
        project_id={currentProject?.id}
        use_llm="always"  // Chat always uses LLM for best answers
      />
    </div>
  );
}
