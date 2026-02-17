# ML Platform Data Management Architecture

## Current State vs Target State

### CURRENT STATE (What You Have)
```
┌─────────────────────────────────────────────────────────────────┐
│ SQLite Database                                                 │
├─────────────────────────────────────────────────────────────────┤
│ datasets table:                                                 │
│   - id                                                          │
│   - name                                                        │
│   - workspace_id                                                │
│   - parent_id (NULL)                                            │
│   - original_filename (or file_name)                            │
│   - file_size                                                   │
│   - file_path                                                   │
│   - created_at                                                  │
│                                                                 │
│ ❌ MISSING: row_count, column_count, status, updated_at        │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ FastAPI Backend                                                 │
├─────────────────────────────────────────────────────────────────┤
│ GET /api/datasets/                                              │
│                                                                 │
│ ❌ Returns incomplete data:                                    │
│ {                                                               │
│   "id": "...",                                                  │
│   "name": "loan_ds",                                            │
│   "workspace_id": "...",                                        │
│   "original_filename": "sample_data.csv",                       │
│   "file_size": 35687,                                           │
│   "created_at": "2026-02-07..."                                 │
│ }                                                               │
│                                                                 │
│ 🚫 Missing: row_count, column_count, status, etc.              │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ Frontend (React)                                                │
├─────────────────────────────────────────────────────────────────┤
│ datasetService.getDatasets()                                    │
│         │                                                       │
│         ▼                                                       │
│ transformDataset() - tries to map fields                        │
│         │                                                       │
│         ▼                                                       │
│ ❌ Result: fields are undefined/null                           │
│         │                                                       │
│         ▼                                                       │
│ DatasetTreeView shows "N/A" everywhere                          │
│                                                                 │
│ 🚫 No datasets visible in UI                                   │
└─────────────────────────────────────────────────────────────────┘
```

---

### TARGET STATE (After Fix)
```
┌─────────────────────────────────────────────────────────────────┐
│ SQLite Database (Updated Schema)                               │
├─────────────────────────────────────────────────────────────────┤
│ datasets table:                                                 │
│   - id                      PRIMARY KEY                         │
│   - name                    NOT NULL                            │
│   - workspace_id            NOT NULL                            │
│   - description             TEXT                                │
│   - file_name              (original_filename)                  │
│   - file_path               NOT NULL                            │
│   - file_size               INTEGER (bytes)                     │
│   - row_count               INTEGER ✅                          │
│   - column_count            INTEGER ✅                          │
│   - status                  TEXT ('ACTIVE') ✅                  │
│   - created_at              TIMESTAMP                           │
│   - updated_at              TIMESTAMP ✅                        │
│                                                                 │
│ ✅ All required fields present                                 │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ FastAPI Backend (Updated)                                      │
├─────────────────────────────────────────────────────────────────┤
│ GET /api/datasets/                                              │
│                                                                 │
│ ✅ Returns complete data:                                      │
│ [                                                               │
│   {                                                             │
│     "id": "2d5e78bd...",                                        │
│     "name": "loan_ds",                                          │
│     "description": null,                                        │
│     "file_name": "sample_data.csv",                             │
│     "file_path": "data/01_raw/.../sample_data.csv",             │
│     "file_size": 35687,                                         │
│     "row_count": 1000,              ✅                          │
│     "column_count": 15,             ✅                          │
│     "quality_score": null,                                      │
│     "status": "ACTIVE",             ✅                          │
│     "workspace_id": "400e5a41...",                              │
│     "project_id": "400e5a41...",                                │
│     "created_at": "2026-02-07T01:36:10.161272Z",                │
│     "updated_at": null                                          │
│   }                                                             │
│ ]                                                               │
└─────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────────────┐
│ Frontend (React) - Updated Transformer                         │
├─────────────────────────────────────────────────────────────────┤
│ datasetService.getDatasets()                                    │
│         │                                                       │
│         ▼                                                       │
│ transformDataset() - maps all fields correctly ✅               │
│   {                                                             │
│     id: "2d5e78bd...",                                          │
│     name: "loan_ds",                                            │
│     fileName: "sample_data.csv",                                │
│     fileSize: "34.85 KB",           ← Formatted                 │
│     fileSizeBytes: 35687,                                       │
│     rowCount: 1000,                 ✅                          │
│     columnCount: 15,                ✅                          │
│     status: "ACTIVE",               ✅                          │
│     ...                                                         │
│   }                                                             │
│         │                                                       │
│         ▼                                                       │
│ ✅ DatasetTreeView displays everything correctly               │
│                                                                 │
│ ┌─────────────────────┐  ┌───────────────────────────────────┐ │
│ │ Tree View           │  │ Details Panel                     │ │
│ ├─────────────────────┤  ├───────────────────────────────────┤ │
│ │ 📊 test             │  │ loan_ds                           │ │
│ │                     │  │ ─────────────────────────────────│ │
│ │ 🗂️ Multi-Table (1)  │  │ Rows: 1,000                      │ │
│ │   🏠 Home Credit... │  │ Columns: 15                      │ │
│ │                     │  │ Size: 34.85 KB                   │ │
│ │ 📁 Datasets (2)     │  │ Quality: N/A                     │ │
│ │   📄 loan_ds  ✅    │  │                                   │ │
│ │   📄 orders         │  │ Dataset Information              │ │
│ │                     │  │ File Name: sample_data.csv       │ │
│ └─────────────────────┘  │ Status: ACTIVE                   │ │
│                          │ Uploaded: Recently               │ │
│                          └───────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### 1. Dataset Upload Flow
```
User uploads CSV
       │
       ▼
