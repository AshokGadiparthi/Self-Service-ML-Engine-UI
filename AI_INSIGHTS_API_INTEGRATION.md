# AI Insights Dashboard - API Integration Guide

## Overview
The new AI Insights Dashboard contains 5 tabs with 100% API-ready structure:

1. **EDA** - Exploratory Data Analysis (existing)
2. **Predictions** - Model Prediction Explainer (NEW)
3. **Features** - Feature Engineering Suggestions (NEW)
4. **Monitoring** - Model Drift Detection (NEW)
5. **AutoML** - Smart AutoML Configuration (NEW)

All tabs use mock data that perfectly matches the expected API response structure. Simply uncomment the API calls and replace with your FastAPI endpoints.

---

## Tab 2: Predictions Explainer

### Purpose
Explain why your model makes specific predictions, especially errors.

### Required Input
- **Model ID**: Select a trained model

### API Endpoint (TODO)
```typescript
POST ${API_BASE}/predictions/explain

Request Body:
{
  "model_id": "model_abc123",
  "project_id": "42ee4249-b1b0-42c9-9a9c-2cf37e3d1a4b"
}

Expected Response:
{
  "model_name": "XGBoost Classifier",
  "model_id": "model_abc123",
  "overall_accuracy": 0.94,
  "total_predictions": 1000,
  "errors": 60,
  "explanations": [
    {
      "row_id": "row_234",
      "actual": 0,
      "predicted": 1,
      "confidence": 0.87,
      "is_error": true,
      "top_features": [
        {
          "name": "last_login_days",
          "value": 45,
          "importance": 0.42,
          "contribution": "negative"
        }
      ],
      "explanation": "Model over-relies on last_login_days..."
    }
  ],
  "ai_insights": {
    "top_issue": "Over-reliance on temporal features",
    "recommendation": "Add behavioral features...",
    "false_positives": 35,
    "false_negatives": 25,
    "feature_gaps": ["purchase_recency", "engagement_score"]
  }
}
```

### Backend Implementation Notes
1. Get model predictions on test/validation set
2. Calculate SHAP values or feature importances for top errors
3. Use LLM to generate explanations:
   - Top issue across all errors
   - Recommendation for improvement
   - Missing features that could help

---

## Tab 3: Feature Engineering

### Purpose
AI suggests new features to improve model performance.

### Required Input
- **Dataset ID**: Select dataset for feature analysis

### API Endpoint (TODO)
```typescript
POST ${API_BASE}/features/suggest

Request Body:
{
  "dataset_id": "a7e8eb14-2e68-40fb-9179-f110c85ff744",
  "project_id": "42ee4249-b1b0-42c9-9a9c-2cf37e3d1a4b"
}

Expected Response:
{
  "dataset_name": "customer_data",
  "current_features": 15,
  "suggestions": [
    {
      "id": "feat_1",
      "type": "ratio",
      "name": "income_per_age",
      "description": "Income normalized by age",
      "formula": "income / age",
      "impact_score": 0.87,
      "reasoning": "Captures earning potential better...",
      "code_snippet": "df['income_per_age'] = df['income'] / df['age']"
    }
  ],
  "estimated_improvement": "+4-7% accuracy"
}
```

### Backend Implementation Notes
1. Analyze dataset schema and distributions
2. Use LLM to suggest domain-specific features:
   - Ratios (normalize features)
   - Binning (generational cohorts, income brackets)
   - Extraction (dates → days_since, recency)
   - Interactions (engagement = logins * sessions * purchases)
   - Encoding (group rare categories)
3. Estimate impact using correlation analysis or feature importance from baseline model

---

## Tab 4: Model Monitoring

### Purpose
Detect data drift and diagnose production model degradation.

### Required Input
- **Model ID**: Select deployed model

