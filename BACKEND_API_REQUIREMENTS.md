# 📋 Backend API Requirements - Model Registry

This document specifies the additional API endpoints needed to fully populate all tabs in the Model Details Modal.

---

## ✅ Already Integrated (Working)

These APIs are already implemented and working:

| **Endpoint** | **Method** | **Description** | **Status** |
|-------------|-----------|----------------|-----------|
| `/api/v1/models/registry/stats` | GET | Get registry statistics | ✅ Working |
| `/api/v1/models/registry` | GET | List all models | ✅ Working |
| `/api/v1/models/registry/{modelId}` | GET | Get model details | ✅ Working |
| `/api/v1/models/registry/{modelId}/versions` | GET | Get model versions | ✅ Working |
| `/api/v1/models/registry/{modelId}/artifacts` | GET | Get model artifacts | ✅ Working |
| `/api/v1/models/registry/{modelId}/deploy` | POST | Deploy model | ✅ Working |
| `/api/v1/models/registry/{modelId}/archive` | POST | Archive model | ✅ Working |
| `/api/v1/models/registry/{modelId}` | DELETE | Delete model | ✅ Working |
| `/api/v1/models/registry/auto-detect` | GET | Auto-detect training results | ✅ Working |
| `/api/v1/models/registry` | POST | Register new model | ✅ Working |

---

## 🔨 Needed for Full Functionality

These 3 additional endpoints are needed to populate the remaining tabs:

---

### 1️⃣ **Features API** - For "Features" Tab

Shows feature importance, statistics, and input schema.

#### **Endpoint:**
```
GET /api/v1/models/registry/{modelId}/features
```

#### **Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `version` | string | No | Specific version (defaults to current) |
| `project_id` | string | Yes | Project ID |

#### **Response Schema:**
```json
{
  "model_id": "model-123",
  "version": "v1.2.0",
  "features": [
    {
      "name": "age",
      "type": "numeric",
      "importance": 0.234,
      "mean": 35.5,
      "std": 12.3,
      "min": 18,
      "max": 90,
      "null_count": 0,
      "null_percentage": 0.0
    },
    {
      "name": "income",
      "type": "numeric",
      "importance": 0.456,
      "mean": 50000,
      "std": 15000,
      "min": 20000,
      "max": 150000,
      "null_count": 5,
      "null_percentage": 0.001
    },
    {
      "name": "category",
      "type": "categorical",
      "importance": 0.123,
      "unique_values": 5,
      "top_value": "A",
      "top_value_percentage": 0.45,
      "null_count": 0,
      "null_percentage": 0.0
    },
    {
      "name": "is_premium",
      "type": "boolean",
      "importance": 0.089,
      "true_count": 1500,
      "false_count": 3500,
      "null_count": 0,
      "null_percentage": 0.0
    }
  ],
  "total_features": 4,
  "feature_engineering": {
    "scaling_method": "StandardScaler",
    "encoding_method": "OneHotEncoder",
    "missing_value_strategy": "mean_imputation"
  },
  "input_schema": {
    "required_fields": ["age", "income", "category"],
    "optional_fields": ["is_premium"],
    "data_types": {
      "age": "int",
      "income": "float",
      "category": "string",
      "is_premium": "bool"
    }
  }
}
```

#### **What We'll Display:**
- Feature name, type, and importance (sorted by importance)
- Statistics for numeric features (mean, std, min, max)
- Statistics for categorical features (unique values, top value)
- Feature engineering methods used
- Input schema requirements
- Visual importance chart

---

### 2️⃣ **Deployments API** - For "Deployment" Tab

Shows deployment history, endpoints, and monitoring metrics.

#### **Endpoint:**
```
GET /api/v1/models/registry/{modelId}/deployments
```

#### **Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `environment` | string | No | Filter by environment (production/staging/dev) |
| `status` | string | No | Filter by status (active/inactive) |
| `project_id` | string | Yes | Project ID |

