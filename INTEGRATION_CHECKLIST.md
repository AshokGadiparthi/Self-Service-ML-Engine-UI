# 📋 AI Integration Checklist - Screen by Screen

## ✅ Integration Priority Order

1. **Dashboard** ⭐⭐⭐ (Easiest, High visibility)
2. **EDA** ⭐⭐⭐ (High value, Most time spent)
3. **Training** ⭐⭐⭐ (Critical, Validation needed)
4. **Evaluation** ⭐⭐ (High-stakes analysis)
5. **Deployment** ⭐⭐ (Critical, Validation needed)
6. **Predictions** ⭐ (Chat only)
7. **Registry** ⭐ (Chat only)
8. **Monitoring** ⭐ (Chat only)

---

## 1. Dashboard Integration

**File:** `/src/app/components/Dashboard.tsx`

### Changes Needed:
```tsx
// 1. Add imports
import { AIInsightsSidebar, FloatingAIChat } from './agent';
import { useProject } from '../../contexts/ProjectContext';

// 2. Wrap layout
<div className="flex gap-6 h-[calc(100vh-8rem)]">
  {/* Main content */}
  <div className="flex-1 overflow-auto space-y-6">
    {/* Existing dashboard content */}
  </div>

  {/* AI sidebar */}
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="dashboard"
      project_id={currentProject?.id}
      use_llm="never"
      showReadiness={false}
    />
  </div>

  {/* Floating chat */}
  <FloatingAIChat
    screen="dashboard"
    project_id={currentProject?.id}
  />
</div>
```

### Testing:
- [ ] Dashboard loads without errors
- [ ] Sidebar shows project insights
- [ ] Chat button appears bottom-right
- [ ] Chat opens/closes smoothly
- [ ] No performance impact

---

## 2. EDA (Exploratory Data Analysis) Integration

**File:** `/src/app/components/EDA_WORLD_CLASS.tsx` or equivalent

### Changes Needed:
```tsx
// 1. Add imports
import { AIInsightsSidebar, FloatingAIChat, ReadinessBadge } from './agent';
import { useReadiness } from '../../hooks/useAgent';

// 2. Add readiness to header
const { score, verdict } = useReadiness(selectedDataset, !!selectedDataset);

<div className="flex items-center gap-3">
  <h1>Exploratory Data Analysis</h1>
  {score && <ReadinessBadge score={score} verdict={verdict} size="sm" />}
</div>

// 3. Wrap main content
<div className="flex gap-6">
  {/* Main EDA content - 65% */}
  <div className="flex-1 space-y-6">
    {/* All your existing EDA charts, stats, etc. */}
  </div>

  {/* AI sidebar - 35% */}
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="eda"
      dataset_id={selectedDataset}
      project_id={currentProject?.id}
      use_llm="auto"
      showReadiness={true}
      extra={{ target_column: targetColumn }}
      className="sticky top-6"
    />
  </div>

  {/* Floating chat */}
  <FloatingAIChat
    screen="eda"
    dataset_id={selectedDataset}
    project_id={currentProject?.id}
  />
</div>
```

### Testing:
- [ ] Readiness badge appears in header
- [ ] Sidebar shows data quality insights
- [ ] Critical issues highlighted in red
- [ ] Readiness gauge displays correctly
- [ ] Chat answers EDA-specific questions
- [ ] Test with dataset: `8f2b4f94-41e8-43c9-9278-ca86959bcfd4`

---

## 3. Training Integration

**File:** `/src/app/components/*/training*.tsx` (your training component)

