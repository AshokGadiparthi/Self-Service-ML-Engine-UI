# Database Schema & API Specification for Multi-Table Dataset Support

## Problem Summary
Your current database has a single `datasets` table that stores individual files. You need to support:
1. **Single-table datasets** (like "loan_ds", "orders") - simple CSV files
2. **Multi-table collections** (like "Home Credit Default Risk") - multiple related CSV files with relationships

## Recommended Database Schema

### Option 1: Two-Table Approach (RECOMMENDED)

```sql
-- Main dataset entity (can be single-file OR multi-table collection)
CREATE TABLE datasets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    workspace_id TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('single', 'multi-table')),
    description TEXT,
    status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('UPLOADING', 'PROCESSING', 'ACTIVE', 'ERROR', 'DELETED')),
    
    -- For multi-table collections
    primary_table_id TEXT,  -- FK to dataset_files, identifies the primary table
    target_column TEXT,     -- Target column for ML (e.g., "TARGET")
    
    -- Metadata
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

-- Individual files (both standalone datasets AND files within multi-table collections)
CREATE TABLE dataset_files (
    id TEXT PRIMARY KEY,
    dataset_id TEXT NOT NULL,  -- FK to datasets
    name TEXT NOT NULL,         -- Logical table name (e.g., "application_train", "bureau")
    original_filename TEXT NOT NULL,  -- Original uploaded filename (e.g., "application_train.csv")
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    row_count INTEGER,
    column_count INTEGER,
    
    -- For multi-table collections
    is_primary BOOLEAN DEFAULT FALSE,  -- TRUE for primary table in multi-table collection
    
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE
);

-- Table relationships (for multi-table collections only)
CREATE TABLE dataset_relationships (
    id TEXT PRIMARY KEY,
    dataset_id TEXT NOT NULL,  -- FK to datasets (the multi-table collection)
    source_file_id TEXT NOT NULL,  -- FK to dataset_files
    target_file_id TEXT NOT NULL,  -- FK to dataset_files
    source_column TEXT NOT NULL,   -- Join key in source table
    target_column TEXT NOT NULL,   -- Join key in target table
    join_type TEXT NOT NULL CHECK (join_type IN ('left', 'right', 'inner', 'outer')),
    
    FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE,
    FOREIGN KEY (source_file_id) REFERENCES dataset_files(id) ON DELETE CASCADE,
    FOREIGN KEY (target_file_id) REFERENCES dataset_files(id) ON DELETE CASCADE
);

-- Aggregation configurations (for multi-table collections)
CREATE TABLE dataset_aggregations (
    id TEXT PRIMARY KEY,
    dataset_id TEXT NOT NULL,  -- FK to datasets
    table_file_id TEXT NOT NULL,  -- FK to dataset_files (which table to aggregate)
    group_by_column TEXT NOT NULL,  -- Column to group by (e.g., "SK_ID_CURR")
    prefix TEXT,  -- Prefix for aggregated columns (e.g., "BUREAU_")
    
    FOREIGN KEY (dataset_id) REFERENCES datasets(id) ON DELETE CASCADE,
    FOREIGN KEY (table_file_id) REFERENCES dataset_files(id) ON DELETE CASCADE
);

-- Aggregation features (what columns to aggregate and how)
CREATE TABLE aggregation_features (
    id TEXT PRIMARY KEY,
    aggregation_id TEXT NOT NULL,  -- FK to dataset_aggregations
    column_name TEXT NOT NULL,
    functions TEXT NOT NULL,  -- JSON array: ["mean", "sum", "max", "min", "count"]
    
    FOREIGN KEY (aggregation_id) REFERENCES dataset_aggregations(id) ON DELETE CASCADE
);

-- Column metadata (schema information for each file)
CREATE TABLE dataset_columns (
    id TEXT PRIMARY KEY,
    file_id TEXT NOT NULL,  -- FK to dataset_files
    name TEXT NOT NULL,
    data_type TEXT NOT NULL,  -- 'INTEGER', 'FLOAT', 'VARCHAR', 'DATETIME'
    is_primary_key BOOLEAN DEFAULT FALSE,
    is_nullable BOOLEAN DEFAULT TRUE,
    unique_values INTEGER,
    missing_pct REAL,
    
    FOREIGN KEY (file_id) REFERENCES dataset_files(id) ON DELETE CASCADE
);

-- Indexes for performance
CREATE INDEX idx_datasets_workspace ON datasets(workspace_id);
CREATE INDEX idx_datasets_type ON datasets(type);
CREATE INDEX idx_dataset_files_dataset ON dataset_files(dataset_id);
CREATE INDEX idx_dataset_relationships_dataset ON dataset_relationships(dataset_id);
CREATE INDEX idx_dataset_columns_file ON dataset_columns(file_id);
```

