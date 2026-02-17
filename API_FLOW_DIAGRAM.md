# Multi-Table API Integration Flow Diagram

## Complete Request/Response Flow

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FRONTEND COMPONENTS                                │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ User Actions
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      MultiTableWizardFullScreen.tsx                          │
│  ┌────────────┬────────────┬────────────┬────────────┬──────────────┐      │
│  │  Step 1    │  Step 2    │  Step 3    │  Step 4    │   Step 5     │      │
│  │  Upload    │  Primary   │  Relations │  Aggregate │   Review     │      │
│  └────────────┴────────────┴────────────┴────────────┴──────────────┘      │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ Calls Service Methods
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         collectionService.ts                                 │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────┐      │
│  │ create()              → POST /api/v1/collections/                 │      │
│  │ getColumns()          → GET  /collections/{id}/tables/{t}/columns │      │
│  │ setPrimary()          → PUT  /collections/{id}/primary            │      │
│  │ suggestRelationships()→ GET  /collections/{id}/relationships/suggest│   │
│  │ createRelationship()  → POST /collections/{id}/relationships      │      │
│  │ createAggregation()   → POST /collections/{id}/aggregations       │      │
│  │ getReview()           → GET  /collections/{id}/review             │      │
│  │ process()             → POST /collections/{id}/process            │      │
│  └──────────────────────────────────────────────────────────────────┘      │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ Uses Transformers
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      collectionTransformers.ts                               │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────┐           │
│  │  API Response  ──transformTable()──>  Frontend TableFile    │           │
│  │  table_name    ──────────────────>    name                  │           │
│  │  file_name     ──────────────────>    filename              │           │
│  │  role          ──────────────────>    isPrimary             │           │
│  │                                                              │           │
│  │  API Request   <─relationshipToApi─   Frontend Relationship │           │
│  │  left_table_id <─────────────────     leftTable (NAME)      │           │
│  │                   (looks up ID)                              │           │
│  └─────────────────────────────────────────────────────────────┘           │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      │ HTTP Requests
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           FASTAPI BACKEND                                    │
│                      http://192.168.1.147:8000                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## Data Flow: Step 1 (Upload Files)

```
User: Selects 6 CSV files + enters name
         │
         ▼
┌─────────────────────────────────────────┐
│  MultiTableWizardFullScreen             │
│  - files: File[]                        │
│  - collectionName: string               │
└─────────────────────────────────────────┘
         │
         │ handleNext()
         ▼
┌─────────────────────────────────────────┐
│  collectionService.create()             │
│  - Creates FormData                     │
│  - Appends files + metadata             │
└─────────────────────────────────────────┘
         │
         │ POST /api/v1/collections/
         │ Content-Type: multipart/form-data
         ▼
┌─────────────────────────────────────────┐
│  FastAPI Backend                        │
│  - Saves files to disk                  │
│  - Creates dataset records              │
│  - Creates collection record            │
│  - Creates collection_tables records    │
│  - Analyzes CSVs (row count, columns)   │
└─────────────────────────────────────────┘
         │
         │ Returns JSON
         ▼
{
  "id": "col-uuid",
  "name": "Home Credit",
  "tables": [
    {
      "id": "tbl-001",
      "table_name": "application_train",
      "file_name": "application_train.csv",
      "row_count": 307511,
      "column_count": 122,
      "dataset_id": "ds-001"
    },
    ...
  ]
}
         │
         │ transformTable() for each table
         ▼
┌─────────────────────────────────────────┐
│  Frontend State Update                  │
│  - setCollectionId("col-uuid")          │
│  - setTables([...])                     │
│  - columns: [] (empty initially)        │
└─────────────────────────────────────────┘
         │
         │ For each table...
         ▼
┌─────────────────────────────────────────┐
│  collectionService.getColumns()         │
│  GET /collections/col-uuid/tables/      │
│      tbl-001/columns                    │
└─────────────────────────────────────────┘
         │
         │ Returns columns
         ▼
{
  "columns": [
    {
      "name": "SK_ID_CURR",
      "dtype": "int64",
      "display_type": "INTEGER",
      "is_potential_key": true,
      "unique_count": 307511
    },
    ...
  ]
}
         │
         │ transformColumn() for each
         ▼
┌─────────────────────────────────────────┐
│  Frontend State Update                  │
│  - tables[0].columns = [                │
│      { name: "SK_ID_CURR",              │
│        type: "INTEGER",                 │
│        isPrimaryKey: true }             │
│    ]                                    │
└─────────────────────────────────────────┘
         │
         │ All tables have real columns!
         ▼
    Navigate to Step 2
```

---

## Data Flow: Step 3 (Relationships)

