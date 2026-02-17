# 🚀 Quick Start: Multi-Table API Integration

## Import the Service

```typescript
import { collectionService } from '@/services';
```

---

## Step-by-Step Integration

### STEP 1: Upload Files & Get Columns

```typescript
// In MultiTableWizardFullScreen.tsx handleNext() for Step 1

try {
  setLoading(true);

  // Create collection and upload files
  const result = await collectionService.create(
    collectionName,
    projectId,
    files,
    description
  );

  // Store collection ID
  setCollectionId(result.id);

  // Fetch real columns for each table
  const tablesWithColumns = await Promise.all(
    result.tables.map(async (table) => {
      const columnsData = await collectionService.getColumns(result.id, table.id);
      return {
        ...table,
        columns: columnsData.columns,
      };
    })
  );

  setTables(tablesWithColumns);
  toast.success('Files uploaded successfully!');
  setCurrentStep(2);
} catch (error: any) {
  toast.error(error.message || 'Failed to upload files');
} finally {
  setLoading(false);
}
```

---

### STEP 2: Set Primary Table

```typescript
// When user selects primary table and clicks Next

try {
  setLoading(true);

  const primaryTableObj = tables.find(t => t.name === primaryTable);
  if (!primaryTableObj) {
    throw new Error('Primary table not found');
  }

  const result = await collectionService.setPrimary(
    collectionId!,
    primaryTableObj.id,
    targetColumn || undefined
  );

  // Update local state
  setTables(result.tables);
  setPrimaryTable(result.primaryTableName);
  setTargetColumn(result.targetColumn);

  toast.success('Primary table set!');
  setCurrentStep(3);
} catch (error: any) {
  toast.error(error.message);
} finally {
  setLoading(false);
}
```

---

### STEP 3: Auto-Suggest Relationships

```typescript
// On entering Step 3

useEffect(() => {
  if (currentStep === 3 && collectionId) {
    loadSuggestions();
  }
}, [currentStep, collectionId]);

const loadSuggestions = async () => {
  try {
    const suggestions = await collectionService.suggestRelationships(collectionId!);
    setSuggestedRelationships(suggestions);
  } catch (error) {
    console.error('Failed to load suggestions:', error);
  }
};
```

---

### STEP 3: Create Relationship

```typescript
// When user creates a relationship from diagram

const handleCreateRelationship = async (rel: Partial<TableRelationship>) => {
  try {
    setLoading(true);

    const created = await collectionService.createRelationship(
      collectionId!,
      rel,
      tables
    );

    setRelationships([...relationships, created]);

    // Show validation info
    if (created._validation) {
      toast.success(
        `Relationship created! ${created._validation.match_percentage.toFixed(1)}% match`
      );
    }
  } catch (error: any) {
    toast.error(error.message);
  } finally {
    setLoading(false);
  }
};
```

---

### STEP 3: Delete Relationship

```typescript
const handleDeleteRelationship = async (relId: string) => {
  try {
    await collectionService.deleteRelationship(collectionId!, relId);
    setRelationships(relationships.filter(r => r.id !== relId));
    toast.success('Relationship deleted');
  } catch (error: any) {
    toast.error(error.message);
  }
};
```

---

### STEP 4: Create Aggregation

```typescript
// When user saves an aggregation

const handleSaveAggregation = async (agg: AggregationConfig) => {
  try {
    setLoading(true);

    const created = await collectionService.createAggregation(
      collectionId!,
      agg,
      tables
    );

    setAggregations([...aggregations, created]);

    // Show created columns
    if (created._createdColumns) {
      toast.success(
        `Aggregation created! ${created._outputColumnCount} new columns`
      );
    }
  } catch (error: any) {
    toast.error(error.message);
  } finally {
    setLoading(false);
  }
};
```

---

### STEP 5: Get Review Summary

```typescript
// On entering Step 5

useEffect(() => {
  if (currentStep === 5 && collectionId) {
    loadReview();
  }
}, [currentStep, collectionId]);

const loadReview = async () => {
  try {
    setLoadingReview(true);
    const review = await collectionService.getReview(collectionId!);
    
    setReviewData(review);
    
    // Show warnings if any
    if (review.warnings.length > 0) {
      review.warnings.forEach(warning => {
        toast.warning(warning);
      });
    }
  } catch (error) {
    console.error('Failed to load review:', error);
  } finally {
    setLoadingReview(false);
  }
};
```

---

### STEP 5: Process Collection

```typescript
// When user clicks "Create & Process"

const handleProcess = async () => {
  try {
    setProcessing(true);

    const result = await collectionService.process(collectionId!, {
      output_name: `${collectionName.toLowerCase().replace(/\s+/g, '_')}_merged`,
      drop_duplicates: false,
      handle_missing: 'keep',
    });

    toast.success(
      `Collection processed! ${result.rowsAfter.toLocaleString()} rows, ${result.columnsAfter} columns`
    );

    // Close wizard and refresh
    onComplete({
      ...collection,
      status: 'ready',
      mergedDataset: {
        rowCount: result.rowsAfter,
        columnCount: result.columnsAfter,
        fileSize: 0,
        datasetId: result.mergedDatasetId,
      },
    });
  } catch (error: any) {
    toast.error(error.message);
  } finally {
    setProcessing(false);
  }
};
```

---

## Load Collections in DataManagement