#### **Response Schema:**
```json
{
  "model_id": "model-123",
  "deployments": [
    {
      "id": "deploy-456",
      "environment": "production",
      "endpoint": "https://api.example.com/predict",
      "version": "v1.2.0",
      "status": "active",
      "deployed_at": "2024-02-01T10:30:00Z",
      "deployed_by": "john.doe@company.com",
      "health_status": "healthy",
      "deployment_type": "rest_api",
      "container_id": "container-789",
      "replicas": 3,
      "resources": {
        "cpu_limit": "2 cores",
        "memory_limit": "4 GB",
        "gpu_enabled": false
      },
      "metrics": {
        "requests_per_minute": 125,
        "avg_latency_ms": 45,
        "p95_latency_ms": 89,
        "p99_latency_ms": 152,
        "error_rate": 0.002,
        "success_rate": 0.998,
        "total_requests_24h": 180000,
        "uptime_percentage": 99.98
      },
      "last_health_check": "2024-02-07T15:45:00Z"
    },
    {
      "id": "deploy-789",
      "environment": "staging",
      "endpoint": "https://staging-api.example.com/predict",
      "version": "v1.2.1",
      "status": "active",
      "deployed_at": "2024-02-05T14:20:00Z",
      "deployed_by": "jane.smith@company.com",
      "health_status": "healthy",
      "deployment_type": "rest_api",
      "container_id": "container-012",
      "replicas": 1,
      "resources": {
        "cpu_limit": "1 core",
        "memory_limit": "2 GB",
        "gpu_enabled": false
      },
      "metrics": {
        "requests_per_minute": 15,
        "avg_latency_ms": 42,
        "p95_latency_ms": 78,
        "p99_latency_ms": 125,
        "error_rate": 0.001,
        "success_rate": 0.999,
        "total_requests_24h": 21600,
        "uptime_percentage": 100.0
      },
      "last_health_check": "2024-02-07T15:45:00Z"
    }
  ],
  "total_deployments": 2,
  "active_deployments": 2,
  "inactive_deployments": 0
}
```

#### **What We'll Display:**
- Deployment cards for each environment (Production, Staging, Dev)
- Endpoint URLs with copy-to-clipboard
- Health status indicators (healthy/degraded/unhealthy)
- Real-time performance metrics (requests/min, latency, error rate)
- Resource allocation (CPU, memory, replicas)
- Deployment timeline/history
- Quick actions (redeploy, rollback, scale)

---

### 3️⃣ **Lineage API** - For "Lineage" Tab

Shows data lineage, parent datasets, training pipeline, and dependencies.

#### **Endpoint:**
```
GET /api/v1/models/registry/{modelId}/lineage
```

#### **Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `depth` | int | No | How many levels deep to traverse (default: 3) |
| `project_id` | string | Yes | Project ID |

#### **Response Schema:**
```json
{
  "model_id": "model-123",
  "model_name": "Customer Churn Predictor",
  "lineage": {
    "datasets": [
      {
        "id": "dataset-001",
        "name": "customer_data_v2.csv",
        "type": "source",
        "path": "/data/raw/customer_data_v2.csv",
        "rows": 50000,
        "columns": 25,
        "size_mb": 12.5,
        "created_at": "2024-01-15T08:00:00Z",
        "created_by": "john.doe@company.com",
        "hash": "abc123def456"
      },
      {
        "id": "dataset-002",
        "name": "customer_data_cleaned.csv",
        "type": "intermediate",
        "path": "/data/processed/customer_data_cleaned.csv",
        "rows": 49500,
        "columns": 23,
        "size_mb": 11.8,
        "created_at": "2024-01-20T09:30:00Z",
        "created_by": "pipeline",
        "hash": "def456ghi789"
      }
    ],
    "transformations": [
      {
        "id": "transform-001",
        "name": "data_preprocessing",
        "type": "pipeline",
        "operations": [
          "remove_duplicates",
          "handle_missing_values",
          "normalize_numeric_features",
          "encode_categorical_features"
        ],
        "executed_at": "2024-01-20T10:00:00Z",
        "duration_seconds": 45,
        "input_dataset": "dataset-001",
        "output_dataset": "dataset-002"
      },
      {
        "id": "transform-002",
        "name": "feature_engineering",
        "type": "custom",
        "operations": [
          "create_age_bins",
          "calculate_recency_score",
          "aggregate_purchase_history"
        ],
        "executed_at": "2024-01-20T10:05:00Z",
        "duration_seconds": 120,
        "input_dataset": "dataset-002",
        "output_dataset": "dataset-003"
      }
    ],
    "parent_models": [],
    "child_models": [
      {
        "id": "model-456",
        "name": "Customer Churn Predictor V2",
        "type": "ensemble",
        "created_at": "2024-02-01T14:00:00Z",
        "relationship": "ensemble_member"
      }
    ],
    "training_pipeline": {
      "id": "pipeline-456",
      "name": "AutoML Training Pipeline",
      "type": "kedro",
      "executed_at": "2024-01-25T14:30:00Z",
      "duration_seconds": 3600,
      "status": "completed",
      "nodes_executed": 15,
      "parameters": {
        "test_size": 0.2,
        "random_state": 42,
        "cv_folds": 5,
        "scoring_metric": "accuracy"
      }
    },
    "dependencies": [
      {
        "name": "scikit-learn",
        "version": "1.3.0",
        "type": "library"
      },
      {
        "name": "pandas",
        "version": "2.0.0",
        "type": "library"
      },
      {
        "name": "numpy",
        "version": "1.24.0",
        "type": "library"
      },
      {
        "name": "kedro",
        "version": "0.18.0",
        "type": "framework"
      }
    ],
    "experiments": [
      {
        "id": "exp-123",
        "name": "Initial Training Run",
        "run_id": "run-789",
        "executed_at": "2024-01-25T14:30:00Z",
        "metrics": {
          "accuracy": 0.8765,
          "precision": 0.8543,
          "recall": 0.8912
        }
      }
    ]
  }
}
```