### API Endpoint (TODO)
```typescript
GET ${API_BASE}/monitoring/drift?model_id=model_prod_xyz

Expected Response:
{
  "model_name": "RandomForest Production",
  "model_id": "model_prod_xyz",
  "deployed_date": "2024-01-15",
  "current_accuracy": 0.87,
  "baseline_accuracy": 0.94,
  "accuracy_drop": -7,
  "drift_detected": true,
  "alerts": [
    {
      "feature": "income",
      "drift_score": 0.34,
      "severity": "critical",
      "old_mean": 50000,
      "new_mean": 65000,
      "old_std": 15000,
      "new_std": 18000,
      "visualization_type": "distribution"
    }
  ],
  "root_cause": "Feature 'income' distribution shifted...",
  "recommendation": {
    "solution": "Retrain with last 3 months data OR normalize...",
    "expected_accuracy": "~92%",
    "estimated_time": "2 hours",
    "priority": "high"
  }
}
```

### Backend Implementation Notes
1. Compare feature distributions: production vs training
   - Use KS test, PSI (Population Stability Index), or Wasserstein distance
2. Track model accuracy over time
3. Use LLM to:
   - Identify root cause (which feature causes drift)
   - Recommend solution (retrain, normalize, etc.)
   - Estimate retraining time and expected improvement

---

## Tab 5: AutoML Configuration

### Purpose
AI recommends optimal algorithms and hyperparameters for your dataset.

### Required Input
- **Dataset ID**: Select dataset for AutoML

### API Endpoint (TODO)
```typescript
POST ${API_BASE}/automl/config

Request Body:
{
  "dataset_id": "a7e8eb14-2e68-40fb-9179-f110c85ff744",
  "project_id": "42ee4249-b1b0-42c9-9a9c-2cf37e3d1a4b"
}

Expected Response:
{
  "dataset_name": "churn_data",
  "dataset_shape": { "rows": 10000, "features": 50 },
  "problem_type": "binary_classification",
  "class_balance": { "class_0": 0.65, "class_1": 0.35 },
  "algorithms": [
    {
      "name": "XGBoost",
      "recommended": true,
      "reasoning": "Best for tabular data with your size...",
      "estimated_time": "8-12 min",
      "expected_accuracy_range": "91-95%"
    }
  ],
  "preprocessing": {
    "scaling": "StandardScaler",
    "encoding": "One-hot + target encoding",
    "feature_selection": "Keep all, XGBoost handles it"
  },
  "hyperparameters": {
    "cv_folds": 5,
    "test_size": 0.2,
    "random_state": 42
  },
  "reasoning": {
    "cv_folds": "Use 5 folds with class imbalance...",
    "test_size": "Standard 80/20 split works..."
  },
  "estimated_total_time": "15 minutes",
  "config_json": {
    "algorithms": ["XGBoost", "LightGBM", "RandomForest"],
    "preprocessing": { "scaling": "standard", "encoding": "mixed" },
    "cv_folds": 5,
    "test_size": 0.2,
    "random_state": 42
  }
}
```

### Backend Implementation Notes
1. Analyze dataset characteristics:
   - Size (rows/features)
   - Problem type (classification/regression)
   - Class balance
   - Feature types (numeric/categorical)
2. Use LLM to recommend:
   - Algorithms (skip Neural Nets for small data, skip SVM for high-dim)
   - Preprocessing (scaling for distance-based, encoding strategies)
   - Hyperparameters (CV folds based on class balance)
3. Estimate training time based on dataset size + algorithm complexity

---

## Current Implementation Status

### ✅ Completed (Frontend)
- All 5 tabs with full UI
- Mock data with perfect API structure
- Input selectors (dataset, model)
- Loading states
- Result displays with cards, badges, color coding
- Copy buttons for code/config
- Responsive design

### 🚧 TODO (Backend Integration)
1. **Uncomment API calls** in each handler function
2. **Replace mock data** with real API responses
3. **Add models endpoint**: Need API to fetch trained/deployed models
   - Currently using mock: `mockModels` array
   - Need: `GET /api/v1/models?project_id=X`

### 📝 Integration Steps
1. For each tab, find the handler function:
   - `handleAnalyzePredictions()`
   - `handleAnalyzeFeatures()`
   - `handleAnalyzeDrift()`
   - `handleGenerateConfig()`

