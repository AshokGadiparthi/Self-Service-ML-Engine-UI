# 🎨 AI Insights Dashboard - Visual Reference

## Navigation Structure

```
┌──────────────────────────────────────────────────────────────────────────┐
│  AI Insights                              ✨ Powered by Claude           │
│  AI-powered analysis across your ML workflow                              │
├──────────────────────────────────────────────────────────────────────────┤
│  📊 EDA   🎯 Predictions   ⚡ Features   📈 Monitoring   ⚙️ AutoML      │
│  [ACTIVE]──────────────────────────────────────────────────────────────  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## Tab 1: EDA (Preserved from Original)

```
┌──────────────────────────────────────────┐
│ Exploratory Data Analysis                │
│ AI-powered insights for your dataset     │
├──────────────────────────────────────────┤
│ [Select dataset ▼] [🧠 Analyze]         │
│                                          │
│ (Original EDA functionality preserved)   │
└──────────────────────────────────────────┘
```

---

## Tab 2: Predictions Explainer

```
┌──────────────────────────────────────────────────────────────────┐
│ 🎯 Prediction Explainer                                          │
│ Understand why your model makes specific predictions             │
├──────────────────────────────────────────────────────────────────┤
│ [Select trained model ▼] [🧠 Explain Predictions]               │
└──────────────────────────────────────────────────────────────────┘

AFTER ANALYSIS:

┌────────────┬────────────┬────────────┬────────────┐
│  Overall   │   Total    │   False    │   False    │
│  Accuracy  │   Errors   │  Positives │  Negatives │
│   94.0%    │     60     │     35     │     25     │
│ 940/1000 ✓ │   6.0%     │ Pred 1→0   │ Pred 0→1   │
└────────────┴────────────┴────────────┴────────────┘

┌─────────────────────────────────────────────────────────┐
│ 🧠 AI Analysis                        [Purple highlight]│
├─────────────────────────────────────────────────────────┤
│ 🎯 Top Issue                                            │
│ Over-reliance on temporal features                      │
│                                                          │
│ 💡 Recommendation                                        │
│ Add behavioral features like purchase_recency,          │
│ engagement_score to balance temporal bias               │
│                                                          │
│ 🔍 Missing Features                                      │
│ [purchase_recency] [engagement_trend] [category_pref]   │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Error Analysis                                          │
│ Detailed explanation of specific prediction errors      │
├─────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────────┐ [Red bg]  │
│ │ Row: row_234             [ERROR: 1→0]    │           │
│ │                                          │           │
│ │ Top Contributing Features                │           │
│ │ ┌────────────────────────────────────┐   │           │
│ │ │ last_login_days  45  42%  negative │   │           │
│ │ │ purchase_freq    12  28%  positive │   │           │
│ │ │ account_age     730  18%  positive │   │           │
│ │ └────────────────────────────────────┘   │           │
│ │                                          │           │
│ │ Why it failed:                           │           │
│ │ Model over-relies on last_login_days     │           │
│ │ (45 days) predicting churn, but high     │           │
│ │ purchase_frequency (12/month) indicates  │           │
│ │ active customer.                         │           │
│ └──────────────────────────────────────────┘           │
│                                                          │
│ ┌──────────────────────────────────────────┐ [Red bg]  │
│ │ Row: row_567             [ERROR: 0→1]    │           │
│ │ ... (similar structure)                  │           │
│ └──────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────┘
```

---

## Tab 3: Feature Engineering

```
┌──────────────────────────────────────────────────────────┐
│ ⚡ Feature Engineering                                    │
│ AI-powered feature suggestions to improve your model     │
├──────────────────────────────────────────────────────────┤
│ [Select dataset ▼] [🧠 Generate Suggestions]            │
└──────────────────────────────────────────────────────────┘

AFTER GENERATION:

