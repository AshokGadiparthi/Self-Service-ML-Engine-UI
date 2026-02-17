# Multi-Table Dataset Collections - Database Design & API Specification

## Overview

This document provides the complete database schema and API design for storing and managing multi-table dataset collections (like Home Credit Default Risk with 6+ related CSV files).

---

## Database Schema Design

### 1. Main Tables

#### `dataset_collections` (Multi-Table Collections)
Stores metadata about multi-table dataset collections.

```sql
CREATE TABLE dataset_collections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    
    -- Metadata
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- Status tracking
    status VARCHAR(50) DEFAULT 'draft',  -- draft, configured, ready, processing, error
    
    -- Configuration
    primary_table_id UUID,  -- Which table is the main one
    total_tables INT DEFAULT 0,
    total_relationships INT DEFAULT 0,
    
    -- Optional: Store wizard configuration
    config JSON,  -- Stores entire multi-table config for reproducibility
    
    UNIQUE(project_id, name)
);

CREATE INDEX idx_collections_project ON dataset_collections(project_id);
CREATE INDEX idx_collections_status ON dataset_collections(status);
```

---

#### `collection_tables` (Tables within a Collection)
Links individual datasets to a multi-table collection.

```sql
CREATE TABLE collection_tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES dataset_collections(id) ON DELETE CASCADE,
    dataset_id UUID NOT NULL REFERENCES datasets(id) ON DELETE CASCADE,
    
    -- Table metadata within collection
    table_name VARCHAR(255) NOT NULL,  -- Friendly name (e.g., "application_train")
    display_name VARCHAR(255),  -- Display name in UI
    role VARCHAR(50) DEFAULT 'related',  -- primary, related, lookup, bridge
    table_order INT DEFAULT 0,  -- Display order
    
    -- Row info (cached from dataset)
    row_count BIGINT,
    column_count INT,
    
    created_at TIMESTAMP DEFAULT NOW(),
    
    UNIQUE(collection_id, dataset_id),
    UNIQUE(collection_id, table_name)
);

CREATE INDEX idx_collection_tables_collection ON collection_tables(collection_id);
CREATE INDEX idx_collection_tables_dataset ON collection_tables(dataset_id);
```

---

#### `table_relationships` (Joins between Tables)
Stores relationship definitions for joining tables.

```sql
CREATE TABLE table_relationships (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES dataset_collections(id) ON DELETE CASCADE,
    
    -- Source and target tables
    left_table_id UUID NOT NULL REFERENCES collection_tables(id) ON DELETE CASCADE,
    right_table_id UUID NOT NULL REFERENCES collection_tables(id) ON DELETE CASCADE,
    
    -- Join columns
    left_column VARCHAR(255) NOT NULL,
    right_column VARCHAR(255) NOT NULL,
    
    -- Join configuration
    join_type VARCHAR(20) DEFAULT 'left',  -- inner, left, right, full, cross
    relationship_type VARCHAR(50),  -- one_to_one, one_to_many, many_to_one, many_to_many
    
    -- Display configuration
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    
    created_at TIMESTAMP DEFAULT NOW(),
    
    CONSTRAINT chk_different_tables CHECK (left_table_id != right_table_id)
);

CREATE INDEX idx_relationships_collection ON table_relationships(collection_id);
CREATE INDEX idx_relationships_left_table ON table_relationships(left_table_id);
CREATE INDEX idx_relationships_right_table ON table_relationships(right_table_id);
```

---

#### `collection_aggregations` (Optional: Aggregation Rules)
Stores pre-configured aggregations for related tables.

```sql
CREATE TABLE collection_aggregations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collection_id UUID NOT NULL REFERENCES dataset_collections(id) ON DELETE CASCADE,
    
    -- Source table (the one being aggregated)
    source_table_id UUID NOT NULL REFERENCES collection_tables(id) ON DELETE CASCADE,
    
    -- Target table (the one receiving aggregated columns)
    target_table_id UUID REFERENCES collection_tables(id) ON DELETE CASCADE,
    
    -- Aggregation configuration
    aggregation_name VARCHAR(255),  -- User-friendly name
    group_by_columns TEXT[],  -- Array of columns to group by
    
    -- Aggregation rules (JSON array)
    aggregation_rules JSON NOT NULL,
    /* Example:
    [
      { "source_column": "amount", "function": "sum", "output_name": "total_amount" },
      { "source_column": "payment_id", "function": "count", "output_name": "num_payments" },
      { "source_column": "amount", "function": "avg", "output_name": "avg_payment" }
    ]
    */
    
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_aggregations_collection ON collection_aggregations(collection_id);
CREATE INDEX idx_aggregations_source ON collection_aggregations(source_table_id);
```

---

### 2. Existing Tables (Reuse)