┌──────────────────────┐
│ Frontend             │
│ - Select file        │
│ - Enter name         │
│ - Click upload       │
└──────────────────────┘
       │
       │ POST /api/datasets/
       │ FormData: { file, name, project_id }
       ▼
┌──────────────────────┐
│ FastAPI Backend      │
│ 1. Save file         │
│ 2. Read CSV          │───┐
│ 3. Calculate stats   │   │ df = pd.read_csv(file)
│ 4. Store in DB       │   │ row_count = len(df)
└──────────────────────┘   │ column_count = len(df.columns)
       │                   │
       │                   ▼
       │         ┌─────────────────────┐
       │         │ INSERT INTO datasets│
       │         │ VALUES (             │
       │         │   id,                │
       │         │   name,              │
       │         │   file_name,         │
       │         │   file_size,         │
       │         │   row_count,    ✅   │
       │         │   column_count, ✅   │
       │         │   status,       ✅   │
       │         │   ...                │
       │         │ )                    │
       │         └─────────────────────┘
       ▼
Frontend receives dataset object
       │
       ▼
UI refreshes and shows new dataset
```

### 2. Dataset List Fetch Flow
```
Page loads
       │
       ▼
┌──────────────────────┐
│ DataManagement.tsx   │
│ useEffect(() => {    │
│   refetchDatasets()  │
│ })                   │
└──────────────────────┘
       │
       │ GET /api/datasets/
       ▼
┌──────────────────────┐
│ FastAPI Backend      │
│ SELECT * FROM        │
│   datasets           │
│ WHERE workspace_id   │
│   = ?                │
└──────────────────────┘
       │
       │ Returns JSON array
       ▼
┌──────────────────────┐
│ datasetService       │
│ .getDatasets()       │
│   .map(              │
│     transformDataset │
│   )                  │
└──────────────────────┘
       │
       │ Transformed data
       ▼
┌──────────────────────┐
│ DatasetTreeView      │
│ - Shows tree         │
│ - Shows details      │
│ - All fields visible │
└──────────────────────┘
```

---

## File Structure

### Backend
```
backend/
├── main.py
├── routers/
│   └── datasets.py          ← Update this with BACKEND_FASTAPI_EXAMPLE.py
├── models/
│   └── dataset.py
├── database/
│   └── db.sqlite            ← Run SQL_MIGRATION.sql on this
└── data/
    └── 01_raw/
        └── {workspace_id}/
            ├── sample_data.csv
            └── ecommerce_orders_dataset.csv
```

### Frontend
```
frontend/src/
├── services/
│   └── datasets/
│       ├── datasetService.ts      ← Already correct ✅
│       └── datasetTransformers.ts ← Updated ✅
├── app/
│   └── components/
│       ├── DataManagement.tsx     ← Already correct ✅
│       └── DatasetTreeView.tsx    ← Already correct ✅
└── types/
    └── datasetCollection.ts       ← For multi-table support
```

---

## Migration Steps

### Step 1: Database
```bash
# Run SQL migration
sqlite3 your_database.db < SQL_MIGRATION.sql

# Verify schema
sqlite3 your_database.db "PRAGMA table_info(datasets);"
```

### Step 2: Populate Data
```bash
# Edit DATABASE_PATH in script
vim update_existing_datasets.py

# Run script
python update_existing_datasets.py
```

### Step 3: Update Backend
```bash
# Copy code from BACKEND_FASTAPI_EXAMPLE.py
# Update your routers/datasets.py

# Restart server
uvicorn main:app --reload
```

### Step 4: Test
```bash
# Test API
curl http://localhost:8000/api/datasets/ | jq

# Should return:
# [
#   {
#     "id": "...",
#     "name": "loan_ds",
#     "row_count": 1000,    ✅
#     "column_count": 15,   ✅
#     ...
#   }
# ]
```

### Step 5: Verify Frontend
```
1. Open http://localhost:5173
2. Navigate to Data Management
3. See datasets in tree view ✅
4. Click dataset to see details ✅
5. All fields should show correctly ✅
```

---

## Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| "No datasets appear" | Backend not returning data | Check API with curl |
| "Fields show N/A" | Missing row_count/column_count | Run update_existing_datasets.py |
| "TypeError in transformer" | Backend response format wrong | Check BACKEND_FASTAPI_EXAMPLE.py |
| "Database locked" | Another process using DB | Close all connections |
| "File not found" | Wrong file_path in DB | Verify file_path values |

---

## Future: Multi-Table Collections

Once single-table datasets work, add multi-table support:

```
┌─────────────────────────────────────────────────────────────────┐
│ Multi-Table Collection: "Home Credit Default Risk"             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Primary Table: application_train.csv (307,511 rows)            │
│         │                                                       │
│         ├─── bureau.csv (1,716,428 rows)                        │
│         │    └─── bureau_balance.csv (27,299,925 rows)          │
│         │                                                       │
│         ├─── previous_application.csv (1,670,214 rows)          │
│         │    └─── installments_payments.csv (13,605,401 rows)   │
│         │                                                       │
│         └─── credit_card_balance.csv (3,840,312 rows)           │
│                                                                 │
│  Relationships: 6 table joins configured                        │
│  Aggregations: 12 features engineered                           │
│  Status: Ready for training                                     │
└─────────────────────────────────────────────────────────────────┘
```

See `DATABASE_AND_API_SPEC.md` for complete implementation.

---

## Summary

✅ **Frontend**: Already implemented and working with mock data
✅ **Transformer**: Updated to handle backend response correctly
❌ **Database**: Missing columns (add with SQL_MIGRATION.sql)
❌ **Backend**: Not returning complete data (update with BACKEND_FASTAPI_EXAMPLE.py)

**Fix in 3 steps:**
1. Update database schema
2. Populate missing data
3. Update backend API

**Then everything will work! 🎉**
