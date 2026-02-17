# 🚀 Quick Start: Add AI to Any Screen in 3 Steps

## Step 1: Import Components

```tsx
import { AIInsightsSidebar } from './agent/AIInsightsSidebar';
import { FloatingAIChat } from './agent/FloatingAIChat';
```

## Step 2: Wrap Your Layout

```tsx
// BEFORE (your existing code)
export function YourScreen() {
  return (
    <div className="space-y-6">
      {/* Your content */}
    </div>
  );
}

// AFTER (with AI)
export function YourScreen() {
  return (
    <div className="flex gap-6">
      {/* Main content - 70% */}
      <div className="flex-1 space-y-6">
        {/* Your existing content unchanged */}
      </div>

      {/* AI sidebar - 30% */}
      <div className="w-96 shrink-0">
        <AIInsightsSidebar
          screen="eda"  // Change based on your screen
          dataset_id={selectedDataset}
          use_llm="auto"
        />
      </div>

      {/* Floating chat */}
      <FloatingAIChat
        screen="eda"  // Change based on your screen
        dataset_id={selectedDataset}
      />
    </div>
  );
}
```

## Step 3: Configure Screen Type

Change the `screen` prop based on your component:

| Your Screen | Use screen= |
|-------------|-------------|
| Dashboard.tsx | `"dashboard"` |
| EDA*.tsx | `"eda"` |
| *Training*.tsx | `"training"` |
| *Evaluation*.tsx | `"evaluation"` |
| *Deployment*.tsx | `"deployment"` |
| *Registry*.tsx | `"registry"` |
| *Prediction*.tsx | `"predictions"` |
| *Monitoring*.tsx | `"monitoring"` |

---

## That's It! 🎉

Your screen now has:
- ✅ AI-powered insights sidebar
- ✅ Floating conversational chat
- ✅ Automatic caching
- ✅ Error handling
- ✅ Beautiful animations
- ✅ Context-aware help

---

## Optional: Add Validation Gate (for Training/Deployment)

```tsx
import { useState } from 'react';
import { useValidation } from '../../hooks/useAgent';
import { ValidationModal } from './agent/ValidationModal';

export function TrainingScreen() {
  const [showValidation, setShowValidation] = useState(false);
  const { validate, result } = useValidation();

  const handleStartTraining = async () => {
    // Validate first
    await validate({
      action: 'start_training',
      screen: 'training',
      dataset_id: datasetId,
    });
    setShowValidation(true);
  };

  return (
    <>
      <Button onClick={handleStartTraining}>
        Start Training
      </Button>

      <ValidationModal
        open={showValidation}
        onOpenChange={setShowValidation}
        validation={result}
        onProceed={() => {/* Actually start training */}}
      />
    </>
  );
}
```

---

## Optional: Add Readiness Badge to Header

```tsx
import { useReadiness } from '../../hooks/useAgent';
import { ReadinessBadge } from './agent/ReadinessGauge';

export function EDAScreen() {
  const { score, verdict } = useReadiness(datasetId);

  return (
    <div className="flex items-center justify-between">
      <h1>Exploratory Data Analysis</h1>
      {score && <ReadinessBadge score={score} verdict={verdict} />}
    </div>
  );
}
```

---

## Real-World Examples

### ✅ Example 1: Dashboard

```tsx
<div className="flex gap-6">
  <div className="flex-1 space-y-6">
    {/* Your stats, charts, projects list */}
  </div>
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="dashboard"
      project_id={currentProject?.id}
      use_llm="never"  // Fast & free
    />
  </div>
  <FloatingAIChat screen="dashboard" />
</div>
```

### ✅ Example 2: EDA with Readiness

```tsx
const { score, verdict } = useReadiness(selectedDataset);

<div className="flex gap-6">
  {/* Header with readiness badge */}
  <div className="flex items-center gap-3">
    <h1>EDA</h1>
    {score && <ReadinessBadge score={score} verdict={verdict} />}
  </div>

  {/* Main EDA content */}
  <div className="flex-1">
    {/* Your charts, stats, correlations */}
  </div>

  {/* AI insights */}
  <div className="w-96 shrink-0">
    <AIInsightsSidebar
      screen="eda"
      dataset_id={selectedDataset}
      use_llm="auto"  // Smart
      showReadiness={true}
    />
  </div>
  <FloatingAIChat screen="eda" dataset_id={selectedDataset} />
</div>
```

### ✅ Example 3: Training with Validation

