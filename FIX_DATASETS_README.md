# How to Fix "Datasets Not Showing" Issue

## Problem
Your datasets exist in the database but aren't showing up in the frontend because:
1. Missing required columns (`row_count`, `column_count`, `status`, etc.)
2. Backend API not returning data in the format expected by frontend

## Solution Overview

**3 Steps to Fix:**
1. 🗄️ Update database schema (add missing columns)
2. 🐍 Update backend API to return correct format
3. ✅ Verify frontend receives and displays data

---

## Step 1: Update Database Schema

### Option A: Quick Fix (Minimum Changes)

Run these SQL commands on your SQLite database:

```sql
-- Add missing columns to existing datasets table
ALTER TABLE datasets ADD COLUMN description TEXT;
ALTER TABLE datasets ADD COLUMN row_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN column_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN status TEXT DEFAULT 'ACTIVE';
ALTER TABLE datasets ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_datasets_workspace ON datasets(workspace_id);
CREATE INDEX IF NOT EXISTS idx_datasets_status ON datasets(status);
```

### Option B: Full Migration (Recommended for Long-Term)

See `DATABASE_AND_API_SPEC.md` for the complete schema including multi-table support.

---

## Step 2: Populate Missing Data

Run the Python script to calculate and populate row_count and column_count:

```bash
# 1. Edit the script to set your database path
# Update DATABASE_PATH in update_existing_datasets.py

# 2. Run the script
python update_existing_datasets.py
```

The script will:
- ✅ Verify database schema
- ✅ Show current datasets
- ✅ Read each CSV file to calculate row/column counts
- ✅ Update the database
- ✅ Display summary

**Example output:**
```
[1/2] Processing: loan_ds
  ID: 2d5e78bd-e54d-487d-a99b-ea78e89ee2c8
  File: sample_data.csv
  Path: data/01_raw/.../sample_data.csv
  ✅ Updated: 1,000 rows, 15 columns

[2/2] Processing: orders
  ID: 83dd609b-eb31-4c98-8fd0-4de55c01cf36
  File: ecommerce_orders_dataset.csv
  Path: data/01_raw/.../ecommerce_orders_dataset.csv
  ✅ Updated: 5,000 rows, 12 columns
```

---

## Step 3: Update Backend API

Update your FastAPI endpoints to return data in the correct format.

### Current Backend Response (WRONG ❌):
```json
{
  "id": "2d5e78bd...",
  "name": "loan_ds",
  "workspace_id": "400e5a41...",
  "original_filename": "sample_data.csv",
  "file_size": 35687,
  "file_path": "data/01_raw/.../sample_data.csv",
  "created_at": "2026-02-07 01:36:10.161272"
}
```

### Required Backend Response (CORRECT ✅):
```json
{
  "id": "2d5e78bd...",
  "name": "loan_ds",
  "description": null,
  "file_name": "sample_data.csv",
  "file_path": "data/01_raw/.../sample_data.csv",
  "file_size": 35687,
  "row_count": 1000,
  "column_count": 15,
  "quality_score": null,
  "status": "ACTIVE",
  "workspace_id": "400e5a41...",
  "project_id": "400e5a41...",
  "created_at": "2026-02-07T01:36:10.161272Z",
  "updated_at": null
}
```

### FastAPI Endpoint Example

See `BACKEND_FASTAPI_EXAMPLE.py` for complete implementation.

**Quick fix for your existing endpoint:**

```python
@router.get("/api/datasets/", response_model=List[DatasetResponse])
async def get_datasets(workspace_id: Optional[str] = None):
    cursor = db.cursor()
    
    cursor.execute("""
        SELECT 
            id,
            name,
            description,
            original_filename as file_name,
            file_path,
            file_size,
            row_count,
            column_count,
            status,
            workspace_id,
            created_at,
            updated_at
        FROM datasets
        WHERE workspace_id = ?
        ORDER BY created_at DESC
    """, (workspace_id,))
    
    rows = cursor.fetchall()
    
    # Transform to frontend format
    return [
        {
            "id": row["id"],
            "name": row["name"],
            "description": row.get("description"),
            "file_name": row["file_name"],
            "file_path": row.get("file_path"),
            "file_size": row.get("file_size", 0),  # Bytes (frontend formats this)
            "row_count": row.get("row_count", 0),
            "column_count": row.get("column_count", 0),
            "quality_score": None,
            "status": row.get("status", "ACTIVE"),
            "workspace_id": row.get("workspace_id"),
            "project_id": row.get("workspace_id"),  # Same as workspace_id
            "created_at": row["created_at"],
            "updated_at": row.get("updated_at"),
        }
        for row in rows
    ]
```

