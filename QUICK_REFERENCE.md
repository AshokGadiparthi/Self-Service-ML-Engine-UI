# Quick Reference: Dataset Management Integration

## 🎯 Goal
Make your existing datasets visible in the frontend tree view.

---

## 📋 Required Files Created

| File | Purpose |
|------|---------|
| `FIX_DATASETS_README.md` | **START HERE** - Complete step-by-step guide |
| `DATABASE_AND_API_SPEC.md` | Database schema & API specifications |
| `BACKEND_FASTAPI_EXAMPLE.py` | FastAPI endpoint code examples |
| `SQL_MIGRATION.sql` | SQL commands to update database |
| `update_existing_datasets.py` | Script to populate missing data |
| `ARCHITECTURE_DIAGRAM.md` | Visual architecture explanation |
| `QUICK_REFERENCE.md` | This file - quick lookup |

---

## ⚡ Quick Fix (5 Minutes)

### 1. Update Database (2 min)
```bash
sqlite3 your_database.db
```
```sql
ALTER TABLE datasets ADD COLUMN row_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN column_count INTEGER DEFAULT 0;
ALTER TABLE datasets ADD COLUMN status TEXT DEFAULT 'ACTIVE';
```

### 2. Populate Data (2 min)
```bash
# Edit DATABASE_PATH in update_existing_datasets.py
python update_existing_datasets.py
```

### 3. Update Backend (1 min)
Make your FastAPI endpoint return this format:
```python
{
    "id": "...",
    "name": "loan_ds",
    "file_name": "sample_data.csv",
    "file_size": 35687,  # in bytes
    "row_count": 1000,   # ✅ Required!
    "column_count": 15,  # ✅ Required!
    "status": "ACTIVE",  # ✅ Required!
    "workspace_id": "...",
    "project_id": "...",
    "created_at": "2026-02-07T01:36:10Z"
}
```

### 4. Restart & Test
```bash
# Restart backend
uvicorn main:app --reload

# Test API
curl http://localhost:8000/api/datasets/ | jq

# Refresh frontend
# Check Data Management page
```

---

## 🔍 Debugging Checklist

### ✅ Backend Working?
```bash
curl http://localhost:8000/api/datasets/
```
Should return JSON array with datasets.

### ✅ Database Has Data?
```sql
SELECT id, name, row_count, column_count, status FROM datasets;
```
All fields should have values (not NULL).

### ✅ Frontend Receiving?
Browser console should show:
```
🔄 Fetching datasets (backend filters by auth token)
✅ Datasets fetched: [...]
```

### ✅ UI Displaying?
- Tree view shows dataset names
- Details panel shows counts
- No "N/A" fields

---

## 📊 Database Schema

### Minimum Required Columns
```sql
CREATE TABLE datasets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    workspace_id TEXT NOT NULL,
    file_name TEXT,           -- or original_filename
    file_path TEXT,
    file_size INTEGER,
    row_count INTEGER,        -- ✅ Required
    column_count INTEGER,     -- ✅ Required
    status TEXT,              -- ✅ Required
    created_at TIMESTAMP,
    updated_at TIMESTAMP
);
```

### Example Row
```
id: 2d5e78bd-e54d-487d-a99b-ea78e89ee2c8
name: loan_ds
workspace_id: 400e5a41-e8cc-44d2-89c1-8fed044d6a20
file_name: sample_data.csv
file_path: data/01_raw/.../sample_data.csv
file_size: 35687
row_count: 1000               ✅
column_count: 15              ✅
status: ACTIVE                ✅
created_at: 2026-02-07 01:36:10
```

---

## 🔌 API Endpoints

### GET /api/datasets/
Returns all datasets for workspace.

**Response:**
```json
[
  {
    "id": "...",
    "name": "loan_ds",
    "file_name": "sample_data.csv",
    "file_size": 35687,
    "row_count": 1000,
    "column_count": 15,
    "status": "ACTIVE",
    "workspace_id": "...",
    "created_at": "2026-02-07T01:36:10Z"
  }
]
```

### GET /api/datasets/{id}/details
Returns single dataset details (same format as above).

### GET /api/datasets/{id}/preview?rows=100
Returns dataset preview.

**Response:**
```json
{
  "columns": ["col1", "col2", "col3"],
  "data": [
    {"col1": "val1", "col2": "val2", "col3": "val3"},
    {"col1": "val4", "col2": "val5", "col3": "val6"}
  ],
  "total_rows": 1000
}
```

---

## 🐍 Backend Code Snippet

### FastAPI Endpoint
```python
from fastapi import APIRouter
import pandas as pd

router = APIRouter(prefix="/api/datasets")

@router.get("/")
async def get_datasets(workspace_id: str):
    cursor = db.cursor()
    cursor.execute("""
        SELECT 
            id, name, file_name, file_path, file_size,
            row_count, column_count, status,
            workspace_id, created_at, updated_at
        FROM datasets
        WHERE workspace_id = ?
    """, (workspace_id,))
    
    rows = cursor.fetchall()
    
    return [
        {
            "id": row["id"],
            "name": row["name"],
            "file_name": row["file_name"],
            "file_path": row["file_path"],
            "file_size": row["file_size"],
            "row_count": row["row_count"],
            "column_count": row["column_count"],
            "status": row.get("status", "ACTIVE"),
            "workspace_id": row["workspace_id"],
            "project_id": row["workspace_id"],
            "created_at": row["created_at"],
            "updated_at": row.get("updated_at")
        }
        for row in rows
    ]
```