```tsx
const { validate, result } = useValidation();
const { algorithms } = useRecommendations({
  screen: 'training',
  dataset_id: datasetId,
  extra: { target_column: targetColumn },
});

// Show AI recommendations
{algorithms.map(algo => (
  <Alert key={algo.algorithm}>
    <strong>{algo.algorithm}</strong>
    <p>{algo.reason}</p>
  </Alert>
))}

// Validate before training
<Button onClick={async () => {
  await validate({ action: 'start_training', ... });
  setShowValidation(true);
}}>
  Train Model
</Button>

<ValidationModal ... />
<AIInsightsSidebar screen="training" ... />
<FloatingAIChat screen="training" ... />
```

---

## 🎨 Layout Recommendations

### Full-Width Screens (Dashboard, Data)
```tsx
// 70% content + 30% sidebar
<div className="flex gap-6">
  <div className="flex-1">...</div>
  <div className="w-96 shrink-0">
    <AIInsightsSidebar ... />
  </div>
</div>
```

### Tall Content (EDA, Evaluation)
```tsx
// Sticky sidebar
<div className="flex gap-6">
  <div className="flex-1 space-y-6">...</div>
  <div className="w-96 shrink-0">
    <AIInsightsSidebar className="sticky top-6" ... />
  </div>
</div>
```

### Compact Screens (Predictions, Registry)
```tsx
// Chat only (no sidebar)
<div className="space-y-6">
  {/* Your content */}
  <FloatingAIChat ... />
</div>
```

---

## 🔧 Configuration Reference

### Screen Types
```typescript
type ScreenType =
  | 'dashboard' | 'data' | 'eda' | 'mlflow'
  | 'training' | 'evaluation' | 'registry'
  | 'deployment' | 'predictions' | 'monitoring';
```

### LLM Usage
```typescript
type LLMUsage = 'auto' | 'always' | 'never';

// Recommendations:
dashboard:   'never'   // Fast, frequent, free
eda:         'auto'    // Smart: LLM for complex data
training:    'auto'    // Smart: LLM for complex configs
evaluation:  'always'  // High-stakes
deployment:  'always'  // Production-critical
monitoring:  'always'  // Production-critical
```

### Action Types (for validation)
```typescript
type ActionType =
  | 'start_training'
  | 'deploy_model'
  | 'promote_to_prod'
  | 'retrain_model'
  | 'change_threshold';
```

---

## 📦 What You Get

✅ **Automatic Insights** - No configuration needed
✅ **Smart Caching** - 5-minute cache, request deduplication
✅ **Error Handling** - Graceful fallbacks
✅ **Loading States** - Beautiful skeletons
✅ **Responsive Design** - Works on all screen sizes
✅ **Feedback Loop** - 👍/👎 on insights
✅ **Contextual Chat** - Screen-aware Q&A
✅ **Beautiful UX** - Gradient designs, smooth animations

---

## 🎯 Common Questions

**Q: Will this slow down my screen?**
A: No! Insights load asynchronously. Your main content loads immediately.

**Q: What if the agent is offline?**
A: Components degrade gracefully and show "Try Again" buttons.

**Q: Can I customize the colors?**
A: Yes! All components use Tailwind classes. Easy to customize.

**Q: Does this work with my existing code?**
A: Yes! Components are completely non-invasive. Just add them to your JSX.

**Q: How much does it cost?**
A: Depends on `use_llm` setting:
- `"never"` = Free
- `"auto"` = $0-0.02 per request
- `"always"` = ~$0.02 per request

**Q: Can I disable specific features?**
A: Yes! Just don't render that component. Everything is modular.

---

## 🚨 Important Notes

1. **Dataset ID Required** - Most features need a valid dataset_id
2. **Agent Must Be Running** - Verify at `http://192.168.1.147:8001/api/v1/agent/health`
3. **CORS Configured** - Already set up for localhost:3000
4. **Motion Package** - Already installed for animations

---

## 🎉 Start Here

**Easiest Integration:** Dashboard
- No validation needed
- Fast (use_llm="never")
- High visibility

**Highest Impact:** EDA
- Users spend most time here
- Readiness gauge is valuable
- Smart LLM usage

**Most Critical:** Training
- Validation prevents mistakes
- Algorithm recommendations
- Feature selection advice

---

**Ready to go! Copy the patterns above and you're done.** 🚀

**Need help?** Check:
- `/AGENT_INTEGRATION_GUIDE.md` - Full guide
- `/AGENT_INTEGRATION_COMPLETE.md` - Complete summary
- `/src/app/components/examples/*WithAI_Example.tsx` - Working examples