## Data Examples

### Example 1: Single-Table Dataset ("loan_ds")

```sql
-- datasets table
INSERT INTO datasets VALUES (
    '2d5e78bd-e54d-487d-a99b-ea78e89ee2c8',  -- id
    'loan_ds',  -- name
    '400e5a41-e8cc-44d2-89c1-8fed044d6a20',  -- workspace_id
    'single',  -- type
    NULL,  -- description
    'ACTIVE',  -- status
    NULL,  -- primary_table_id (not needed for single)
    NULL,  -- target_column
    '2026-02-07 01:36:10.161272',  -- created_at
    '2026-02-07 01:36:10.161272'   -- updated_at
);

-- dataset_files table (single file)
INSERT INTO dataset_files VALUES (
    'file-loan-1',  -- id
    '2d5e78bd-e54d-487d-a99b-ea78e89ee2c8',  -- dataset_id
    'loan_ds',  -- name
    'sample_data.csv',  -- original_filename
    'data/01_raw/400e5a41-e8cc-44d2-89c1-8fed044d6a20/sample_data.csv',  -- file_path
    35687,  -- file_size
    1000,  -- row_count
    15,  -- column_count
    TRUE,  -- is_primary
    '2026-02-07 01:36:10.161272'  -- uploaded_at
);
```

### Example 2: Multi-Table Collection ("Home Credit Default Risk")

```sql
-- datasets table (the collection)
INSERT INTO datasets VALUES (
    'coll-1',  -- id
    'Home Credit Default Risk',  -- name
    '400e5a41-e8cc-44d2-89c1-8fed044d6a20',  -- workspace_id
    'multi-table',  -- type
    'Comprehensive dataset for predicting loan default risk',  -- description
    'ACTIVE',  -- status
    'file-coll-1-primary',  -- primary_table_id
    'TARGET',  -- target_column
    '2026-02-06 00:00:00',  -- created_at
    '2026-02-06 00:00:00'   -- updated_at
);

-- dataset_files table (multiple files)
INSERT INTO dataset_files VALUES
('file-coll-1-primary', 'coll-1', 'application_train', 'application_train.csv', 
 'data/01_raw/400e5a41.../application_train.csv', 45678912, 307511, 122, TRUE, '2026-02-06 00:00:00'),
('file-coll-1-bureau', 'coll-1', 'bureau', 'bureau.csv',
 'data/01_raw/400e5a41.../bureau.csv', 189234567, 1716428, 17, FALSE, '2026-02-06 00:00:00'),
('file-coll-1-bureau-bal', 'coll-1', 'bureau_balance', 'bureau_balance.csv',
 'data/01_raw/400e5a41.../bureau_balance.csv', 312456789, 27299925, 3, FALSE, '2026-02-06 00:00:00');

-- dataset_relationships table
INSERT INTO dataset_relationships VALUES
('rel-1', 'coll-1', 'file-coll-1-primary', 'file-coll-1-bureau', 
 'SK_ID_CURR', 'SK_ID_CURR', 'left'),
('rel-2', 'coll-1', 'file-coll-1-bureau', 'file-coll-1-bureau-bal',
 'SK_ID_BUREAU', 'SK_ID_BUREAU', 'left');
```

## Required API Endpoints

### 1. GET /api/datasets/ (or /api/datasets/?workspace_id={id})
**Returns all datasets (both single-table and multi-table collections)**

