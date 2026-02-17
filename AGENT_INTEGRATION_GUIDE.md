# GenAI ML Agent Engine - Integration Guide

## 🚀 Quick Start

The AI Agent Engine is now fully integrated with comprehensive TypeScript support, React hooks, and beautiful UI components.

## 📦 What's Included

### 1. **Service Layer**
- `/src/services/agent/agentService.ts` - Main service with request deduplication and caching
- `/src/services/agent/types.ts` - Complete TypeScript type definitions

### 2. **React Hooks**
- `/src/hooks/useAgent.ts` - Six custom hooks:
  - `useInsights()` - Get AI insights for any screen
  - `useAIChat()` - Multi-turn conversational AI
  - `useValidation()` - Pre-action validation gate
  - `useRecommendations()` - Algorithm recommendations
  - `useReadiness()` - Data readiness score
  - `useFeedback()` - Record user feedback
  - `useAgentHealth()` - Check agent health

### 3. **UI Components**
- `/src/app/components/agent/InsightCard.tsx` - Display individual insights
- `/src/app/components/agent/ReadinessGauge.tsx` - Circular readiness gauge
- `/src/app/components/agent/ValidationModal.tsx` - Pre-action validation modal
- `/src/app/components/agent/FloatingAIChat.tsx` - Floating chat assistant
- `/src/app/components/agent/AIInsightsSidebar.tsx` - Full insights sidebar

## 🎯 Integration Patterns

### Pattern 1: Add Insights Sidebar (Recommended for EDA, Dashboard)

```tsx
import { AIInsightsSidebar } from './agent/AIInsightsSidebar';
import { FloatingAIChat } from './agent/FloatingAIChat';

export function YourComponent() {
  const { currentProject } = useProject();
  const [selectedDataset, setSelectedDataset] = useState<string>('');

  return (
    <div className="flex gap-6 h-full">
      {/* Main Content - 70% */}
      <div className="flex-1 space-y-6">
        {/* Your existing content */}
      </div>

      {/* AI Insights Sidebar - 30% */}
      <div className="w-96 shrink-0">
        <AIInsightsSidebar
          screen="eda"
          dataset_id={selectedDataset}
          project_id={currentProject?.id}
          use_llm="auto"
          showReadiness={true}
        />
      </div>

      {/* Floating AI Chat */}
      <FloatingAIChat
        screen="eda"
        dataset_id={selectedDataset}
        project_id={currentProject?.id}
      />
    </div>
  );
}
```

### Pattern 2: Validation Gate (For Training, Deployment)

```tsx
import { useState } from 'react';
import { useValidation } from '../../hooks/useAgent';
import { ValidationModal } from './agent/ValidationModal';

export function TrainingComponent() {
  const [showValidation, setShowValidation] = useState(false);
  const { validate, result, loading } = useValidation();

  const handleStartTraining = async () => {
    // Validate before training
    const validation = await validate({
      action: 'start_training',
      screen: 'training',
      dataset_id: datasetId,
      project_id: projectId,
      extra: {
        target_column: targetColumn,
        algorithm: selectedAlgorithm,
      },
    });

    setShowValidation(true);
  };

  const handleProceed = () => {
    // User confirmed, proceed with training
    startTrainingJob();
  };

  return (
    <>
      <Button onClick={handleStartTraining}>
        Train Model
      </Button>

      <ValidationModal
        open={showValidation}
        onOpenChange={setShowValidation}
        validation={result}
        loading={loading}
        actionLabel="Start Training"
        onProceed={handleProceed}
      />
    </>
  );
}
```

### Pattern 3: Floating Chat Only (For any screen)

```tsx
import { FloatingAIChat } from './agent/FloatingAIChat';

export function AnyComponent() {
  return (
    <>
      {/* Your content */}
      <div>...</div>

      {/* Add floating chat */}
      <FloatingAIChat
        screen="predictions"
        model_id={currentModelId}
      />
    </>
  );
}
```

### Pattern 4: Inline Insights (Compact)

```tsx
import { useInsights, useFeedback } from '../../hooks/useAgent';
import { InsightsList } from './agent/InsightCard';

export function CompactInsights() {
  const { insights, loading } = useInsights({
    screen: 'evaluation',
    model_id: modelId,
    use_llm: 'always',
  });

  const { submitFeedback } = useFeedback();

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton />
        ) : (
          <InsightsList
            insights={insights}
            onFeedback={submitFeedback}
            filterSeverity="critical"
            maxHeight="300px"
          />
        )}
      </CardContent>
    </Card>
  );
}
```

## 📋 Screen-Specific Integration Guide

### EDA Screen

```tsx
<AIInsightsSidebar
  screen="eda"
  dataset_id={selectedDataset}
  use_llm="auto"  // Smart: uses LLM only for complex datasets
  showReadiness={true}  // Show readiness gauge
/>
```

### Training Screen

```tsx
// 1. Get recommendations
const { algorithms, featureSelection } = useRecommendations({
  screen: 'training',
  dataset_id: datasetId,
  extra: { target_column: targetColumn },
});

// 2. Show insights
<AIInsightsSidebar
  screen="training"
  dataset_id={datasetId}
  project_id={projectId}
  use_llm="auto"
/>

// 3. Validate before training
const { validate } = useValidation();
await validate({
  action: 'start_training',
  screen: 'training',
  dataset_id: datasetId,
  extra: { target_column, algorithm },
});
```

### Evaluation Screen

```tsx
<AIInsightsSidebar
  screen="evaluation"
  project_id={projectId}
  model_id={modelId}
  use_llm="always"  // Always use LLM for high-stakes evaluation
/>
```

### Deployment Screen