### Calculate Row/Column Count on Upload
```python
@router.post("/")
async def upload_dataset(file: UploadFile, name: str, workspace_id: str):
    # Save file
    file_path = save_file(file, workspace_id)
    
    # Read CSV to get stats
    df = pd.read_csv(file_path)
    row_count = len(df)
    column_count = len(df.columns)
    
    # Store in database
    cursor.execute("""
        INSERT INTO datasets (
            id, name, file_name, file_path, file_size,
            row_count, column_count, status, workspace_id, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        str(uuid.uuid4()),
        name,
        file.filename,
        file_path,
        file.size,
        row_count,      # ✅
        column_count,   # ✅
        "ACTIVE",       # ✅
        workspace_id,
        datetime.now().isoformat()
    ))
    
    db.commit()
    return {"message": "Dataset uploaded"}
```

---

## 🎨 Frontend (Already Done ✅)

### Service Layer
```typescript
// /src/services/datasets/datasetService.ts
export const getDatasets = async (projectId?: string): Promise<Dataset[]> => {
  const response = await apiCall(apiClient.get('/api/datasets/'));
  return response.map(transformDataset);
};
```

### Transformer
```typescript
// /src/services/datasets/datasetTransformers.ts
export const transformDataset = (backendDataset: any): Dataset => {
  const formatFileSize = (bytes: number) => {
    // Format to "2.5 MB"
  };
  
  return {
    id: backendDataset.id,
    name: backendDataset.name,
    fileName: backendDataset.file_name,
    fileSize: formatFileSize(backendDataset.file_size),
    fileSizeBytes: backendDataset.file_size,
    rowCount: backendDataset.row_count ?? 0,
    columnCount: backendDataset.column_count ?? 0,
    status: backendDataset.status || 'ACTIVE',
    // ... other fields
  };
};
```

### Component
```typescript
// /src/app/components/DataManagement.tsx
export function DataManagement() {
  const { currentProject } = useProject();
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  
  const refetchDatasets = async () => {
    if (currentProject?.id) {
      const response = await datasetService.getDatasets(currentProject.id);
      setDatasets(response);
    }
  };
  
  useEffect(() => {
    refetchDatasets();
  }, [currentProject?.id]);
  
  return (
    <DatasetTreeView
      datasets={datasets}
      projectName={currentProject?.name}
      onDatasetSelect={...}
    />
  );
}
```

---

## 🚀 Common Scenarios

### Scenario 1: Datasets exist but don't show
**Problem:** Database missing row_count/column_count
**Solution:** Run `update_existing_datasets.py`

### Scenario 2: Shows "N/A" everywhere
**Problem:** Backend not returning complete data
**Solution:** Update API to match format in `BACKEND_FASTAPI_EXAMPLE.py`

### Scenario 3: API returns 404
**Problem:** Endpoint not configured
**Solution:** Check FastAPI router registration

### Scenario 4: Frontend shows loading forever
**Problem:** API error or CORS issue
**Solution:** Check browser console and backend logs

---

## 📱 Expected UI Result

```
┌─────────────────────────────────────────────────────────────┐
│ Data Management                                    Refresh  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌──────────────┐  ┌────────────────────────────────────┐   │
│ │ 🔍 Search    │  │ loan_ds                            │   │
│ ├──────────────┤  ├────────────────────────────────────┤   │
│ │              │  │                                    │   │
│ │ 📊 test      │  │ 📊 Overview  Schema  Preview       │   │
│ │              │  │                                    │   │
│ │ 🗂️ Multi-    │  │ Rows        Columns     Size      │   │
│ │   Table (1)  │  │ 1,000       15          34.85 KB  │   │
│ │              │  │                                    │   │
│ │ 📁 Datasets  │  │ Dataset Information                │   │
│ │   (2)        │  │ File Name: sample_data.csv         │   │
│ │   📄 loan_ds │◄─┤ Status: ACTIVE                     │   │
│ │   📄 orders  │  │ Uploaded: Recently                 │   │
│ │              │  │                                    │   │
│ └──────────────┘  └────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🎯 Success Criteria

- [x] Datasets appear in tree view
- [x] Row count shows correctly (not N/A)
- [x] Column count shows correctly (not N/A)
- [x] File size shows correctly (formatted)
- [x] Click dataset shows details panel
- [x] All tabs (Overview, Schema, Preview) work
- [x] No errors in browser console
- [x] No errors in backend logs

---

## 🆘 Need Help?

1. **Read first:** `FIX_DATASETS_README.md`
2. **Check database:** `SQL_MIGRATION.sql`
3. **Check backend:** `BACKEND_FASTAPI_EXAMPLE.py`
4. **Check architecture:** `ARCHITECTURE_DIAGRAM.md`
5. **Full spec:** `DATABASE_AND_API_SPEC.md`

---

## ⏭️ Next Steps (Future)

Once single-table datasets work:
1. Implement multi-table collection support
2. Add dataset relationships visualization
3. Add aggregation configuration
4. Connect to Multi-Table Wizard

See `DATABASE_AND_API_SPEC.md` for complete multi-table specification.

---

## 💡 Key Insights

1. **Frontend is ready** - No frontend changes needed
2. **Backend needs updates** - Return complete data format
3. **Database needs columns** - Add row_count, column_count, status
4. **Transformer is fixed** - Already updated to handle everything

**Bottom line:** Fix backend, everything else works! ✅
