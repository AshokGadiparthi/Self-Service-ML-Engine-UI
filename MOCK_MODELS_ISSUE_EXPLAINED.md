# Mock Models Issue Explained

## What You're Seeing

Dashboard shows **16 models** even though your database is empty.

## Root Cause

Your **FastAPI backend** is serving **mock/example data** from this endpoint:

```
GET http://192.168.1.147:8000/api/v1/evaluation/trained-models
```

**Response:**
```json
{
  "models": [
    { "id": "model-1", "name": "AdaBoostClassifier", "accuracy": 0.82, ... },
    { "id": "model-2", "name": "VotingEnsemble", "accuracy": 0.84, ... },
    { "id": "model-3", "name": "RandomForestClassifier", "accuracy": 0.83, ... },
    ... (16 models total)
  ]
}
```

## The Frontend is Working Correctly! ✅

Your **frontend hooks** are correctly fetching from the API:

### useRecentModels.ts
```typescript
const response = await axios.get(`${API_BASE}/evaluation/trained-models`);
const trainedModels = response.data.models || [];
```

### useProjectStats.ts
```typescript
const modelsRes = await axios.get(`${API_BASE}/evaluation/trained-models`);
const trainedModels = modelsRes.data.models || [];
```

Both hooks correctly:
- ✅ Call the real API endpoint
- ✅ Parse the response
- ✅ Display what the backend returns
- ✅ Set to `[]` on error

**The issue is NOT in the frontend!**

---

## Solution Options

### Option 1: Update Backend to Return Empty Array

**In your FastAPI backend**, find the `/evaluation/trained-models` endpoint and make it query the actual database:

```python
# backend/app/api/v1/endpoints/evaluation.py

@router.get("/trained-models")
async def get_trained_models(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get trained models from database"""
    
    # Query actual models from database
    models = db.query(Model).filter(
        Model.user_id == current_user.id
    ).all()
    
    return {
        "models": [
            {
                "id": model.id,
                "name": model.name,
                "algorithm": model.algorithm,
                "accuracy": model.accuracy,
                "trainedAt": model.created_at.isoformat(),
                "deployed": model.deployed
            }
            for model in models
        ]
    }
```

**Expected Result:** Returns `{ "models": [] }` when database is empty

---

### Option 2: Temporary Frontend Filter (Quick Fix)

If you want to hide the mock data immediately while the backend is being updated:

```typescript
// In useRecentModels.ts

const response = await axios.get(`${API_BASE}/evaluation/trained-models`);
const trainedModels = response.data.models || [];

// ⚡ TEMPORARY: Filter out mock data
const realModels = trainedModels.filter((model: any) => {
  // If model ID looks like "model-1", "model-2", etc., it's mock data
  return !model.id.match(/^model-\d+$/);
});

console.log('✅ [useRecentModels] Real models (filtered):', realModels.length);
```

**This will hide the 16 mock models immediately.**

---

### Option 3: Add "Demo Mode" Banner

Show a banner when mock data is detected:

```typescript
// In useRecentModels.ts

const isMockData = trainedModels.some((m: any) => m.id.match(/^model-\d+$/));

return {
  models: recentModels,
  loading,
  error,
  isUsingMockData: isMockData,  // ← Return this flag
};
```

Then in your dashboard:

```tsx
{recentModels.isUsingMockData && (
  <Alert variant="warning">
    <Info className="h-4 w-4" />
    <AlertDescription>
      Showing demo data. Train your first model to see real results!
    </AlertDescription>
  </Alert>
)}
```

---

## Verification

### Check Backend Response

Open browser console and look for:
```
✅ [useRecentModels] Fetched models: 16
```

Check the actual response in Network tab:
```
GET http://192.168.1.147:8000/api/v1/evaluation/trained-models

Response:
{
  "models": [ ... 16 models ... ]
}
```

### Confirm It's Not Frontend Mock Data

The frontend is **NOT** using mock data because:

1. ✅ `useRecentModels.ts` returns `isUsingMockData: false`
2. ✅ No `MOCK_MODELS` constant in the hook
3. ✅ Directly calls `axios.get()` to backend
4. ✅ On error, sets `models: []` (empty array)

**The 16 models are coming from your backend!**

---

## Recommended Action

**Option 1 is best** - Update your FastAPI backend to:

1. Query the actual `models` table in your database
2. Return real models for the authenticated user
3. Return `{ "models": [] }` when database is empty

**Example Backend Code:**

```python
# Check if you have a file like:
# backend/app/api/v1/endpoints/evaluation.py
# or
# ml-simple/src/api_wrapper.py

# Find the function that handles GET /evaluation/trained-models
# Replace the mock data with a real database query

from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Model, User

@router.get("/trained-models")
async def get_trained_models(
    project_id: str = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Query real models
    query = db.query(Model).filter(Model.user_id == current_user.id)
    
    if project_id:
        query = query.filter(Model.project_id == project_id)
    
    models = query.order_by(Model.created_at.desc()).all()
    
    return {
        "models": [
            {
                "id": str(model.id),
                "name": model.name,
                "algorithm": model.algorithm_type,
                "accuracy": model.accuracy or 0.0,
                "testScore": model.test_score or 0.0,
                "trainedAt": model.created_at.isoformat() if model.created_at else None,
                "deployed": model.is_deployed or False,
            }
            for model in models
        ],
        "totalModels": len(models)
    }
```

---

## Quick Test

**After updating backend:**

1. Restart FastAPI server
2. Refresh your dashboard
3. Should see: **Models: 0** (not 16)
4. Train a model
5. Should see: **Models: 1**

---

## Summary

| Component | Status | Notes |
|-----------|--------|-------|
| Frontend Hook | ✅ Working | Correctly calls API |
| Frontend Display | ✅ Working | Shows what API returns |
| Backend API | ⚠️ Serving Mock Data | Returns 16 example models |
| Database | ✅ Empty | No models stored |

**Fix:** Update FastAPI backend `/evaluation/trained-models` endpoint to query the database instead of returning mock data.

**Quick Workaround:** Apply Option 2 (filter mock data in frontend) while backend is being updated.