### Changes Needed:
```tsx
// 1. Add imports
import { useState } from 'react';
import { AIInsightsSidebar, FloatingAIChat, ValidationModal } from './agent';
import { useValidation, useRecommendations } from '../../hooks/useAgent';

// 2. Add hooks
const [showValidation, setShowValidation] = useState(false);
const { validate, result, loading: validating } = useValidation();

// Get algorithm recommendations
const { algorithms, featureSelection } = useRecommendations({
  screen: 'training',
  dataset_id: selectedDataset,
  extra: { target_column: targetColumn },
  enabled: !!selectedDataset && !!targetColumn,
});

// 3. Add validation before training
const handleStartTraining = async () => {
  const validation = await validate({
    action: 'start_training',
    screen: 'training',
    dataset_id: selectedDataset,
    project_id: currentProject?.id,
    extra: {
      target_column: targetColumn,
      algorithm: selectedAlgorithm,
    },
  });
  setShowValidation(true);
};

// 4. Update train button
<Button onClick={handleStartTraining} disabled={validating}>
  {validating ? 'Validating...' : 'Start Training'}
</Button>

// 5. Add validation modal
<ValidationModal
  open={showValidation}
  onOpenChange={setShowValidation}
  validation={result}
  loading={validating}
  actionLabel="Start Training"
  onProceed={() => {
    // Actually start training
    actuallyStartTraining();
    setShowValidation(false);
  }}
  allowProceedOnWarning={true}
/>

// 6. Show algorithm recommendations
{algorithms.length > 0 && (
  <Card className="border-purple-200 bg-purple-50/30">
    <CardHeader>
      <CardTitle>🤖 AI Recommendations</CardTitle>
    </CardHeader>
    <CardContent>
      {algorithms.slice(0, 3).map(algo => (
        <Alert key={algo.algorithm}>
          <strong>{algo.algorithm}</strong>
          <p className="text-sm">{algo.reason}</p>
          <Badge>Priority {algo.priority}</Badge>
        </Alert>
      ))}
    </CardContent>
  </Card>
)}

// 7. Add sidebar & chat
<div className="flex gap-6">
  <div className="flex-1 space-y-6">
    {/* Training config form */}
  </div>
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="training"
      dataset_id={selectedDataset}
      project_id={currentProject?.id}
      use_llm="auto"
      extra={{ target_column: targetColumn, algorithm: selectedAlgorithm }}
    />
  </div>
  <FloatingAIChat screen="training" dataset_id={selectedDataset} />
</div>
```

### Testing:
- [ ] Algorithm recommendations appear
- [ ] Validation modal blocks bad training
- [ ] Validation shows blockers/warnings
- [ ] Can proceed if only warnings
- [ ] Sidebar shows training-specific insights
- [ ] Chat answers training questions

---

## 4. Evaluation Integration

**File:** `/src/app/components/ModelEvaluation*.tsx`

### Changes Needed:
```tsx
// 1. Add imports
import { AIInsightsSidebar, FloatingAIChat } from './agent';

// 2. Add to layout
<div className="flex gap-6">
  {/* Evaluation results - metrics, charts, confusion matrix */}
  <div className="flex-1 space-y-6">
    {/* Your existing evaluation content */}
  </div>

  {/* AI sidebar */}
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="evaluation"
      project_id={currentProject?.id}
      model_id={selectedModel?.id}
      dataset_id={dataset?.id}
      use_llm="always"  // High-stakes: always use Claude
    />
  </div>

  <FloatingAIChat
    screen="evaluation"
    model_id={selectedModel?.id}
  />
</div>
```

### Testing:
- [ ] Insights analyze model performance
- [ ] Detects overfitting
- [ ] Recommends threshold adjustments
- [ ] Explains low metrics
- [ ] Chat answers evaluation questions

---

## 5. Deployment Integration

**File:** `/src/app/components/Deployment*.tsx`

### Changes Needed:
```tsx
// 1. Add imports
import { useState } from 'react';
import { AIInsightsSidebar, FloatingAIChat, ValidationModal } from './agent';
import { useValidation } from '../../hooks/useAgent';

// 2. Add validation
const [showValidation, setShowValidation] = useState(false);
const { validate, result } = useValidation();

const handleDeploy = async () => {
  await validate({
    action: 'deploy_model',
    screen: 'deployment',
    project_id: currentProject?.id,
    model_id: selectedModel?.id,
  });
  setShowValidation(true);
};

// 3. Add modal + sidebar
<ValidationModal
  open={showValidation}
  onOpenChange={setShowValidation}
  validation={result}
  actionLabel="Deploy to Production"
  onProceed={() => {
    actuallyDeploy();
    setShowValidation(false);
  }}
  allowProceedOnWarning={false}  // Strict for deployment
/>

<div className="flex gap-6">
  <div className="flex-1 space-y-6">
    {/* Deployment config */}
  </div>
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="deployment"
      project_id={currentProject?.id}
      model_id={selectedModel?.id}
      use_llm="always"  // Production-critical
    />
  </div>
  <FloatingAIChat screen="deployment" model_id={selectedModel?.id} />
</div>
```

### Testing:
- [ ] Validation blocks unsafe deployments
- [ ] Shows deployment readiness
- [ ] Risk score displayed
- [ ] Sidebar shows deployment checks
- [ ] Chat answers deployment questions

---

## 6-8. Other Screens (Predictions, Registry, Monitoring)