**Response Structure:**
```json
[
  {
    "id": "2d5e78bd-e54d-487d-a99b-ea78e89ee2c8",
    "name": "loan_ds",
    "type": "single",
    "description": null,
    "status": "ACTIVE",
    "workspace_id": "400e5a41-e8cc-44d2-89c1-8fed044d6a20",
    "created_at": "2026-02-07T01:36:10.161272Z",
    "updated_at": "2026-02-07T01:36:10.161272Z",
    
    // Single-table specific fields
    "file_name": "sample_data.csv",
    "file_size": 35687,
    "row_count": 1000,
    "column_count": 15,
    "file_path": "data/01_raw/400e5a41.../sample_data.csv"
  },
  {
    "id": "coll-1",
    "name": "Home Credit Default Risk",
    "type": "multi-table",
    "description": "Comprehensive dataset for predicting loan default risk",
    "status": "ACTIVE",
    "workspace_id": "400e5a41-e8cc-44d2-89c1-8fed044d6a20",
    "created_at": "2026-02-06T00:00:00Z",
    "updated_at": "2026-02-06T00:00:00Z",
    
    // Multi-table specific fields
    "primary_table": "application_train",
    "target_column": "TARGET",
    "tables_count": 5,
    "total_rows": 307511,  // From primary table
    "total_files_size": 983626284,  // Sum of all files
    
    // Optional: embedded tables info
    "tables": [
      {
        "id": "file-coll-1-primary",
        "name": "application_train",
        "filename": "application_train.csv",
        "is_primary": true,
        "row_count": 307511,
        "column_count": 122,
        "file_size": 45678912
      },
      {
        "id": "file-coll-1-bureau",
        "name": "bureau",
        "filename": "bureau.csv",
        "is_primary": false,
        "row_count": 1716428,
        "column_count": 17,
        "file_size": 189234567
      }
      // ... more tables
    ]
  }
]
```

### 2. GET /api/datasets/{id}/details
**Returns detailed information about a dataset (single or multi-table)**

**For Single-Table Dataset:**
```json
{
  "id": "2d5e78bd-e54d-487d-a99b-ea78e89ee2c8",
  "name": "loan_ds",
  "type": "single",
  "status": "ACTIVE",
  "file_name": "sample_data.csv",
  "file_size": 35687,
  "row_count": 1000,
  "column_count": 15,
  "columns": [
    {
      "name": "id",
      "data_type": "INTEGER",
      "is_primary_key": true,
      "unique_values": 1000,
      "missing_pct": 0.0
    },
    {
      "name": "age",
      "data_type": "INTEGER",
      "is_primary_key": false,
      "unique_values": 50,
      "missing_pct": 2.5
    }
    // ... more columns
  ]
}
```

**For Multi-Table Collection:**
```json
{
  "id": "coll-1",
  "name": "Home Credit Default Risk",
  "type": "multi-table",
  "description": "Comprehensive dataset for predicting loan default risk",
  "status": "ready",
  "primary_table": "application_train",
  "target_column": "TARGET",
  "tables": [
    {
      "id": "file-coll-1-primary",
      "name": "application_train",
      "filename": "application_train.csv",
      "is_primary": true,
      "row_count": 307511,
      "column_count": 122,
      "file_size": 45678912,
      "columns": [
        {
          "name": "SK_ID_CURR",
          "data_type": "INTEGER",
          "is_primary_key": true
        },
        {
          "name": "TARGET",
          "data_type": "INTEGER",
          "is_primary_key": false
        }
        // ... more columns
      ]
    },
    {
      "id": "file-coll-1-bureau",
      "name": "bureau",
      "filename": "bureau.csv",
      "is_primary": false,
      "row_count": 1716428,
      "column_count": 17,
      "file_size": 189234567,
      "columns": [
        {
          "name": "SK_ID_BUREAU",
          "data_type": "INTEGER",
          "is_primary_key": true
        },
        {
          "name": "SK_ID_CURR",
          "data_type": "INTEGER",
          "is_primary_key": false
        }
        // ... more columns
      ]
    }
    // ... more tables
  ],
  "relationships": [
    {
      "id": "rel-1",
      "source_table": "application_train",
      "target_table": "bureau",
      "source_column": "SK_ID_CURR",
      "target_column": "SK_ID_CURR",
      "join_type": "left"
    }
    // ... more relationships
  ],
  "aggregations": [
    {
      "id": "agg-1",
      "table_name": "bureau",
      "group_by_column": "SK_ID_CURR",
      "prefix": "BUREAU_",
      "features": [
        {
          "column": "AMT_CREDIT_SUM",
          "functions": ["mean", "sum", "max", "min"]
        }
      ]
    }
    // ... more aggregations
  ]
}
```