```typescript
// In DataManagement.tsx

const [collections, setCollections] = useState<DatasetCollection[]>([]);

const refetchCollections = async () => {
  if (currentProject?.id) {
    try {
      const list = await collectionService.list(currentProject.id);
      
      // If list endpoint returns lightweight data, transform
      setCollections(list);
    } catch (error: any) {
      console.error('Failed to fetch collections:', error);
      toast.error(error.message || 'Failed to fetch collections');
    }
  }
};

useEffect(() => {
  refetchCollections();
}, [currentProject?.id]);
```

---

## Get Collection Details

```typescript
// In DatasetTreeView or MultiTableDetailsModal

const [collection, setCollection] = useState<DatasetCollection | null>(null);
const [loading, setLoading] = useState(false);

const loadCollection = async (collectionId: string) => {
  try {
    setLoading(true);
    const detail = await collectionService.getDetail(collectionId);
    setCollection(detail);
  } catch (error: any) {
    toast.error(error.message);
  } finally {
    setLoading(false);
  }
};
```

---

## Get Preview Data

```typescript
// In MultiTableDetailsModal

const [previewData, setPreviewData] = useState<any[]>([]);
const [previewColumns, setPreviewColumns] = useState<any[]>([]);

useEffect(() => {
  if (collection?.id && collection.status === 'ready') {
    loadPreview();
  }
}, [collection]);

const loadPreview = async () => {
  try {
    const preview = await collectionService.getPreview(collection!.id, 20);
    setPreviewData(preview.rows);
    setPreviewColumns(preview.columns);
  } catch (error) {
    console.error('Failed to load preview:', error);
  }
};
```

---

## Common Patterns

### Handle Loading States

```typescript
const [loading, setLoading] = useState(false);

// Show spinner
{loading && <Loader2 className="h-4 w-4 animate-spin" />}

// Disable buttons
<Button disabled={loading}>
  {loading ? 'Processing...' : 'Create'}
</Button>
```

---

### Handle Errors

```typescript
try {
  await collectionService.someMethod();
} catch (error: any) {
  // Error message automatically extracted from API response
  toast.error(error.message || 'Operation failed');
}
```

---

### Look Up Table IDs

```typescript
// Frontend uses table NAMES, API uses table IDS
// Service layer handles this automatically:

const leftTableId = tables.find(t => t.name === leftTableName)?.id;

// Or use the transformer (done automatically in service layer):
const apiData = relationshipToApi(relationship, tables);
```

---

## Quick Reference: Service Methods

```typescript
// STEP 1
collectionService.create(name, projectId, files, description)
collectionService.addFiles(collectionId, files)
collectionService.getColumns(collectionId, tableId)

// STEP 2
collectionService.setPrimary(collectionId, tableId, targetColumn)

// STEP 3
collectionService.suggestRelationships(collectionId)
collectionService.createRelationship(collectionId, rel, tables)
collectionService.updateRelationship(collectionId, relId, updates, tables)
collectionService.deleteRelationship(collectionId, relId)

// STEP 4
collectionService.createAggregation(collectionId, agg, tables)
collectionService.updateAggregation(collectionId, aggId, agg, tables)
collectionService.deleteAggregation(collectionId, aggId)

// STEP 5
collectionService.getReview(collectionId)
collectionService.process(collectionId, options)
collectionService.getPreview(collectionId, rows)

// GENERAL
collectionService.list(projectId)
collectionService.getDetail(collectionId)
collectionService.delete(collectionId)
```

---

## Important Notes

### ⚠️ Table Names vs IDs

**Frontend uses table NAMES:**
```typescript
relationship.leftTable = "application_train"  // ← STRING name
```

**API uses table IDS:**
```typescript
{
  left_table_id: "tbl-001-uuid"  // ← UUID
}
```

**Solution:** Transformers automatically look up IDs:
```typescript
relationshipToApi(rel, tables)  // ← Pass tables array
// Looks up: tables.find(t => t.name === rel.leftTable)?.id
```

---

### ⚠️ Status Mapping

Backend returns `"processed"`, frontend shows `"ready"`:
```typescript
// Transformer handles this:
STATUS_MAP = {
  processed: 'ready',  // ← Auto-mapped
}
```

---

### ⚠️ Column Format

Columns can be strings OR objects:
```typescript
// Use helper:
const getColumnName = (col: any): string => {
  return typeof col === 'string' ? col : col.name;
};

// Example:
groupByColumn: getColumnName(table.columns?.[0])
```

---

## Testing Your Integration

### 1. Console Logs
```typescript
console.log('Collection created:', result);
console.log('Tables with columns:', tablesWithColumns);
console.log('Suggestions:', suggestions);
```

### 2. Network Tab
- Check requests: `POST /api/v1/collections/`
- Verify multipart/form-data upload
- Check response structure

### 3. Toast Notifications
```typescript
toast.success('Collection created!');
toast.error('Failed to upload');
toast.warning('No relationships configured');
```

### 4. React DevTools
- Check state updates
- Verify `collectionId` is set
- Verify `tables` have `columns` populated

---

## Troubleshooting

### Error: "table_id not found"
- **Cause:** Using table name instead of ID
- **Fix:** Use `tables.find(t => t.name === tableName)?.id`

### Error: "leftColumn is undefined"
- **Cause:** Using wrong field name
- **Fix:** Use `leftKey` and `rightKey` (not leftColumn/rightColumn)

### Columns show [object Object]
- **Cause:** Using column object as string
- **Fix:** Use `getColumnName(column)` helper

### Preview not loading
- **Cause:** Collection not yet processed
- **Fix:** Check `collection.status === 'ready'` before calling

---

**You're all set! Start with Step 1 and work through each step. Good luck! 🚀**