2. Uncomment the API fetch block:
   ```typescript
   // TODO: Replace with real API call
   // const response = await fetch(`${API_BASE}/endpoint`, { ... });
   // const data = await response.json();
   ```

3. Remove mock data assignment:
   ```typescript
   // await new Promise(resolve => setTimeout(resolve, 1500)); // DELETE
   // setPredictionsData(MOCK_PREDICTIONS_DATA); // DELETE
   setPredictionsData(data); // USE THIS
   ```

---

## Design Principles

### 🎨 UX Design
- **Clean & Minimal**: Notion/Figma inspired
- **Color-coded severity**: Red (critical), Amber (warning), Blue (info)
- **Progressive disclosure**: Summary cards → Details
- **Actionable**: Copy buttons, apply features, clear CTAs

### 🔧 API Structure
- **100% replaceable mock data**: Matches expected API response exactly
- **Error handling**: Toast notifications for failures
- **Loading states**: Spinner during API calls
- **Type-safe**: TypeScript interfaces for all data structures

### 📊 Information Hierarchy
1. **Input controls** (dataset/model selector + analyze button)
2. **Summary cards** (4-column grid with key metrics)
3. **AI insights** (purple highlight box with recommendations)
4. **Detailed results** (expandable cards with full data)

---

## Example: Integrating Predictions Tab

### Step 1: Create Backend Endpoint
```python
# FastAPI backend
@app.post("/api/v1/agent/predictions/explain")
async def explain_predictions(
    model_id: str,
    project_id: str
):
    # 1. Load model and test predictions
    model = load_model(model_id)
    X_test, y_test, y_pred = get_predictions(model_id)
    
    # 2. Find errors
    errors = np.where(y_test != y_pred)[0]
    
    # 3. Calculate SHAP for top errors
    explanations = []
    for idx in errors[:10]:  # Top 10 errors
        shap_values = explainer.shap_values(X_test[idx])
        top_features = get_top_features(shap_values, X_test[idx])
        
        explanations.append({
            "row_id": f"row_{idx}",
            "actual": int(y_test[idx]),
            "predicted": int(y_pred[idx]),
            "confidence": float(model.predict_proba(X_test[idx])[0].max()),
            "top_features": top_features,
            "explanation": generate_llm_explanation(top_features)
        })
    
    # 4. Generate AI insights
    ai_insights = analyze_errors_with_llm(errors, shap_values)
    
    return {
        "model_name": model.name,
        "explanations": explanations,
        "ai_insights": ai_insights,
        ...
    }
```

### Step 2: Uncomment Frontend API Call
```typescript
const handleAnalyzePredictions = async () => {
  setPredictionsLoading(true);
  
  try {
    // UNCOMMENT THIS:
    const response = await fetch(`${API_BASE}/predictions/explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model_id: selectedModel,
        project_id: currentProject?.id,
      }),
    });
    const data = await response.json();
    
    // DELETE MOCK:
    // await new Promise(resolve => setTimeout(resolve, 1500));
    // setPredictionsData(MOCK_PREDICTIONS_DATA);
    
    // USE REAL DATA:
    setPredictionsData(data);
    toast.success('Prediction analysis complete');
  } catch (error) {
    toast.error('Failed to analyze predictions');
  } finally {
    setPredictionsLoading(false);
  }
};
```

### Step 3: Test
1. Select a trained model
2. Click "Explain Predictions"
3. Verify API response matches mock structure
4. UI should render exactly the same way

---

## Questions?

The frontend is 100% complete with perfect UX and API-ready structure. All you need to do is:

1. Build the 4 backend endpoints
2. Uncomment the API calls
3. Replace mock data with real responses

Each endpoint uses LLM (Claude/GPT) to generate insights, explanations, and recommendations based on your ML data.

**Priority order for backend implementation:**
1. **Predictions** (highest user value)
2. **Features** (biggest skill gap for users)
3. **AutoML Config** (easiest to implement)
4. **Monitoring** (requires production deployment first)

Good luck! 🚀
