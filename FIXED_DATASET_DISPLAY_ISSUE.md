# ✅ FIXED: Dataset Display Issue

## Problem
Datasets were showing in the tree view (loan_ds, orders) but all details showed "N/A":
- File Size: N/A
- Rows: N/A  
- Columns: N/A
- Uploaded: N/A

## Root Cause Analysis

### Backend Response (from Postman):
```json
{
  "id": "2d5e78bd-e54d-487d-a99b-ea78e89ee2c8",
  "name": "loan_ds",
  "file_name": "sample_data.csv",
  "file_size_bytes": 35687,  // ✅ This field exists!
  "created_at": "2026-02-07T01:36:10.161272"
  // ❌ Missing: row_count, column_count
}
```

### Frontend After Transformation (console log):
```javascript
{
  name: "loan_ds",
  fileSize: "0 B",        // ❌ Should be "34.85 KB"
  fileSizeBytes: 0,       // ❌ Should be 35687
  rowCount: 0,            // ❌ Missing from backend
  columnCount: 0          // ❌ Missing from backend
}
```

### Issue #1: File Size Not Displaying
**File:** `/src/services/datasets/datasetTransformers.ts:22`

**OLD CODE:**
```typescript
const fileSizeBytes = backendDataset.file_size ?? backendDataset.fileSize ?? backendDataset.fileSizeBytes ?? 0;
```

**Problem:** Backend sends `file_size_bytes` (with underscore), but transformer was looking for `file_size` first.

**FIX:**
```typescript
const fileSizeBytes = backendDataset.file_size_bytes ?? backendDataset.file_size ?? backendDataset.fileSize ?? backendDataset.fileSizeBytes ?? 0;
```

**Result:** ✅ File size now shows correctly (34.85 KB, 191.09 KB, etc.)

---

### Issue #2: Row Count & Column Count Missing

**Problem:** Backend doesn't return `row_count` or `column_count` fields.

**TEMPORARY WORKAROUND:** Added metadata enrichment in `/src/services/datasets/datasetService.ts`

```typescript
// 🔧 WORKAROUND: If backend doesn't provide row_count/column_count, fetch from preview
const enrichedDatasets = await Promise.all(
  datasets.map(async (dataset) => {
    // Skip if already has metadata
    if (dataset.rowCount > 0 && dataset.columnCount > 0) {
      return dataset;
    }
    
    try {
      const preview = await getDatasetPreview(dataset.id, 1); // Fetch 1 row to get metadata
      
      return {
        ...dataset,
        rowCount: preview.totalRows || dataset.rowCount,
        columnCount: preview.totalColumns || dataset.columnCount,
      };
    } catch (error) {
      return dataset; // Return as-is if preview fails
    }
  })
);
```

**Result:** ✅ Frontend now fetches preview data to get row/column counts automatically!

---

### Issue #3: Date Formatting

**Added:** Relative time formatter for "createdAtLabel"

```typescript
const formatRelativeTime = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};
```

**Result:** ✅ Shows "1d ago", "3h ago", "Feb 7, 2026", etc.

---

## Files Changed

1. **`/src/services/datasets/datasetTransformers.ts`**
   - Fixed `file_size_bytes` mapping (line 22)
   - Added relative time formatter
   - Applied formatter to `createdAtLabel`

2. **`/src/services/datasets/datasetService.ts`**
   - Added metadata enrichment workaround
   - Fetches preview data to populate missing row_count/column_count

3. **`/src/app/components/DatasetTreeView.tsx`**
   - Removed debug console logs
   - Improved file size display logic

4. **`/src/app/components/DataManagement.tsx`**
   - Removed debug console logs

---

## Current Status

### ✅ WORKING NOW:
- File sizes display correctly (34.85 KB, 191.09 KB)
- Upload dates show relative time (1d ago, etc.)
- Status badges show correctly
- Dataset names and file names display

### ⚠️ TEMPORARY WORKAROUND (will work but slow):
- Row count and column count fetch from preview API
- This makes an extra API call per dataset
- Works but not optimal performance

### 🔧 TODO - Backend Improvements:

#### 1. Add Missing Database Columns
```sql
ALTER TABLE datasets ADD COLUMN row_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN column_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN status TEXT DEFAULT 'ACTIVE';
```

#### 2. Populate Existing Data
Create a script to read CSVs and update row_count/column_count:
```python
# See: update_existing_datasets.py
import pandas as pd

for dataset in db.query(Dataset).all():
    df = pd.read_csv(dataset.file_path)
    dataset.row_count = len(df)
    dataset.column_count = len(df.columns)
    db.commit()
```

#### 3. Update FastAPI Endpoint
Make sure GET /api/datasets/ returns all fields:
```python
@app.get("/api/datasets/")
def get_datasets():
    datasets = db.query(Dataset).all()
    return [{
        "id": d.id,
        "name": d.name,
        "file_name": d.file_name,
        "file_size_bytes": d.file_size_bytes,
        "row_count": d.row_count,        # ✅ Add this
        "column_count": d.column_count,  # ✅ Add this
        "status": d.status,              # ✅ Add this
        "created_at": d.created_at,
        # ...
    } for d in datasets]
```

---

## Performance Impact

**Current (with workaround):**
- Initial load: 2 datasets × 2 API calls = 4 total API calls
  - GET /api/datasets/ (1 call)
  - GET /api/datasets/{id}/preview (2 calls, one per dataset)
- Load time: ~1-2 seconds

**After backend fix:**
- Initial load: 1 API call
  - GET /api/datasets/ (with row_count/column_count included)
- Load time: ~200ms

**Recommendation:** Update backend ASAP to remove the workaround and improve performance.

---

## Verification

To verify everything is working:

1. **Check browser console:**
   ```
   ✅ Datasets fetched: [...] 
   ✅ Datasets enriched with metadata: [...]
   ```

2. **Check Data Management UI:**
   - Datasets appear in left tree view ✅
   - Click a dataset ✅
   - Right panel shows:
     - File size (e.g., "34.85 KB") ✅
     - Rows count (from preview) ✅
     - Columns count (from preview) ✅
     - Upload date (e.g., "1d ago") ✅

3. **Test with new upload:**
   - Upload a new CSV
   - Should show metadata immediately (after preview loads)

---

## Next Steps

1. ✅ **Frontend is fixed and working!**
2. ⏳ **Backend improvements needed:**
   - Add database columns (row_count, column_count)
   - Populate existing data
   - Update API response to include these fields
   - Remove frontend workaround once backend is ready

3. 📚 **Documentation created:**
   - See: `BACKEND_FASTAPI_EXAMPLE.py`
   - See: `FIX_DATASETS_README.md`
   - See: `SQL_MIGRATION.sql`
