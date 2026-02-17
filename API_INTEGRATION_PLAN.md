# Model Registry - API Integration Plan
**Complete Backend Requirements for Real Data Integration**

---

## ✅ Step 1: Redirect After ML Flow Completion
**Status:** ✅ DONE - Automatically navigates to Model Registry after closing results modal

---

## ✅ Step 2: Remove Mock Data
**Status:** ✅ DONE - Model Registry now shows empty state when no data available

---

## 📋 Step 3: API Integration Requirements

### 🔄 **Existing APIs That Can Be Leveraged**

#### 1. **Authentication & User APIs** ✅
- `POST /api/v1/auth/login` - Already integrated
- `POST /api/v1/auth/register` - Already integrated
- `GET /api/v1/auth/me` - Already integrated

#### 2. **Project APIs** ✅
- `GET /api/v1/projects` - Get all projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/{id}` - Get project details
- **Status:** Fully integrated

#### 3. **Dataset APIs** ✅
- `GET /api/v1/datasets` - List datasets (with project_id filter)
- `POST /api/v1/datasets/upload` - Upload dataset
- `GET /api/v1/datasets/{id}/columns` - Get dataset columns
- **Status:** Fully integrated

#### 4. **ML Flow / Pipeline APIs** ✅ (Partially)
- `POST /api/v1/ml-pipeline/run` - Run ML pipeline
- `GET /api/v1/ml-pipeline/status/{job_id}` - Get pipeline status
- `GET /api/v1/ml-pipeline/results/{job_id}` - Get pipeline results
- `GET /api/v1/ml-pipeline/logs/{job_id}` - Get pipeline logs
- **Status:** Used for training, but needs to save models to registry

---

### 🆕 **New APIs Required for Model Registry**

### **1. Model Registration APIs**

#### `POST /api/v1/models/registry`
**Purpose:** Register a trained model to the registry
**Request Body:**
```json
{
  "project_id": "proj_123",
  "name": "Loan Approval Classifier",
  "description": "Advanced classification model for loan approvals",
  "problem_type": "classification",
  "
_id": "bf5df478-6cf8-4dea-914a-3d110ba5ffb2",
  "algorithm": "AdaBoostClassifier",
  "version": "v1.0",
  "hyperparameters": {
    "n_estimators": 50,
    "learning_rate": 1.0,
    "algorithm": "SAMME.R"
  },
  "metrics": {
    "accuracy": 0.85,
    "precision": 0.83,
    "recall": 0.85,
    "f1_score": 0.84,
    "train_score": 0.8525,
    "test_score": 0.85,
    "roc_auc": 0.8365
  },
  "features": ["credit_score", "annual_income", "loan_amount"],
  "feature_importance": {
    "credit_score": 0.28,
    "annual_income": 0.22,
    "loan_amount": 0.14
  },
  "training_config": {
    "dataset_id": "dataset_123",
    "dataset_name": "Loan Applications Dataset",
    "target_column": "loan_approved",
    "train_test_split": 0.8,
    "cross_validation_folds": 5,
    "random_seed": 42
  },
  "artifacts": {
    "model_file": "/models/loan_approval_v1.0.pkl",
    "scaler_file": "/models/loan_approval_scaler_v1.0.pkl"
  },
  "tags": ["production", "finance"],
  "labels": {
    "department": "Risk Management",
    "priority": "high"
  }
}
```

**Response:**
```json
{
  "id": "model_001",
  "name": "Loan Approval Classifier",
  "current_version": "v1.0",
  "status": "draft",
  "created_at": "2026-02-06T10:00:00Z",
  "message": "Model registered successfully"
}
```

---

#### `GET /api/v1/models/registry`
**Purpose:** List all registered models for a project
**Query Parameters:**
- `project_id` (required): Filter by project
- `status`: Filter by status (production, staging, draft, archived)
- `search`: Search in name, description, algorithm
- `limit`: Pagination limit (default: 50)
- `offset`: Pagination offset (default: 0)

**Response:**
```json
{
  "models": [
    {
      "id": "model_001",
      "name": "Loan Approval Classifier",
      "description": "Advanced classification model",
      "problem_type": "classification",
      "current_version": "v1.0",
      "latest_version": "v1.2",
      "total_versions": 3,
      "status": "production",
      "best_accuracy": 0.85,
      "best_algorithm": "AdaBoostClassifier",
      "created_at": "2026-02-01T10:00:00Z",
      "updated_at": "2026-02-06T17:30:00Z",
      "created_by": "john.doe@company.com",
      "is_deployed": true,
      "deployment_url": "https://api.company.com/models/loan-approval/predict",
      "deployed_version": "v1.2",
      "deployed_at": "2026-02-06T17:35:00Z",
      "source_dataset_id": "dataset_123",
      "source_dataset_name": "Loan Applications Dataset",
      "training_job_id": "bf5df478-6cf8-4dea-914a-3d110ba5ffb2",
      "tags": ["production", "finance"],
      "versions": [
        {
          "version": "v1.2",
          "version_number": 3,
          "status": "production",
          "algorithm": "AdaBoostClassifier",
          "accuracy": 0.85,
          "created_at": "2026-02-06T17:30:00Z",
          "is_current": true
        }
      ]
    }
  ],
  "total": 1,
  "limit": 50,
  "offset": 0
}
```

---

#### `GET /api/v1/models/registry/{model_id}`
**Purpose:** Get full details of a specific model
**Response:** Complete `ModelDetails` object with all tabs data (overview, versions, features, artifacts, deployment, lineage)

---

#### `GET /api/v1/models/registry/{model_id}/versions`
**Purpose:** Get all versions of a model
**Response:**
```json
{
  "versions": [
    {
      "version": "v1.2",
      "version_number": 3,
      "status": "production",
      "algorithm": "AdaBoostClassifier",
      "accuracy": 0.85,
      "precision": 0.83,
      "recall": 0.85,
      "f1_score": 0.84,
      "created_at": "2026-02-06T17:30:00Z",
      "created_by": "john.doe@company.com",
      "job_id": "bf5df478-6cf8-4dea-914a-3d110ba5ffb2",
      "is_current": true,
      "tags": ["production"],
      "model_size_mb": 2.4,
      "training_time_seconds": 55.18
    }
  ]
}
```

---

### **2. Model Deployment APIs**

#### `POST /api/v1/models/registry/{model_id}/deploy`
**Purpose:** Deploy a specific model version
**Request Body:**
```json
{
  "version": "v1.2",
  "environment": "production",
  "notes": "Deploying improved version"
}
```

**Response:**
```json
{
  "deployment_id": "deploy_001",
  "model_id": "model_001",
  "version": "v1.2",
  "environment": "production",
  "deployment_url": "https://api.company.com/models/loan-approval/predict",
  "status": "deployed",
  "deployed_at": "2026-02-06T18:00:00Z"
}
```

---

#### `POST /api/v1/models/registry/{model_id}/rollback`
**Purpose:** Rollback to a previous version
**Request Body:**
```json
{
  "version": "v1.1",
  "reason": "Performance issues in v1.2"
}
```

---

#### `POST /api/v1/models/registry/{model_id}/promote`
**Purpose:** Promote a model from staging to production
**Request Body:**
```json
{
  "version": "v1.2",
  "environment": "production"
}
```

---

### **3. Model Management APIs**

#### `PATCH /api/v1/models/registry/{model_id}`
**Purpose:** Update model metadata
**Request Body:**
```json
{
  "name": "Updated Model Name",
  "description": "Updated description",
  "tags": ["production", "high-priority"],
  "labels": {
    "department": "Risk Management"
  }
}
```

---

#### `POST /api/v1/models/registry/{model_id}/archive`
**Purpose:** Archive a model

---

#### `DELETE /api/v1/models/registry/{model_id}`
**Purpose:** Delete a model and all its versions

---

### **4. Model Artifacts APIs**

#### `GET /api/v1/models/registry/{model_id}/artifacts`
**Purpose:** List all artifacts for a model

---

#### `GET /api/v1/models/registry/{model_id}/artifacts/{artifact_name}/download`
**Purpose:** Download a specific artifact (model file, scaler, plots, etc.)

---

### **5. Model Deployment History APIs**

#### `GET /api/v1/models/registry/{model_id}/deployment-history`
**Purpose:** Get complete deployment history
**Response:**
```json
{
  "history": [
    {
      "id": "hist_001",
      "version": "v1.2",
      "action": "deployed",
      "environment": "production",
      "timestamp": "2026-02-06T17:35:00Z",
      "deployed_by": "john.doe@company.com",
      "notes": "Deployed new version"
    }
  ]
}
```

---

## 🗄️ Database Schema Requirements

### **1. `models` Table**
```sql
CREATE TABLE models (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    problem_type VARCHAR(50), -- 'classification', 'regression', 'clustering'
    current_version VARCHAR(20),
    latest_version VARCHAR(20),
    total_versions INT DEFAULT 1,
    status VARCHAR(20), -- 'draft', 'staging', 'production', 'archived', 'deprecated'
    best_accuracy DECIMAL(5, 4),
    best_algorithm VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    is_deployed BOOLEAN DEFAULT FALSE,
    deployment_url VARCHAR(500),
    deployed_version VARCHAR(20),
    deployed_at TIMESTAMP,
    source_dataset_id VARCHAR(50),
    source_dataset_name VARCHAR(255),
    training_job_id VARCHAR(100),
    tags JSON, -- ["production", "finance"]
    labels JSON, -- {"department": "Risk", "priority": "high"}
    
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    INDEX idx_project (project_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);
```

---

### **2. `model_versions` Table**
```sql
CREATE TABLE model_versions (
    id VARCHAR(50) PRIMARY KEY,
    model_id VARCHAR(50) NOT NULL,
    version VARCHAR(20) NOT NULL,
    version_number INT NOT NULL,
    status VARCHAR(20), -- 'draft', 'staging', 'production', 'archived'
    algorithm VARCHAR(100),
    accuracy DECIMAL(5, 4),
    precision DECIMAL(5, 4),
    recall DECIMAL(5, 4),
    f1_score DECIMAL(5, 4),
    train_score DECIMAL(5, 4),
    test_score DECIMAL(5, 4),
    validation_score DECIMAL(5, 4),
    roc_auc DECIMAL(5, 4),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    job_id VARCHAR(100),
    is_current BOOLEAN DEFAULT FALSE,
    tags JSON,
    description TEXT,
    model_size_mb DECIMAL(10, 2),
    training_time_seconds DECIMAL(10, 2),
    hyperparameters JSON,
    
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE,
    UNIQUE KEY unique_version (model_id, version),
    INDEX idx_model (model_id),
    INDEX idx_current (is_current)
);
```

---

### **3. `model_features` Table**
```sql
CREATE TABLE model_features (
    id VARCHAR(50) PRIMARY KEY,
    model_version_id VARCHAR(50) NOT NULL,
    feature_name VARCHAR(255) NOT NULL,
    feature_importance DECIMAL(5, 4),
    feature_type VARCHAR(50), -- 'numeric', 'categorical', 'text'
    
    FOREIGN KEY (model_version_id) REFERENCES model_versions(id) ON DELETE CASCADE,
    INDEX idx_version (model_version_id)
);
```

---

### **4. `model_artifacts` Table**
```sql
CREATE TABLE model_artifacts (
    id VARCHAR(50) PRIMARY KEY,
    model_version_id VARCHAR(50) NOT NULL,
    artifact_name VARCHAR(255) NOT NULL,
    artifact_type VARCHAR(50), -- 'model', 'scaler', 'plot', 'report'
    file_path VARCHAR(500),
    file_size_bytes BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (model_version_id) REFERENCES model_versions(id) ON DELETE CASCADE,
    INDEX idx_version (model_version_id)
);
```

---

### **5. `model_deployment_history` Table**
```sql
CREATE TABLE model_deployment_history (
    id VARCHAR(50) PRIMARY KEY,
    model_id VARCHAR(50) NOT NULL,
    version VARCHAR(20) NOT NULL,
    action VARCHAR(50), -- 'deployed', 'rolled_back', 'promoted', 'archived'
    environment VARCHAR(50), -- 'production', 'staging', 'development'
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    deployed_by VARCHAR(100),
    notes TEXT,
    deployment_url VARCHAR(500),
    
    FOREIGN KEY (model_id) REFERENCES models(id) ON DELETE CASCADE,
    INDEX idx_model (model_id),
    INDEX idx_timestamp (timestamp)
);
```

---

### **6. `model_training_config` Table**
```sql
CREATE TABLE model_training_config (
    id VARCHAR(50) PRIMARY KEY,
    model_version_id VARCHAR(50) NOT NULL,
    dataset_id VARCHAR(50),
    dataset_name VARCHAR(255),
    target_column VARCHAR(255),
    train_test_split DECIMAL(3, 2),
    cross_validation_folds INT,
    random_seed INT,
    feature_count INT,
    sample_count INT,
    confusion_matrix JSON,
    config_json JSON, -- Additional config data
    
    FOREIGN KEY (model_version_id) REFERENCES model_versions(id) ON DELETE CASCADE,
    UNIQUE KEY unique_config (model_version_id)
);
```

---

## 🔄 Integration Flow

### **ML Flow → Model Registry Integration**

1. **When ML Flow completes training:**
   ```
   ML Pipeline Results → Automatically Register Model → Model Registry
   ```

2. **API Call Sequence:**
   ```
   1. ML Flow completes → GET /api/v1/ml-pipeline/results/{job_id}
   2. Extract model details (algorithm, metrics, features)
   3. POST /api/v1/models/registry (register model)
   4. Upload artifacts → POST /api/v1/models/registry/{model_id}/artifacts
   5. Frontend: Navigate to Model Registry
   ```

3. **Backend Modification Required:**
   - Modify ML Flow pipeline to automatically register models after training
   - OR add a "Register Model" button in results modal that calls registration API

---

## 📊 Data Flow Diagram

```
┌─────────────┐
│  ML Flow    │
│  Training   │
└──────┬──────┘
       │
       │ Training Complete
       ↓
┌────────────────┐
│ Auto-Register  │ POST /api/v1/models/registry
│ Model          │
└───────┬────────┘
        │
        ↓
┌──────────────────┐
│ Model Registry   │ GET /api/v1/models/registry
│ Database         │
└────────┬─────────┘
         │
         ↓
┌──────────────────┐
│ Model Registry   │ Display all models
│ UI               │
└──────────────────┘
```

---

## ✅ Implementation Checklist

### Backend Tasks:
- [ ] Create `models` table
- [ ] Create `model_versions` table
- [ ] Create `model_features` table
- [ ] Create `model_artifacts` table
- [ ] Create `model_deployment_history` table
- [ ] Create `model_training_config` table
- [ ] Implement `POST /api/v1/models/registry` (register model)
- [ ] Implement `GET /api/v1/models/registry` (list models)
- [ ] Implement `GET /api/v1/models/registry/{id}` (get model details)
- [ ] Implement `GET /api/v1/models/registry/{id}/versions` (get versions)
- [ ] Implement `POST /api/v1/models/registry/{id}/deploy` (deploy model)
- [ ] Implement `POST /api/v1/models/registry/{id}/rollback` (rollback)
- [ ] Implement `PATCH /api/v1/models/registry/{id}` (update metadata)
- [ ] Implement `POST /api/v1/models/registry/{id}/archive` (archive)
- [ ] Implement `DELETE /api/v1/models/registry/{id}` (delete)
- [ ] Implement `GET /api/v1/models/registry/{id}/deployment-history`
- [ ] Modify ML Flow pipeline to auto-register models after training
- [ ] Add model artifact file storage (S3 or local filesystem)

### Frontend Tasks:
- [x] Create Model Registry UI components
- [x] Create Model Card component
- [x] Create Model Details Modal with 6 tabs
- [x] Add redirect from ML Flow → Model Registry
- [x] Remove mock data
- [ ] Integrate real API calls in `modelRegistryService.ts`
- [ ] Add error handling and loading states
- [ ] Add pagination for model lists
- [ ] Add real-time updates for deployment status

---

## 🎯 Priority Order

**Phase 1 (Critical):**
1. Create database tables
2. Implement `POST /api/v1/models/registry` (register)
3. Implement `GET /api/v1/models/registry` (list)
4. Integrate ML Flow auto-registration
5. Connect frontend to APIs

**Phase 2 (Important):**
6. Implement model deployment APIs
7. Implement versioning APIs
8. Add artifact management

**Phase 3 (Enhancement):**
9. Add rollback functionality
10. Add deployment history tracking
11. Add advanced search/filtering

---

## 📝 Notes

- All APIs should include proper error handling with status codes
- Implement pagination for model lists (limit/offset)
- Add authentication/authorization checks (JWT tokens)
- Use project_id filtering to ensure users only see their project models
- Consider implementing model versioning automatically (v1.0, v1.1, v1.2, etc.)
- Store model artifacts in S3 or local filesystem with proper paths
- Add audit logging for model deployments and changes

---

**Ready for Backend Development!** 🚀