---

## Step 4: Verify Frontend

### Frontend Transformer
The frontend already has a transformer that handles the backend response. I've updated it to:
- ✅ Format `file_size` from bytes to "2.5 MB"
- ✅ Handle missing fields with defaults
- ✅ Support both snake_case and camelCase from backend

**File:** `/src/services/datasets/datasetTransformers.ts`

### Test the Integration

1. **Start your backend:**
   ```bash
   uvicorn main:app --reload
   ```

2. **Test the API directly:**
   ```bash
   curl http://localhost:8000/api/datasets/
   ```
   
   You should see JSON array with datasets.

3. **Check frontend:**
   - Open browser console (F12)
   - Look for these logs:
     ```
     🔄 Fetching datasets (backend filters by auth token)
     ✅ Datasets fetched: [...]
     ```

4. **Verify UI:**
   - Datasets should appear in the tree view
   - Click on a dataset to see details
   - All fields (rows, columns, size) should show correctly

---

## Troubleshooting

### Issue: "No datasets appear in UI"

**Check 1: Backend returns data**
```bash
curl http://localhost:8000/api/datasets/ | jq
```
Should return an array of datasets.

**Check 2: Frontend receives data**
Open browser console:
```javascript
// Check if datasets are fetched
console.log('datasets:', datasets)
```

**Check 3: Database has data**
```sql
SELECT id, name, row_count, column_count, status FROM datasets;
```

### Issue: "Datasets show but fields are N/A"

This means `row_count` or `column_count` is NULL/0.

**Fix:**
```bash
python update_existing_datasets.py
```

### Issue: "TypeError: Cannot read property 'X' of undefined"

The backend response is missing required fields.

**Fix:**
Make sure your API returns ALL fields listed in the "Required Backend Response" section above.

---

## Database Schema Reference

### Current Schema (Your Database)
```sql
CREATE TABLE datasets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    workspace_id TEXT NOT NULL,
    parent_id TEXT,
    original_filename TEXT,  -- or file_name
    file_size INTEGER,
    file_path TEXT,
    created_at TIMESTAMP,
    
    -- NEW COLUMNS (add these):
    description TEXT,
    row_count INTEGER DEFAULT 0,
    column_count INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ACTIVE',
    updated_at TIMESTAMP
);
```

### Future Schema (Multi-Table Support)

See `DATABASE_AND_API_SPEC.md` for complete schema with:
- `datasets` - Main collection table
- `dataset_files` - Individual files
- `dataset_relationships` - Table joins
- `dataset_aggregations` - Aggregation configs

---

## API Endpoints Required

### 1. GET /api/datasets/
Returns all datasets for authenticated user/workspace.

### 2. GET /api/datasets/{id}/details
Returns detailed information about a single dataset.

### 3. GET /api/datasets/{id}/preview?rows=100
Returns preview of first N rows.

### 4. GET /api/datasets/{id}/quality
Returns data quality metrics.

### 5. POST /api/datasets/
Upload new dataset (already working).

See `BACKEND_FASTAPI_EXAMPLE.py` for complete implementation.

---

## Quick Start Checklist

- [ ] 1. Run SQL migration to add columns
- [ ] 2. Run `update_existing_datasets.py` to populate data
- [ ] 3. Update backend API to return correct format
- [ ] 4. Restart backend server
- [ ] 5. Refresh frontend
- [ ] 6. Verify datasets appear in UI

---

## Files Created

1. **DATABASE_AND_API_SPEC.md** - Complete database schema and API specification
2. **BACKEND_FASTAPI_EXAMPLE.py** - FastAPI endpoint examples
3. **SQL_MIGRATION.sql** - SQL commands to migrate database
4. **update_existing_datasets.py** - Script to populate missing data
5. **FIX_DATASETS_README.md** - This file

---

## Next Steps: Multi-Table Support

Once single-table datasets are working, you can add multi-table collection support:

1. Create additional tables (`dataset_files`, `dataset_relationships`, etc.)
2. Add `POST /api/datasets/multi-table` endpoint
3. Frontend already supports multi-table collections (currently using mock data)

See `DATABASE_AND_API_SPEC.md` for complete implementation guide.

---

## Support

If you run into issues:

1. Check browser console for errors
2. Check backend logs for API errors
3. Verify database schema: `PRAGMA table_info(datasets);`
4. Test API directly: `curl http://localhost:8000/api/datasets/`

The frontend is already fully implemented and working with mock data. You just need to ensure your backend returns data in the correct format!