#### `datasets` (Individual CSV Files)
**No changes needed!** Reuse existing table structure.

```sql
-- Already exists
datasets:
  - id (UUID)
  - name (VARCHAR)
  - file_name (VARCHAR)
  - file_path (VARCHAR)
  - file_size_bytes (BIGINT)
  - project_id (UUID)
  - row_count (BIGINT)
  - column_count (INT)
  - status (VARCHAR)
  - created_at (TIMESTAMP)
  - updated_at (TIMESTAMP)
```

**Key Point:** Individual files uploaded as part of a multi-table collection still use the same `datasets` table. The `collection_tables` table creates the association.

---

## API Endpoints Specification

### Base URL
```
/api/dataset-collections/
```

---

### 1. Collection Management

#### **Create Multi-Table Collection**
```http
POST /api/dataset-collections/

Request Body:
{
  "name": "Home Credit Default Risk",
  "description": "Multi-table credit default prediction dataset",
  "project_id": "uuid-here"
}

Response: 201 Created
{
  "id": "collection-uuid",
  "name": "Home Credit Default Risk",
  "description": "...",
  "project_id": "uuid-here",
  "status": "draft",
  "total_tables": 0,
  "total_relationships": 0,
  "created_at": "2024-02-08T10:00:00Z"
}
```

---

#### **List All Collections**
```http
GET /api/dataset-collections/
Query Params: ?project_id=uuid (optional, backend filters by auth)

Response: 200 OK
{
  "collections": [
    {
      "id": "uuid",
      "name": "Home Credit Default Risk",
      "status": "ready",
      "total_tables": 7,
      "total_relationships": 6,
      "created_at": "2024-02-08T10:00:00Z"
    }
  ]
}
```

---

#### **Get Collection Details**
```http
GET /api/dataset-collections/{collection_id}

Response: 200 OK
{
  "id": "uuid",
  "name": "Home Credit Default Risk",
  "description": "...",
  "status": "ready",
  "total_tables": 7,
  "total_relationships": 6,
  "tables": [
    {
      "id": "table-uuid",
      "table_name": "application_train",
      "display_name": "Application Train",
      "role": "primary",
      "dataset_id": "dataset-uuid",
      "row_count": 307511,
      "column_count": 122
    },
    ...
  ],
  "relationships": [
    {
      "id": "rel-uuid",
      "left_table": "application_train",
      "right_table": "bureau",
      "left_column": "SK_ID_CURR",
      "right_column": "SK_ID_CURR",
      "join_type": "left",
      "relationship_type": "one_to_many"
    },
    ...
  ],
  "aggregations": [...],
  "created_at": "2024-02-08T10:00:00Z"
}
```

---

#### **Update Collection Metadata**
```http
PUT /api/dataset-collections/{collection_id}

Request Body:
{
  "name": "Updated Name",
  "description": "Updated description",
  "status": "ready"
}

Response: 200 OK
{
  "id": "uuid",
  "name": "Updated Name",
  ...
}
```

---

#### **Delete Collection**
```http
DELETE /api/dataset-collections/{collection_id}

Response: 204 No Content

Note: Should cascade delete collection_tables, relationships, aggregations
But keep individual datasets (since they might be used elsewhere)
```

---

### 2. Tables in Collection

#### **Add Table to Collection**
```http
POST /api/dataset-collections/{collection_id}/tables

Request Body:
{
  "dataset_id": "uuid-of-uploaded-file",
  "table_name": "application_train",
  "display_name": "Application Train",
  "role": "primary"
}

Response: 201 Created
{
  "id": "table-uuid",
  "collection_id": "uuid",
  "dataset_id": "uuid",
  "table_name": "application_train",
  "role": "primary",
  "row_count": 307511,
  "column_count": 122
}
```

---

#### **List Tables in Collection**
```http
GET /api/dataset-collections/{collection_id}/tables

Response: 200 OK
{
  "collection_id": "uuid",
  "tables": [
    {
      "id": "uuid",
      "table_name": "application_train",
      "dataset_id": "uuid",
      "row_count": 307511,
      "column_count": 122,
      "role": "primary"
    },
    ...
  ]
}
```

---

#### **Remove Table from Collection**
```http
DELETE /api/dataset-collections/{collection_id}/tables/{table_id}

Response: 204 No Content

Note: Deletes collection_tables record but keeps the dataset
```

---

### 3. Relationships

#### **Add Relationship**
```http
POST /api/dataset-collections/{collection_id}/relationships

Request Body:
{
  "left_table_id": "uuid",
  "right_table_id": "uuid",
  "left_column": "SK_ID_CURR",
  "right_column": "SK_ID_CURR",
  "join_type": "left",
  "relationship_type": "one_to_many"
}

Response: 201 Created
{
  "id": "rel-uuid",
  "left_table_id": "uuid",
  "right_table_id": "uuid",
  "left_column": "SK_ID_CURR",
  "right_column": "SK_ID_CURR",
  "join_type": "left"
}
```