```
User: Drags connection from table A to table B
         │
         ▼
┌─────────────────────────────────────────┐
│  RelationshipDiagramV2                  │
│  - onConnect(leftTable, rightTable)     │
└─────────────────────────────────────────┘
         │
         │ Opens dialog
         ▼
┌─────────────────────────────────────────┐
│  Relationship Dialog                    │
│  - User selects:                        │
│    leftKey: "SK_ID_CURR"                │
│    rightKey: "SK_ID_CURR"               │
│    joinType: "left"                     │
└─────────────────────────────────────────┘
         │
         │ onClick="Create"
         ▼
┌─────────────────────────────────────────┐
│  MultiTableWizardFullScreen             │
│  handleCreateRelationship()             │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  collectionService.createRelationship() │
│  - Passes: rel, tables                  │
└─────────────────────────────────────────┘
         │
         │ relationshipToApi(rel, tables)
         ▼
┌─────────────────────────────────────────┐
│  Transformer: Lookup IDs                │
│  leftTable: "application_train"         │
│    → left_table_id: "tbl-001-uuid"      │
│  rightTable: "bureau"                   │
│    → right_table_id: "tbl-002-uuid"     │
└─────────────────────────────────────────┘
         │
         │ POST /api/v1/collections/col-uuid/relationships
         ▼
{
  "left_table_id": "tbl-001-uuid",
  "right_table_id": "tbl-002-uuid",
  "left_column": "SK_ID_CURR",
  "right_column": "SK_ID_CURR",
  "join_type": "left"
}
         │
         │ Backend validates relationship
         ▼
┌─────────────────────────────────────────┐
│  FastAPI: Relationship Validator        │
│  - Checks if columns exist              │
│  - Compares data types                  │
│  - Counts matches                       │
│  - Detects cardinality (1:N, N:M)       │
└─────────────────────────────────────────┘
         │
         │ Returns with validation
         ▼
{
  "id": "rel-uuid",
  "left_table_name": "application_train",
  "right_table_name": "bureau",
  "left_column": "SK_ID_CURR",
  "right_column": "SK_ID_CURR",
  "join_type": "left",
  "validation": {
    "is_validated": true,
    "relationship_type": "one_to_many",
    "match_count": 305811,
    "match_percentage": 99.45,
    "orphan_left_count": 1700,
    "orphan_right_count": 0
  },
  "preview_sql": "application_train.SK_ID_CURR = bureau.SK_ID_CURR"
}
         │
         │ transformRelationship()
         ▼
┌─────────────────────────────────────────┐
│  Frontend State Update                  │
│  setRelationships([...relationships, {  │
│    id: "rel-uuid",                      │
│    leftTable: "application_train",      │
│    rightTable: "bureau",                │
│    leftKey: "SK_ID_CURR",               │
│    rightKey: "SK_ID_CURR",              │
│    joinType: "left",                    │
│    relationshipType: "1:N",             │
│    _validation: { ... }                 │
│  }])                                    │
└─────────────────────────────────────────┘
         │
         │ Show success toast
         ▼
   "Relationship created! 99.45% match"
```

---

## Data Flow: Step 5 (Process)

```
User: Clicks "Create & Process"
         │
         ▼
┌─────────────────────────────────────────┐
│  MultiTableWizardFullScreen             │
│  handleProcess()                        │
└─────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────┐
│  collectionService.process()            │
└─────────────────────────────────────────┘
         │
         │ POST /api/v1/collections/col-uuid/process
         ▼
{
  "output_name": "home_credit_merged",
  "drop_duplicates": false,
  "handle_missing": "keep"
}
         │
         ▼
┌───────────────────────────────────────────────────┐
│  FastAPI: Data Processing Pipeline                │
│                                                    │
│  1. Load primary table                            │
│     └─> application_train.csv (307,511 rows)      │
│                                                    │
│  2. For each relationship:                        │
│     ├─> Load related table                        │
│     ├─> Apply aggregations (if configured)        │
│     └─> Perform join (LEFT/INNER/etc.)            │
│                                                    │
│  3. Apply aggregations:                           │
│     ├─> bureau: GROUP BY SK_ID_CURR               │
│     │   └─> sum(AMT_CREDIT_SUM) → BUREAU_AMT_..   │
│     ├─> credit_card_balance: GROUP BY SK_ID_CURR  │
│     └─> ...                                        │
│                                                    │
│  4. Final merge:                                  │
│     └─> 307,511 rows × 245 columns                │
│                                                    │
│  5. Save merged CSV                               │
│     └─> data/01_raw/proj-abc/home_credit_merged   │
│                                                    │
│  6. Create dataset record                         │
│     └─> merged_dataset_id: "ds-merged-uuid"       │
└───────────────────────────────────────────────────┘
         │
         │ Processing complete (14.7 seconds)
         ▼
{
  "status": "processed",
  "collection_id": "col-uuid",
  "merged_dataset_id": "ds-merged-uuid",
  "merged_file_path": "data/.../home_credit_merged.csv",
  "rows_before": 307511,
  "rows_after": 307511,
  "columns_after": 245,
  "tables_joined": 5,
  "duration_seconds": 14.7,
  "output_columns": [
    "SK_ID_CURR", "TARGET", ...,
    "BUREAU_AMT_CREDIT_SUM_sum",
    "BUREAU_AMT_CREDIT_SUM_mean",
    ...
  ]
}
         │
         ▼
┌─────────────────────────────────────────┐
│  Frontend State Update                  │
│  - collection.status = "ready"          │
│  - collection.mergedDataset = {         │
│      rowCount: 307511,                  │
│      columnCount: 245,                  │
│      datasetId: "ds-merged-uuid"        │
│    }                                    │
└─────────────────────────────────────────┘
         │
         │ Show success toast
         ▼
   "Collection processed! 307,511 rows, 245 columns"
         │
         ▼
    Close wizard → Refresh DatasetTreeView
```

