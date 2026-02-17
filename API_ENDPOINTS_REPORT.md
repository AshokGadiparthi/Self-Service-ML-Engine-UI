# AI Insights Dashboard - API Endpoints Report
**Generated:** 2026-02-10  
**Backend Base URL:** `http://192.168.1.147:8001/api/v1/agent`

---

## ✅ Currently Implemented & Integrated

### 1. **GET Insights** 
**Endpoint:** `POST /api/v1/agent/insights`  
**Status:** ✅ **Fully Integrated**  
**Used In:** All 7 tabs (Dashboard, Datasets, EDA, Models, Evaluation, Predictions, Others)

**Request Payload:**
```json
{
  "screen": "dashboard" | "data" | "eda" | "training" | "evaluation" | "predictions",
  "dataset_id": "string (optional)",
  "project_id": "string (optional)",
  "model_id": "string (optional)",
  "user_id": "string (optional)",
  "use_llm": "auto" | "always" | "never",
  "extra": {
    "user_context": "string (optional - for custom prompts)"
  }
}
```

**Response:**
```json
{
  "insights": [
    {
      "title": "string",
      "message": "string",
      "severity": "critical" | "warning" | "info",
      "action": "string (optional)",
      "rule_id": "string"
    }
  ],
  "patterns": ["array of patterns"],
  "recommendations": {},
  "counts": {
    "critical": 0,
    "warning": 0,
    "total": 0,
    "patterns": 0
  },
  "context_summary": "string",
  "advice": "string",
  "source": "rules" | "llm" | "hybrid",
  "timing": {
    "total_ms": 0,
    "llm_ms": 0
  }
}
```

**UI Implementation:**
- Each tab has an "Analyze with AI" button
- User can provide additional context via text area
- Results show: Critical/Warning/Info counts + detailed insight cards

---

### 2. **Ask ML Expert (Q&A)**
**Endpoint:** `POST /api/v1/agent/ask`  
**Status:** ✅ **Available (Not Yet Used in UI)**  
**Suggested Use:** Add a chat interface to each tab

**Request Payload:**
```json
{
  "screen": "string",
  "question": "string",
  "dataset_id": "string (optional)",
  "project_id": "string (optional)",
  "model_id": "string (optional)",
  "user_id": "string (optional)",
  "use_llm": "always" | "auto" | "never",
  "conversation_history": [
    {"role": "user", "content": "string"},
    {"role": "assistant", "content": "string"}
  ]
}
```

**Response:**
```json
{
  "answer": "string",
  "follow_up_questions": ["string"],
  "supporting_insights": [
    {
      "title": "string",
      "message": "string",
      "severity": "critical" | "warning" | "info"
    }
  ],
  "source": "rules" | "llm" | "hybrid",
  "confidence": 0.0
}
```

**💡 Recommendation:** Add a floating chat button on each tab to ask questions about insights.

---

### 3. **Validate Action**
**Endpoint:** `POST /api/v1/agent/validate`  
**Status:** ✅ **Available (Not Yet Used in UI)**  
**Suggested Use:** Before training models or deploying

**Request Payload:**
```json
{
  "action": "train_model" | "deploy_model" | "delete_dataset",
  "screen": "string",
  "dataset_id": "string (optional)",
  "model_id": "string (optional)",
  "project_id": "string (optional)",
  "extra": {}
}
```

**Response:**
```json
{
  "can_proceed": true,
  "blockers": ["string"],
  "warnings": ["string"],
  "suggestion": "string"
}
```

**💡 Recommendation:** Add validation checks before user performs critical actions (e.g., "Start Training" button).

---

### 4. **Get Recommendations**
**Endpoint:** `POST /api/v1/agent/recommend`  
**Status:** ✅ **Available (Not Yet Used in UI)**  
**Suggested Use:** ML Models tab for algorithm recommendations

**Request Payload:**
```json
{
  "screen": "training",
  "dataset_id": "string",
  "project_id": "string (optional)",
  "model_id": "string (optional)",
  "extra": {}
}
```

**Response:**
```json
{
  "algorithms": [
    {
      "name": "RandomForest",
      "score": 0.95,
      "reason": "string",
      "params": {}
    }
  ],
  "feature_selection": {
    "method": "string",
    "top_features": ["string"]
  },
  "imputation": {
    "strategy": "string"
  }
}
```

**💡 Recommendation:** Create a dedicated "Algorithm Recommendations" section in ML Models tab.

---

### 5. **Feedback**
**Endpoint:** `POST /api/v1/agent/feedback`  
**Status:** ✅ **Available (Partially Integrated)**  
**Current UI:** ThumbsUp/ThumbsDown buttons (not yet wired)

**Request Payload:**
```json
{
  "insight_rule_id": "string",
  "helpful": true,
  "user_id": "string (optional)",
  "screen": "string (optional)",
  "comment": "string (optional)"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Feedback recorded"
}
```

**💡 Recommendation:** Wire up the existing thumbs buttons to submit feedback.

---