---

#### **Update Relationship**
```http
PUT /api/dataset-collections/{collection_id}/relationships/{rel_id}

Request Body:
{
  "join_type": "inner",
  "relationship_type": "one_to_one"
}

Response: 200 OK
```

---

#### **Delete Relationship**
```http
DELETE /api/dataset-collections/{collection_id}/relationships/{rel_id}

Response: 204 No Content
```

---

#### **List Relationships**
```http
GET /api/dataset-collections/{collection_id}/relationships

Response: 200 OK
{
  "relationships": [...]
}
```

---

### 4. Aggregations (Optional)

#### **Add Aggregation Rule**
```http
POST /api/dataset-collections/{collection_id}/aggregations

Request Body:
{
  "source_table_id": "uuid",
  "target_table_id": "uuid",
  "aggregation_name": "Payment Statistics",
  "group_by_columns": ["SK_ID_CURR"],
  "aggregation_rules": [
    {
      "source_column": "AMT_PAYMENT",
      "function": "sum",
      "output_name": "total_payments"
    },
    {
      "source_column": "AMT_PAYMENT",
      "function": "count",
      "output_name": "num_payments"
    }
  ]
}

Response: 201 Created
```

---

#### **List Aggregations**
```http
GET /api/dataset-collections/{collection_id}/aggregations

Response: 200 OK
{
  "aggregations": [...]
}
```

---

### 5. Get Collection Columns (for ML Model)

When ready to train a model, get all columns from all related tables:

```http
GET /api/dataset-collections/{collection_id}/columns

Response: 200 OK
{
  "collection_id": "uuid",
  "total_columns": 450,
  "tables": [
    {
      "table_name": "application_train",
      "columns": [
        { "name": "SK_ID_CURR", "type": "int64", "source": "primary" },
        { "name": "TARGET", "type": "int64", "source": "primary" },
        ...
      ]
    },
    {
      "table_name": "bureau",
      "columns": [
        { "name": "SK_ID_BUREAU", "type": "int64", "source": "related" },
        { "name": "SK_ID_CURR", "type": "int64", "source": "related" },
        ...
      ]
    }
  ]
}
```

---

## Workflow: How Individual Files Fit In

### Scenario: User uploads 7 CSV files for Home Credit

**Step 1: User clicks "Multi-Table Wizard"**

**Step 2: Upload individual files (one by one or bulk)**
```http
POST /api/datasets/
Body: FormData with file

This uses EXISTING dataset upload API!
Each file becomes a record in the `datasets` table.
```

**Step 3: Create collection**
```http
POST /api/dataset-collections/
Body: { name: "Home Credit", project_id: "uuid" }

Returns collection_id
```

**Step 4: Link files to collection**
```http
POST /api/dataset-collections/{collection_id}/tables
Body: { dataset_id: "file1-uuid", table_name: "application_train", role: "primary" }

POST /api/dataset-collections/{collection_id}/tables
Body: { dataset_id: "file2-uuid", table_name: "bureau" }

... repeat for all 7 files
```

**Step 5: Define relationships**
```http
POST /api/dataset-collections/{collection_id}/relationships
Body: {
  left_table_id: "application_train-uuid",
  right_table_id: "bureau-uuid",
  left_column: "SK_ID_CURR",
  right_column: "SK_ID_CURR",
  join_type: "left"
}

... repeat for all relationships
```

**Step 6: (Optional) Configure aggregations**
```http
POST /api/dataset-collections/{collection_id}/aggregations
Body: { ... aggregation rules ... }
```

**Step 7: Mark collection as ready**
```http
PUT /api/dataset-collections/{collection_id}
Body: { status: "ready" }
```

---

## Metadata Handling Strategy

### Individual Files (datasets table)
- **Keep existing fields:** file_name, file_path, file_size_bytes, row_count, column_count
- **No changes needed!**
- These files can exist independently OR as part of a collection

### Collection Metadata (dataset_collections table)
- **name:** Collection name (e.g., "Home Credit Default Risk")
- **description:** What the collection is for
- **status:** draft → configured → ready
- **total_tables:** Count of tables (cached for performance)
- **total_relationships:** Count of relationships
- **config:** JSON blob storing entire wizard configuration for reproducibility

### Bridge Table (collection_tables)
- **Links:** dataset_id → collection_id
- **Adds:** table_name, role, display_order
- **Caches:** row_count, column_count (from dataset for quick access)

### Relationships (table_relationships)
- **Defines:** How tables join together
- **Stores:** column names, join types, relationship cardinality

---