┌────────────────────────────────────────────────────────┐
│  Current Features    →    With Suggestions    Impact   │
│       15                        20            +4-7% acc │
└────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│ Suggested Features                  2 of 5 selected      │
│                                     [Apply Selected (2)] │
├──────────────────────────────────────────────────────────┤
│ ┌─────────────────────────────────────────┐ [Selected ✓]│
│ │ [ratio] income_per_age       Impact: 87%│             │
│ │ Income normalized by age                │             │
│ │                                         │             │
│ │ Formula: income / age                   │             │
│ │                                         │             │
│ │ Why this helps:                         │             │
│ │ Captures earning potential better than  │             │
│ │ raw income. Young high earners behave   │             │
│ │ differently.                            │             │
│ │                                         │             │
│ │ Code:                         [Copy]    │             │
│ │ df['income_per_age'] = df['income']/..  │             │
│ └─────────────────────────────────────────┘             │
│                                                          │
│ ┌─────────────────────────────────────────┐ [Unselected]│
│ │ [extraction] days_since_last_purchase    │             │
│ │ Extract recency from purchase history    │ Impact: 92% │
│ └─────────────────────────────────────────┘             │
│                                                          │
│ ┌─────────────────────────────────────────┐             │
│ │ [binning] age_generation                 │ Impact: 74% │
│ └─────────────────────────────────────────┘             │
│                                                          │
│ (3 more suggestions...)                                  │
└──────────────────────────────────────────────────────────┘
```

---

## Tab 4: Model Monitoring

```
┌──────────────────────────────────────────────────────────┐
│ 📈 Model Monitoring                                       │
│ Detect and diagnose data drift in production models      │
├──────────────────────────────────────────────────────────┤
│ [Select deployed model ▼] [🧠 Analyze Drift]            │
└──────────────────────────────────────────────────────────┘

AFTER ANALYSIS:

┌────────────┬────────────┬────────────┬────────────┐
│ Drift      │  Baseline  │  Current   │  Accuracy  │
│ Status     │  Accuracy  │  Accuracy  │    Drop    │
│ ⚠ Detected │   94.0%    │   87.0%    │    -7%     │
│ [Red icon] │ 2024-01-15 │ Last 7 days│   Below ⚠  │
└────────────┴────────────┴────────────┴────────────┘

┌─────────────────────────────────────────────────────────┐
│ 🧠 AI Root Cause Analysis            [Purple highlight]│
├─────────────────────────────────────────────────────────┤
│ 🔍 Root Cause                                           │
│ Feature "income" distribution shifted significantly     │
│ (mean: $50K → $65K). This affects 67% of predictions.  │
│                                                          │
│ 💡 Recommendation                                        │
│ Solution: Retrain with last 3 months data OR            │
│           normalize income feature using current        │
│           distribution                                  │
│ ⏱ Time: 2 hours  📊 Expected: ~92%  🚨 Priority: high │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Feature Drift Details                                   │
│ Distribution changes in input features                  │
├─────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ [Red bg]      │
│ │ income     [CRITICAL]  Drift: 34%    │               │
│ │ Baseline: μ=50000, σ=15000           │               │
│ │ Current:  μ=65000, σ=18000           │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Amber bg]    │
│ │ age        [WARNING]   Drift: 18%    │               │
│ │ Baseline: μ=35, σ=12                 │               │
│ │ Current:  μ=32, σ=11                 │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Blue bg]     │
│ │ purchase_freq  [INFO]   Drift: 12%   │               │
│ └──────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────┘
```

---

## Tab 5: AutoML Configuration

```
┌──────────────────────────────────────────────────────────┐
│ ⚙️ Smart AutoML Configuration                            │
│ AI-optimized settings for your dataset                   │
├──────────────────────────────────────────────────────────┤
│ [Select dataset ▼] [🧠 Generate Config]                 │
└──────────────────────────────────────────────────────────┘

AFTER GENERATION:

┌────────────┬────────────┬────────────┬────────────┐
│ Dataset    │  Problem   │   Class    │   Est.     │
│   Size     │   Type     │  Balance   │   Time     │
│  10K rows  │  Binary    │  65 / 35   │  15 min    │
│  50 feat   │  Class     │            │   total    │
└────────────┴────────────┴────────────┴────────────┘

┌─────────────────────────────────────────────────────────┐
│ Algorithm Recommendations                               │
│ AI-selected algorithms optimized for your data          │
├─────────────────────────────────────────────────────────┤
│ ┌──────────────────────────────────────┐ [Green bg ✓]  │
│ │ XGBoost          [✓ Recommended]     │               │
│ │ Best for tabular data with your size.│               │
│ │ Handles mixed types well. Fast.      │               │
│ │ ⏱ 8-12 min  📊 91-95% accuracy      │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Green bg ✓]  │
│ │ LightGBM         [✓ Recommended]     │               │
│ │ Faster than XGBoost...               │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Green bg ✓]  │
│ │ RandomForest     [✓ Recommended]     │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Gray bg ❌]  │
│ │ Neural Network   [Skip]              │               │
│ │ Dataset too small (need >50K rows).  │               │
│ │ Will overfit. Skip.                  │               │
│ └──────────────────────────────────────┘               │
│                                                          │
│ ┌──────────────────────────────────────┐ [Gray bg ❌]  │
│ │ SVM              [Skip]              │               │
│ │ Too slow with 50 features...         │               │
│ └──────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────┘