### 3. POST /api/datasets/multi-table
**Create a new multi-table collection**

**Request:**
```json
{
  "name": "Home Credit Default Risk",
  "description": "Loan default prediction dataset",
  "workspace_id": "400e5a41-e8cc-44d2-89c1-8fed044d6a20",
  "primary_table": "application_train",
  "target_column": "TARGET",
  "files": [
    // Files uploaded as multipart/form-data
  ],
  "relationships": [
    {
      "source_table": "application_train",
      "target_table": "bureau",
      "source_column": "SK_ID_CURR",
      "target_column": "SK_ID_CURR",
      "join_type": "left"
    }
  ],
  "aggregations": [
    {
      "table_name": "bureau",
      "group_by_column": "SK_ID_CURR",
      "prefix": "BUREAU_",
      "features": [
        {
          "column": "AMT_CREDIT_SUM",
          "functions": ["mean", "sum", "max", "min"]
        }
      ]
    }
  ]
}
```

## Migration Strategy

### Step 1: Create New Tables
Run the SQL schema above to create the new tables.

### Step 2: Migrate Existing Data
```sql
-- For each existing dataset in your current table:
-- 1. Create entry in new datasets table
INSERT INTO datasets (id, name, workspace_id, type, status, created_at, updated_at)
SELECT id, name, workspace_id, 'single', 'ACTIVE', created_at, created_at
FROM old_datasets_table;

-- 2. Create entry in dataset_files table
INSERT INTO dataset_files (id, dataset_id, name, original_filename, file_path, file_size, is_primary, uploaded_at)
SELECT 
    id || '-file',  -- Generate new file ID
    id,  -- dataset_id (same as dataset for single-table)
    name,  -- name
    original_filename,  -- original_filename
    file_path,  -- file_path
    file_size,  -- file_size
    TRUE,  -- is_primary
    created_at  -- uploaded_at
FROM old_datasets_table;
```

### Step 3: Update Backend Code
Update FastAPI endpoints to:
1. Query from new tables with proper JOINs
2. Return data in the format specified above
3. Handle both `type='single'` and `type='multi-table'`

## Frontend Integration

The frontend is already set up to handle both dataset types! It expects:

1. **datasets** array from `/api/datasets/` - will show under "Datasets (N)" section
2. **multiTableCollections** array - currently using mock data from `MOCK_MULTI_TABLE_COLLECTIONS`

Once you implement the API, you'll need to:

```typescript
// In DataManagement.tsx, replace mock data with API call:
useEffect(() => {
  const fetchMultiTableCollections = async () => {
    if (currentProject?.id) {
      try {
        // Fetch datasets and separate by type
        const allDatasets = await datasetService.getDatasets(currentProject.id);
        
        const singleDatasets = allDatasets.filter(d => d.type === 'single');
        const multiTableDatasets = allDatasets.filter(d => d.type === 'multi-table');
        
        setDatasets(singleDatasets);
        setMultiTableCollections(multiTableDatasets);
      } catch (error) {
        console.error('Failed to fetch datasets:', error);
      }
    }
  };
  
  fetchMultiTableCollections();
}, [currentProject?.id]);
```

## Summary

**What you need to do:**

1. ✅ **Create new database schema** (use the SQL above)
2. ✅ **Migrate existing data** from old schema to new
3. ✅ **Update FastAPI endpoints** to return data in the format specified
4. ✅ **Add new endpoint** `POST /api/datasets/multi-table` for creating multi-table collections
5. ✅ **Update frontend** to fetch multi-table collections from API instead of mock data

The frontend UI is already fully built and working with mock data - it just needs the backend API to return data in the correct format!