**For simpler screens, just add floating chat:**

```tsx
import { FloatingAIChat } from './agent';

// At the end of your component JSX
<FloatingAIChat
  screen="predictions"  // or "registry" or "monitoring"
  model_id={currentModel?.id}
/>
```

### Testing:
- [ ] Chat button appears
- [ ] Opens/closes smoothly
- [ ] Answers screen-specific questions

---

## 🧪 Testing Checklist

### Functional Tests:
- [ ] All components load without errors
- [ ] No console errors
- [ ] Insights appear within 15 seconds
- [ ] Loading skeletons show during fetch
- [ ] Error states display gracefully
- [ ] Feedback buttons (👍/👎) work
- [ ] Cache prevents duplicate calls
- [ ] Validation modals block bad actions
- [ ] Chat maintains conversation history

### Performance Tests:
- [ ] Main content loads immediately (non-blocking)
- [ ] No visible lag when opening pages
- [ ] Smooth animations (60fps)
- [ ] Memory usage acceptable
- [ ] API calls deduplicated

### UX Tests:
- [ ] Critical insights expanded by default
- [ ] Colors match severity (red/amber/blue/green)
- [ ] Readable font sizes
- [ ] Proper spacing
- [ ] Responsive on different screen sizes
- [ ] Chat button doesn't overlap content
- [ ] Sidebar scrolls independently

### Edge Cases:
- [ ] Works with no dataset selected
- [ ] Handles agent offline gracefully
- [ ] Handles empty insights
- [ ] Handles API timeout
- [ ] Works with very long dataset names
- [ ] Works with many insights (100+)

---

## 📊 Metrics to Track

### Before Integration:
- [ ] Baseline page load time
- [ ] Baseline API call count
- [ ] User complaints about data quality
- [ ] Training failures due to bad data
- [ ] Deployment issues

### After Integration:
- [ ] Page load time (should be same)
- [ ] AI API calls per session
- [ ] Insights viewed per session
- [ ] Feedback (👍 vs 👎) ratio
- [ ] Validation modal blocks (prevented errors)
- [ ] Chat usage (questions asked)
- [ ] Training success rate (should improve)
- [ ] Deployment success rate (should improve)

---

## 🎯 Success Criteria

### Minimum (MVP):
- ✅ AI components render without errors
- ✅ Insights appear on at least 3 screens
- ✅ Chat works on all screens
- ✅ No performance degradation

### Good:
- ✅ All of MVP +
- ✅ Validation gates prevent at least 1 bad action per day
- ✅ Algorithm recommendations used in 50% of training jobs
- ✅ Positive feedback ratio >70%

### Excellent:
- ✅ All of Good +
- ✅ Training success rate improves 20%
- ✅ Users report "faster workflow"
- ✅ Deployment issues reduced 50%
- ✅ Feature adoption >80%

---

## 🐛 Common Issues & Fixes

### Issue: "Agent not responding"
**Fix:** Check agent health
```tsx
curl http://192.168.1.147:8001/api/v1/agent/health
```

### Issue: "CORS error"
**Fix:** Verify CORS config in agent
```
CORS_ORIGINS=http://localhost:8000,http://localhost:3000,*
```

### Issue: "Too slow"
**Fix:** Change to `use_llm="never"` or `"auto"`

### Issue: "Too many API calls"
**Fix:** Cache is working. This is normal on first load. Reload page to see cache effect.

### Issue: "Insights not relevant"
**Fix:** Add more context in `extra` prop:
```tsx
<AIInsightsSidebar
  extra={{
    target_column: targetColumn,
    problem_type: 'classification',
    algorithm: selectedAlgorithm,
  }}
/>
```

---

## 📞 Support

**Documentation:**
- `/QUICK_START_AI_INTEGRATION.md` - 3-step guide
- `/AGENT_INTEGRATION_GUIDE.md` - Full guide
- `/AGENT_INTEGRATION_COMPLETE.md` - Complete summary

**Code Examples:**
- `/src/app/components/examples/DashboardWithAI_Example.tsx`
- `/src/app/components/examples/EDAWithAI_Example.tsx`
- `/src/app/components/examples/TrainingWithAI_Example.tsx`

**API Reference:**
- Service: `/src/services/agent/agentService.ts`
- Types: `/src/services/agent/types.ts`
- Hooks: `/src/hooks/useAgent.ts`

---

**Start with Dashboard. It's the easiest and highest visibility!** 🚀