┌───────────────────┬───────────────────────────────────┐
│ Preprocessing     │ Hyperparameters                   │
├───────────────────┼───────────────────────────────────┤
│ Scaling           │ CV Folds                          │
│ StandardScaler    │ 5 (not 10, class imbalance)       │
│                   │                                   │
│ Encoding          │ Test Size                         │
│ One-hot + target  │ 20% (standard for 10K rows)       │
│                   │                                   │
│ Feature Selection │ Random State                      │
│ Keep all 50       │ 42                                │
└───────────────────┴───────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│ Ready to Use Configuration                              │
│ Copy this JSON to your AutoML pipeline  [📋 Copy]      │
├─────────────────────────────────────────────────────────┤
│ {                                                       │
│   "algorithms": ["XGBoost", "LightGBM", "RandomForest"],│
│   "preprocessing": {                                    │
│     "scaling": "standard",                              │
│     "encoding": "mixed"                                 │
│   },                                                    │
│   "cv_folds": 5,                                        │
│   "test_size": 0.2,                                     │
│   "random_state": 42                                    │
│ }                                                       │
└─────────────────────────────────────────────────────────┘
```

---

## Color System

```
🟣 Purple (#9333ea)   - AI insights, primary actions, active tabs
🔴 Red (#dc2626)      - Critical errors, drift detected, false positives
🟡 Amber (#f59e0b)    - Warnings, moderate drift
🔵 Blue (#3b82f6)     - Info, secondary actions, low-severity items
🟢 Green (#16a34a)    - Success, recommended items, healthy status
⚫ Gray (#6b7280)     - Disabled, skip, secondary text
```

---

## Interactive Elements

### Buttons
```
[🧠 Analyze]                    - Primary action (purple)
[📋 Copy Config]                - Secondary action
[Apply Selected (2)]            - Success action (enabled when items selected)
```

### Badges
```
[✓ Recommended]  - Green background
[CRITICAL]       - Red background
[WARNING]        - Amber background
[INFO]           - Blue background
[Skip]           - Gray background
```

### Select Dropdowns
```
[Select trained model ▼]
├─ XGBoost Classifier (94.0% acc)
├─ RandomForest (92.0% acc)
└─ LightGBM (93.0% acc)

[Select dataset ▼]
├─ MERGED DATASETS
│  ├─ m1 (Collection A)
│  └─ m2 (Collection B)
└─ SINGLE DATASETS
   ├─ customer_data
   └─ transactions
```

---

## Loading States

```
┌────────────────────────────────────────┐
│ [⟳ Analyzing...]                       │  ← Spinner + text
└────────────────────────────────────────┘
```

---

## Empty States (Before Analysis)

```
┌────────────────────────────────────────┐
│ Select a model and click Analyze       │
│ to see prediction explanations         │
└────────────────────────────────────────┘
```

---

## Toast Notifications

```
✅ Prediction analysis complete
❌ Failed to analyze predictions
📋 Configuration copied to clipboard
✅ Applied 2 feature(s) to pipeline
```

---

## Responsive Behavior

- Desktop (>1024px): Full 6-column layout
- Tablet (768-1024px): 4-column layout, stacked cards
- Mobile (<768px): Single column, full-width cards

---

## Accessibility

- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Screen reader labels (aria-labels)
- ✅ High contrast colors (WCAG AA)
- ✅ Focus indicators (blue outline)
- ✅ Semantic HTML (header, main, nav, section)

---

## File Location

**New Implementation:**
`/src/app/components/AIInsightsDashboardNew.tsx`

**Original (Preserved):**
`/src/app/components/AIInsightsDashboard.tsx`

**App Integration:**
`/src/app/App.tsx` (line 28: imports new dashboard)

---

## Usage

```typescript
import { AIInsightsDashboard } from '@/app/components/AIInsightsDashboardNew';

// Automatically loads:
// - Projects from ProjectContext
// - Datasets from useDatasets hook
// - Collections from collectionService

// No props needed - fully self-contained!
<AIInsightsDashboard />
```

---

**Status**: ✅ Production-ready frontend | ⏳ Backend integration pending

**Next**: Implement 4 FastAPI endpoints (see `/AI_INSIGHTS_API_INTEGRATION.md`)