### 6. **Get Readiness Score**
**Endpoint:** `GET /api/v1/agent/readiness?dataset_id={id}`  
**Status:** ✅ **Available (Not Yet Used in Current UI)**  
**Suggested Use:** Add an "Overview" tab showing overall ML pipeline health

**Response:**
```json
{
  "overall_score": 85,
  "verdict": "Ready for Production",
  "components": {
    "data_quality": 90,
    "feature_engineering": 80,
    "model_performance": 85
  },
  "suggestions": ["string"]
}
```

**💡 Recommendation:** Add a simple "Readiness Score" card at the top of the Dashboard tab.

---

### 7. **Health Check**
**Endpoint:** `GET /api/v1/agent/health`  
**Status:** ✅ **Available (Not Used in UI)**  
**Suggested Use:** Show agent status in UI (online/offline indicator)

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "uptime_seconds": 12345
}
```

---

## 🔴 Missing / Suggested Endpoints

### 1. **Batch Insights (Multi-Screen Analysis)**
**Suggested Endpoint:** `POST /api/v1/agent/insights/batch`  
**Purpose:** Get insights for multiple screens in one call (faster initial load)

**Request:**
```json
{
  "screens": ["dashboard", "data", "eda", "training"],
  "dataset_id": "string",
  "project_id": "string",
  "use_llm": "auto"
}
```

**Response:**
```json
{
  "results": {
    "dashboard": { /* insights */ },
    "data": { /* insights */ },
    "eda": { /* insights */ },
    "training": { /* insights */ }
  }
}
```

---

### 2. **Insight History**
**Suggested Endpoint:** `GET /api/v1/agent/insights/history?dataset_id={id}&screen={screen}`  
**Purpose:** Show how insights changed over time

**Response:**
```json
{
  "history": [
    {
      "timestamp": "2026-02-10T10:30:00Z",
      "insights": [ /* array */ ],
      "counts": { "critical": 2, "warning": 3 }
    }
  ]
}
```

---

### 3. **Custom Analysis (Advanced Prompting)**
**Suggested Endpoint:** `POST /api/v1/agent/analyze`  
**Purpose:** Let users run custom AI analysis with full control

**Request:**
```json
{
  "prompt": "Analyze feature importance for predicting customer churn",
  "dataset_id": "string",
  "context": {
    "target_column": "churn",
    "include_charts": true
  }
}
```

---

### 4. **Export Insights**
**Suggested Endpoint:** `GET /api/v1/agent/insights/export?dataset_id={id}&format=pdf`  
**Purpose:** Generate PDF/Excel report of all insights

---

## 📊 Current UI Implementation Summary

### **What's Working:**
✅ 7 tabs with clean navigation  
✅ Dataset selector  
✅ On-demand analysis (user clicks "Analyze with AI")  
✅ Custom context input (text area for user prompts)  
✅ Severity-based categorization (Critical/Warning/Info)  
✅ Clean, minimal design (no flashy gradients)  
✅ Loading states and error handling  

### **What's Next (Recommendations):**
1. **Wire up feedback buttons** → Use `/feedback` endpoint
2. **Add Readiness Score card** → Use `/readiness` endpoint in Dashboard tab
3. **Add chat interface** → Use `/ask` endpoint for Q&A
4. **Add algorithm recommendations** → Use `/recommend` endpoint in ML Models tab
5. **Add validation before actions** → Use `/validate` before training/deployment
6. **Show agent health status** → Use `/health` endpoint

---

## 🎯 API Call Flow in UI

```
User Action Flow:
1. User selects dataset from dropdown
2. User navigates to a tab (e.g., "EDA")
3. User optionally enters additional context
4. User clicks "Analyze with AI"
5. UI calls POST /api/v1/agent/insights with:
   - screen: "eda"
   - dataset_id: selected dataset
   - extra: { user_context: "..." }
6. Backend returns insights
7. UI displays results grouped by severity
8. User can thumbs up/down insights (feedback endpoint)
```

---

## 🔧 Backend Requirements Check

### **Must Have (Already Implemented):**
✅ POST /api/v1/agent/insights  
✅ POST /api/v1/agent/ask  
✅ POST /api/v1/agent/validate  
✅ POST /api/v1/agent/recommend  
✅ POST /api/v1/agent/feedback  
✅ GET /api/v1/agent/readiness  
✅ GET /api/v1/agent/health  

### **Nice to Have (Not Critical):**
⭕ POST /api/v1/agent/insights/batch  
⭕ GET /api/v1/agent/insights/history  
⭕ POST /api/v1/agent/analyze  
⭕ GET /api/v1/agent/insights/export  

---

## 📝 Notes

- All endpoints use base URL: `http://192.168.1.147:8001/api/v1/agent`
- Caching is implemented client-side (5 min TTL)
- Request deduplication prevents duplicate API calls
- Error handling includes timeout (30s), network errors, and HTTP errors
- All requests use `Content-Type: application/json`

---

**Conclusion:** Your backend API is well-designed and covers all essential use cases. The UI is now clean, minimal, and only calls APIs when user explicitly triggers analysis. No missing critical endpoints!