#### **What We'll Display:**
- **Visual lineage graph** (dataset → transformations → model → deployments)
- **Source datasets** with metadata (rows, columns, size, hash)
- **Transformation pipeline** with step-by-step operations
- **Training pipeline** details (Kedro nodes, duration, parameters)
- **Parent/child models** (for model versioning and ensembles)
- **Library dependencies** (scikit-learn, pandas, etc.)
- **Experiment tracking** (MLflow runs, metrics)
- Timeline view of the entire lineage

---

## 📊 Summary

| **Tab** | **API Endpoint** | **Status** | **Priority** |
|---------|-----------------|-----------|------------|
| Overview | `/api/v1/models/registry/{modelId}` | ✅ Working | - |
| Versions | `/api/v1/models/registry/{modelId}/versions` | ✅ Working | - |
| Artifacts | `/api/v1/models/registry/{modelId}/artifacts` | ✅ Working | - |
| **Features** | `/api/v1/models/registry/{modelId}/features` | 🔨 **NEEDED** | Medium |
| **Deployment** | `/api/v1/models/registry/{modelId}/deployments` | 🔨 **NEEDED** | High |
| **Lineage** | `/api/v1/models/registry/{modelId}/lineage` | 🔨 **NEEDED** | Medium |

---

## 🎨 UI Behavior Until APIs Are Ready

**Current Implementation:**
- All 6 tabs are visible in the UI
- Working tabs (Overview, Versions, Artifacts) show real data
- Placeholder tabs (Features, Deployment, Lineage) show:
  - Empty state with descriptive icon
  - Explanation of what will be shown
  - **Complete API documentation** (endpoint + expected response)
  - User-friendly message that API is not ready yet

**Benefits:**
- ✅ Users can see what features are coming
- ✅ Backend team has complete API specs embedded in the UI
- ✅ No broken experience - clear expectations
- ✅ Easy to swap placeholder for real implementation later

---

## 🚀 Implementation Priority

**Recommended Order:**

1. **High Priority**: Deployments API
   - Critical for production use
   - Users need to monitor deployed models
   - Health metrics are essential

2. **Medium Priority**: Features API
   - Important for model understanding
   - Feature importance is a common ask
   - Not blocking for basic functionality

3. **Medium Priority**: Lineage API
   - Advanced feature
   - Nice-to-have for compliance/governance
   - Can be implemented last

---

## 💡 Frontend Integration Notes

Once you implement any of these APIs:

1. **Create TypeScript types** in `/src/services/registry/modelRegistryService.ts`:
   ```typescript
   export interface ModelFeature {
     name: string;
     type: 'numeric' | 'categorical' | 'boolean';
     importance: number;
     // ... other fields
   }
   
   export interface ModelDeployment {
     id: string;
     environment: string;
     endpoint: string;
     // ... other fields
   }
   
   export interface ModelLineage {
     model_id: string;
     lineage: {
       datasets: Dataset[];
       transformations: Transformation[];
       // ... other fields
     };
   }
   ```

2. **Add service functions**:
   ```typescript
   export async function getModelFeatures(modelId: string): Promise<ModelFeature[]> {
     const response = await apiClient.get(`${BASE_PATH}/${modelId}/features`);
     return response.data.features;
   }
   ```

3. **Update the modal** in `/src/app/components/registry/ModelDetailsModalSimple.tsx`:
   - Remove the placeholder
   - Add lazy loading like Versions/Artifacts tabs
   - Render the real data with proper UI components

---

## 📞 Contact

If you have questions about the expected data format or need any clarifications, please reach out!

The frontend is **100% ready** to consume these APIs as soon as they're available. Just let me know and I'll integrate them immediately! 🎉