---

## Name vs ID Resolution

### Frontend Uses NAMES:
```typescript
{
  leftTable: "application_train",   // ← STRING name
  rightTable: "bureau"              // ← STRING name
}
```

### API Uses IDs:
```json
{
  "left_table_id": "tbl-001-uuid",   // ← UUID
  "right_table_id": "tbl-002-uuid"   // ← UUID
}
```

### Transformer Resolves:
```typescript
export function relationshipToApi(rel, tables) {
  const leftTable = tables.find(t => t.name === rel.leftTable);
  const rightTable = tables.find(t => t.name === rel.rightTable);
  
  return {
    left_table_id: leftTable?.id,     // ← Lookup!
    right_table_id: rightTable?.id,   // ← Lookup!
    left_column: rel.leftKey,
    right_column: rel.rightKey,
    join_type: rel.joinType,
  };
}
```

**Why?**
- ✅ Frontend uses human-readable names for UI
- ✅ API uses UUIDs for database relationships
- ✅ Transformer bridges the gap automatically
- ✅ No manual ID lookups needed in components!

---

## Error Flow

```
Frontend                  Service                   API
   │                        │                        │
   │  call method()         │                        │
   ├───────────────────────>│                        │
   │                        │  POST /api/...         │
   │                        ├───────────────────────>│
   │                        │                        │
   │                        │  ❌ 400 Bad Request    │
   │                        │<───────────────────────┤
   │                        │  {                     │
   │                        │    "detail": "..."     │
   │                        │  }                     │
   │                        │                        │
   │  ❌ Error thrown       │  handleResponse()      │
   │<───────────────────────┤  - Parses JSON         │
   │  error.message =       │  - Extracts "detail"   │
   │  "Column not found"    │  - Throws Error        │
   │                        │                        │
   │  Display toast         │                        │
   ├─> toast.error(...)     │                        │
```

**Error Handling:**
```typescript
try {
  await collectionService.createRelationship(...);
} catch (error: any) {
  // error.message already contains user-friendly message
  toast.error(error.message);
}
```

---

## Type Safety Flow

```
┌────────────────────────────────────────────┐
│  TypeScript Types (types/datasetCollection)│
│  ┌──────────────────────────────────────┐  │
│  │ TableFile                            │  │
│  │ TableRelationship                    │  │
│  │ AggregationConfig                    │  │
│  │ DatasetCollection                    │  │
│  └──────────────────────────────────────┘  │
└────────────────────────────────────────────┘
                   ▲
                   │ imports
                   │
┌────────────────────────────────────────────┐
│  Service Layer (collectionService.ts)      │
│  - All methods return typed data           │
│  - Transformers ensure correct shape       │
└────────────────────────────────────────────┘
                   ▲
                   │ imports
                   │
┌────────────────────────────────────────────┐
│  Components                                │
│  - TypeScript autocomplete works           │
│  - Catches bugs at compile time            │
│  - IDE shows available fields              │
└────────────────────────────────────────────┘
```

**Example:**
```typescript
// TypeScript knows these exist:
collection.status        // ✅ "draft" | "ready" | "processing" | ...
collection.tables        // ✅ TableFile[]
collection.relationships // ✅ TableRelationship[]

// TypeScript catches typos:
collection.statu         // ❌ Property 'statu' does not exist
collection.tbles         // ❌ Property 'tbles' does not exist
```

---

## Summary

**You now have:**

✅ Complete type definitions (15+ types)
✅ Service layer (20+ methods)
✅ Transformers (bidirectional)
✅ Error handling
✅ Type safety
✅ Name ↔ ID resolution
✅ Bug fixes (#1, #2)

**Ready to integrate:**

1. Wire up MultiTableWizardFullScreen
2. Wire up DataManagement
3. Wire up MultiTableDetailsModal
4. Test with Home Credit dataset

**Time estimate:** 8-12 hours

**Let's build! 🚀**