```tsx
// Validate before deploying
const { validate } = useValidation();
const validation = await validate({
  action: 'deploy_model',
  screen: 'deployment',
  project_id: projectId,
  model_id: modelId,
});

if (!validation.can_proceed) {
  // Show blockers
  <ValidationModal ... />
}
```

### Dashboard Screen

```tsx
<AIInsightsSidebar
  screen="dashboard"
  project_id={projectId}
  use_llm="never"  // Fast, no cost for dashboard
/>
```

## 🎨 UI Component Examples

### Readiness Gauge

```tsx
import { ReadinessGauge, ReadinessBadge } from './agent/ReadinessGauge';
import { useReadiness } from '../../hooks/useAgent';

// Full gauge
const { score, components, verdict, suggestions } = useReadiness(datasetId);
<ReadinessGauge
  data={{ overall_score: score, components, verdict, suggestions }}
  size="md"
  showDetails={true}
/>

// Compact badge
<ReadinessBadge
  score={score}
  verdict={verdict}
  size="sm"
  showLabel={true}
/>
```

### Insight Cards

```tsx
import { InsightCard, InsightsList } from './agent/InsightCard';

// Single insight
<InsightCard
  insight={insight}
  onFeedback={(ruleId, helpful) => submitFeedback(ruleId, helpful)}
  defaultExpanded={true}
  showFeedback={true}
/>

// List of insights (auto-sorted by severity)
<InsightsList
  insights={insights}
  onFeedback={submitFeedback}
  filterSeverity="all"  // 'all' | 'critical' | 'warning' | 'tip' | 'success'
  showEmpty={true}
  maxHeight="600px"
/>
```

## 🔧 Configuration

### Agent Base URL

Already configured in `/src/config/environment.ts`:

```typescript
agent: {
  baseURL: 'http://192.168.1.147:8001',
  timeout: 30000,
}
```

Override with environment variable:
```bash
VITE_AGENT_URL=http://your-agent-url:8001
```

### LLM Usage Strategy

```typescript
// Per-screen recommendations:
const LLM_STRATEGY = {
  dashboard:   'never',     // Fast, frequent, $0
  data:        'never',     // Simple listing
  eda:         'auto',      // Smart: LLM only for complex data
  training:    'auto',      // Smart: LLM for complex configs
  evaluation:  'always',    // High-stakes: always use Claude
  deployment:  'always',    // Production: always use Claude
  monitoring:  'always',    // Production: always use Claude
  registry:    'never',     // Listing only
  predictions: 'never',     // Quick reference
};
```

## 🚦 Best Practices

### 1. **Non-Blocking UI**
- Insights load asynchronously
- Main content never waits for AI
- Always show loading skeletons

### 2. **Smart Caching**
- Insights cached for 5 minutes
- Request deduplication prevents duplicate calls
- Invalidate cache on data changes

### 3. **Progressive Disclosure**
- Critical insights expanded by default
- Warnings/tips collapsed
- Success messages minimized

### 4. **Error Handling**
- Graceful fallback if agent offline
- Show "Try Again" button
- Never block user workflow

### 5. **Feedback Loop**
- Add 👍/👎 on every insight card
- Records improve future insights
- Pass user_id for personalization

## 📊 Performance

### Response Times

| Endpoint      | use_llm  | Time       | Cost      |
|---------------|----------|------------|-----------|
| /insights     | never    | <50ms      | $0.00     |
| /insights     | auto     | 50ms-15s   | $0-0.02   |
| /insights     | always   | 8-15s      | ~$0.02    |
| /ask          | always   | 8-15s      | ~$0.01    |
| /validate     | N/A      | <50ms      | $0.00     |
| /recommend    | N/A      | <50ms      | $0.00     |
| /readiness    | N/A      | <50ms      | $0.00     |

### Cache Strategy

```typescript
// Invalidate cache on data changes
import { agentService } from '../services/agent/agentService';

// After dataset upload/update
agentService.invalidateCache('insights');
agentService.invalidateCache('readiness');

// After training completion
agentService.invalidateCache();  // Clear all
```

## 🎯 Example: Complete EDA Integration

See `/src/app/components/EDA_WITH_AI_EXAMPLE.tsx` for a complete working example.

## 🐛 Troubleshooting

### Agent Not Responding
```typescript
import { useAgentHealth } from '../../hooks/useAgent';

const { isHealthy, checkHealth } = useAgentHealth(true);

if (!isHealthy) {
  // Show offline message
  // Disable AI features
}
```

### CORS Issues
Agent already configured with CORS:
```
CORS_ORIGINS=http://localhost:8000,http://localhost:3000,*
```

### Timeout Issues
Increase timeout in service:
```typescript
const DEFAULT_TIMEOUT = 60000; // 60 seconds for slow LLM calls
```

## 📚 API Reference

Full API documentation available in:
- Service: `/src/services/agent/agentService.ts`
- Types: `/src/services/agent/types.ts`
- Hooks: `/src/hooks/useAgent.ts`

## 🎉 Next Steps

1. ✅ Add `AIInsightsSidebar` to EDA screen
2. ✅ Add `FloatingAIChat` globally
3. ✅ Add validation gates to Training
4. ✅ Add validation gates to Deployment
5. ✅ Add insights to Dashboard
6. ✅ Add insights to Evaluation
7. ✅ Test with real datasets

## 💡 Tips

- Start with `use_llm="auto"` - it's smart about when to use Claude
- Add floating chat to every screen - it's contextual
- Use validation gates before ANY destructive action
- Show readiness gauge on data screens
- Collect feedback to improve insights over time

---

**Need Help?** Check the example implementations in:
- EDA: See integration example below
- Training: See validation pattern
- Chat: Always available floating button