## Example JSON: Complete Collection

```json
{
  "id": "coll-uuid",
  "name": "Home Credit Default Risk",
  "status": "ready",
  "total_tables": 7,
  "total_relationships": 6,
  "tables": [
    {
      "id": "table1-uuid",
      "table_name": "application_train",
      "dataset_id": "ds1-uuid",
      "role": "primary",
      "row_count": 307511,
      "column_count": 122,
      "file_name": "application_train.csv"
    },
    {
      "id": "table2-uuid",
      "table_name": "bureau",
      "dataset_id": "ds2-uuid",
      "role": "related",
      "row_count": 1716428,
      "column_count": 17,
      "file_name": "bureau.csv"
    }
  ],
  "relationships": [
    {
      "id": "rel1-uuid",
      "left_table": "application_train",
      "left_table_id": "table1-uuid",
      "right_table": "bureau",
      "right_table_id": "table2-uuid",
      "left_column": "SK_ID_CURR",
      "right_column": "SK_ID_CURR",
      "join_type": "left",
      "relationship_type": "one_to_many"
    }
  ]
}
```

---

## Frontend Type Definitions

```typescript
// Multi-table collection
export interface DatasetCollection {
  id: string;
  name: string;
  description?: string;
  projectId: string;
  status: 'draft' | 'configured' | 'ready' | 'processing' | 'error';
  totalTables: number;
  totalRelationships: number;
  primaryTableId?: string;
  createdAt: string;
  updatedAt: string;
  
  // Expanded details (when fetching single collection)
  tables?: CollectionTable[];
  relationships?: TableRelationship[];
  aggregations?: Aggregation[];
}

// Table within a collection
export interface CollectionTable {
  id: string;
  collectionId: string;
  datasetId: string;  // References existing dataset
  tableName: string;
  displayName?: string;
  role: 'primary' | 'related' | 'lookup' | 'bridge';
  tableOrder: number;
  rowCount?: number;
  columnCount?: number;
  
  // Expanded dataset info (when fetching details)
  dataset?: Dataset;  // Full dataset object
}

// Relationship between tables
export interface TableRelationship {
  id: string;
  collectionId: string;
  leftTableId: string;
  rightTableId: string;
  leftTable?: string;  // Table name for display
  rightTable?: string;
  leftColumn: string;
  rightColumn: string;
  joinType: 'inner' | 'left' | 'right' | 'full' | 'cross';
  relationshipType?: 'one_to_one' | 'one_to_many' | 'many_to_one' | 'many_to_many';
}

// Aggregation rule
export interface Aggregation {
  id: string;
  collectionId: string;
  sourceTableId: string;
  targetTableId?: string;
  aggregationName: string;
  groupByColumns: string[];
  aggregationRules: AggregationRule[];
}

export interface AggregationRule {
  sourceColumn: string;
  function: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'std' | 'median';
  outputName: string;
}
```

---

## Implementation Checklist

### Backend (FastAPI)

- [ ] Create database tables (migrations)
- [ ] Create Pydantic models for request/response
- [ ] Implement collection CRUD endpoints
- [ ] Implement collection_tables endpoints
- [ ] Implement relationships endpoints
- [ ] Implement aggregations endpoints (optional)
- [ ] Add cascading deletes
- [ ] Add authorization checks (user can only access their collections)

### Frontend (React)

- [ ] Create TypeScript types
- [ ] Create service layer (`datasetCollectionService.ts`)
- [ ] Create transformers (`datasetCollectionTransformers.ts`)
- [ ] Update multi-table wizard to save to backend
- [ ] Update DatasetTreeView to load collections from API
- [ ] Add collection detail view
- [ ] Add relationship diagram visualization

---

## Benefits of This Design

### 1. **Flexibility**
- Individual files can exist independently
- Same file can be used in multiple collections
- Collections can be modified without affecting source files

### 2. **Reusability**
- All existing `/api/datasets/` APIs work as-is
- Preview, schema, quality tabs work for individual files
- No code duplication

### 3. **Scalability**
- Normalized database structure
- Efficient queries with proper indexes
- Can handle hundreds of tables and relationships

### 4. **Traceability**
- Full audit trail (created_at, updated_at)
- Status tracking (draft → ready)
- Reproducibility (config JSON)

---

## Next Steps

1. **Implement backend tables** (PostgreSQL migrations)
2. **Create FastAPI endpoints** (start with collections CRUD)
3. **Build frontend service layer**
4. **Wire up multi-table wizard** to save configurations
5. **Test with Home Credit dataset**

---

## Questions?

- Should aggregations be computed on-the-fly or pre-computed?
- Do you want to support SQL-like views (materialized views)?
- Should we version collections (v1, v2, v3)?
- Do you need export functionality (export entire collection as single file)?
