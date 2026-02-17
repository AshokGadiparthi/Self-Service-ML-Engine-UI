# 🐛 EDA Tab - Debugging Guide

## What Was Fixed

1. **Enhanced Error Handling**
   - Added try-catch with detailed error messages
   - Check for `response.ok` before parsing JSON
   - Show error toast with actual error message

2. **Console Logging**
   - Logs dataset selection and analysis mode
   - Logs API request details
   - Logs full API response structure
   - Logs specific fields: counts, context_summary, insights length

3. **Defensive Rendering**
   - Summary cards always show (even with missing data)
   - Uses `?.` optional chaining for all nested fields
   - Falls back to `?` or `0` for missing values
   - Shows insights length as fallback if counts.total is missing

4. **Debug Card**
   - New blue debug card shows API response structure
   - Displays what fields exist in the response
   - Shows first insight object structure
   - Helps identify data structure mismatches

## How to Debug

### Step 1: Open Browser Console (F12)

Click either button and watch the console. You should see:

```
🤖 EDA ANALYSIS
  Dataset: WA_Fn-UseC_-Telco-Customer-Churn a7e8eb14...
  Project: 42ee4249...
  Mode: Rules (or Deep AI)

📡 Calling /insights API...
✅ Insights received: {full object}
Counts: {critical: 5, warning: 12, ...}
Context Summary: {rows: 7043, columns: 21, ...}
Insights array length: 34
```

### Step 2: Check for Errors

If you see:
```
❌ API Error: 404 Not Found
or
❌ API Error: 500 Internal Server Error
or
❌ EDA analysis failed: TypeError: Cannot read...
```

This means:
- **404**: Wrong dataset_id or endpoint
- **500**: Backend error (check FastAPI logs)
- **TypeError**: Data structure doesn't match expected format

### Step 3: Look at Debug Card

The blue "Debug: API Response Structure" card shows:
```json
{
  "has_context_summary": true/false,
  "context_summary": {...} or null,
  "has_counts": true/false,
  "counts": {...} or null,
  "has_insights": true/false,
  "insights_length": 34 or undefined,
  "first_insight": {...} or undefined
}
```

### Step 4: Compare Expected vs Actual

**Expected API Response Structure:**
```json
{
  "insights": [
    {
      "severity": "critical",
      "category": "Missing Values",
      "title": "High Missing Rate",
      "message": "Column 'X' has 45% missing values",
      "recommendation": "Consider imputation or removal"
    }
  ],
  "counts": {
    "total": 34,
    "critical": 5,
    "warning": 12,
    "info": 10,
    "tip": 5,
    "success": 2
  },
  "context_summary": {
    "rows": 7043,
    "columns": 21,
    "missing_total": 123,
    "numeric_columns": 15,
    "categorical_columns": 6
  }
}
```

**If your API returns different structure**, you have 3 options:

1. **Option A: Fix Backend** (Recommended)
   - Update FastAPI to return the structure above

2. **Option B: Transform Frontend**
   - Add data transformation in `handleEdaAnalyze`:
   ```typescript
   const insightsData = await response.json();
   
   // Transform if needed
   const transformed = {
     insights: insightsData.data || insightsData.insights || [],
     counts: insightsData.summary?.counts || insightsData.counts || {},
     context_summary: insightsData.dataset_info || insightsData.context_summary || {},
   };
   
   setEdaInsightsData(transformed);
   ```

3. **Option C: Use Mock Data** (Testing Only)
   - Replace API call with mock data temporarily

## Common Issues

### Issue 1: Empty Summary Cards
**Symptom**: Cards show `? × ?`, `0`, `0`, `0`

**Cause**: 
- API response missing `context_summary` or `counts` fields
- Wrong dataset_id
- Backend returned error but didn't fail properly

**Fix**:
1. Check console for full API response
2. Check debug card to see what fields exist
3. Update backend to include these fields OR transform data in frontend

### Issue 2: No Insights List
**Symptom**: Summary cards show but no insight cards below

**Cause**:
- `insights` array is empty or doesn't exist
- Insights exist but wrong structure (missing required fields like `title`, `message`, `severity`)

**Fix**:
1. Check console: `Insights array length: 0`
2. Check debug card: `"first_insight": {...}`
3. Verify insight structure matches expected format

### Issue 3: API Call Fails Silently
**Symptom**: Loading stops but no results or error

**Cause**:
- Network error (CORS, timeout, wrong URL)
- Backend returned non-JSON response
- Exception in response.json()

**Fix**:
1. Check Network tab in DevTools
2. Look for red errors in console
3. Verify API_BASE constant: `http://192.168.1.147:8001/api/v1/agent`
4. Test endpoint directly with curl or Postman

## Test API Endpoint Manually

```bash
# Test /insights endpoint
curl -X POST http://192.168.1.147:8001/api/v1/agent/insights \
  -H "Content-Type: application/json" \
  -d '{
    "screen": "eda",
    "dataset_id": "a7e8eb14-2e68-40fb-9179-f110c85ff744",
    "project_id": "42ee4249-b1b0-42c9-9a9c-2cf37e3d1a4b",
    "user_id": "ashok",
    "use_llm": "never"
  }'
```

Expected: JSON response with `insights`, `counts`, `context_summary`

## Remove Debug Card Later

Once working, remove the debug card:
```typescript
// Delete this entire section:
<Card className="border-blue-300 bg-blue-50/30">
  <CardHeader>
    <CardTitle className="text-sm flex items-center gap-2">
      <Info className="w-4 h-4" />
      Debug: API Response Structure
    </CardTitle>
  </CardHeader>
  ...
</Card>
```

## Next Steps

1. **Click Rules Analysis button**
2. **Open browser console (F12)**
3. **Check console logs** for API request/response
4. **Look at debug card** to see actual data structure
5. **Compare with expected structure** above
6. **Fix backend or frontend** based on findings

The enhanced logging and debug card will tell you exactly what's wrong! 🔍
