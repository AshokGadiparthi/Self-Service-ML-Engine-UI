# ML Flow API Specification

## Overview
This document specifies the exact API format expected by the ML Flow frontend for real-time progress tracking and results display.

---

## 1. Job Status Endpoint (Real-time Polling)

**Endpoint:** `GET /api/v1/jobs/{job_id}`

**Polling Frequency:** Every 2 seconds while job is running

**Purpose:** Provides real-time progress updates, current phase, algorithm being trained, and live backend logs

### Response Format

```typescript
{
  // Basic Info
  "id": "5499a004-4c3b-4309-8b88-d2566e42d3ea",
  "pipeline_name": "phase3_4",
  "status": "running",  // "pending" | "running" | "completed" | "failed" | "stopped"
  
  // Progress Tracking
  "progress": 45,  // Overall progress percentage (0-100)
  "current_phase": "model_training",  // Current pipeline phase
  "current_algorithm": "XGBoost",  // Algorithm currently being trained
  
  // Phase Details
  "phases": [
    {
      "name": "data_loading",
      "status": "completed",  // "pending" | "running" | "completed" | "failed"
      "progress": 100
    },
    {
      "name": "feature_engineering",
      "status": "completed",
      "progress": 100
    },
    {
      "name": "model_training",
      "status": "running",
      "progress": 60
    },
    {
      "name": "evaluation",
      "status": "pending",
      "progress": 0
    }
  ],
  
  // Algorithm Progress
  "algorithms_completed": 2,
  "algorithms_total": 5,
  
  // Current Best Model (during training)
  "current_best_score": 0.87,  // Best score so far (0-1 scale)
  "current_best_algorithm": "Random Forest",
  
  // Time Tracking
  "elapsed_time_seconds": 180,  // How long job has been running
  "estimated_remaining_seconds": 120,  // Estimated time remaining
  
  // Live Backend Logs (IMPORTANT!)
  "logs": [
    {
      "timestamp": "2026-02-06T10:30:15.123Z",
      "level": "INFO",  // "INFO" | "WARNING" | "ERROR"
      "message": "Loading dataset from data/01_raw/983ec0f8-e0fa-4d4d-9466-c404c1d5e9f9/sample_data.csv"
    },
    {
      "timestamp": "2026-02-06T10:30:16.456Z",
      "level": "INFO",
      "message": "Dataset loaded successfully. Shape: (5000, 15)"
    },
    {
      "timestamp": "2026-02-06T10:30:20.789Z",
      "level": "INFO",
      "message": "Starting feature engineering..."
    },
    {
      "timestamp": "2026-02-06T10:30:25.012Z",
      "level": "INFO",
      "message": "Applied Standard Scaler to numerical features"
    },
    {
      "timestamp": "2026-02-06T10:30:30.345Z",
      "level": "INFO",
      "message": "Training Logistic Regression..."
    },
    {
      "timestamp": "2026-02-06T10:30:45.678Z",
      "level": "INFO",
      "message": "Logistic Regression - Accuracy: 0.85"
    },
    {
      "timestamp": "2026-02-06T10:30:50.901Z",
      "level": "INFO",
      "message": "Training XGBoost..."
    }
  ],
  
  // Completion Info (when status = "completed")
  "completed_at": "2026-02-06T10:35:00.000Z",
  "execution_time": 300,  // Total execution time in seconds
  "best_algorithm": "XGBoost",
  "best_score": 0.92,
  
  // Error Info (when status = "failed")
  "error_message": "Error message if failed",
  
  // Additional metadata
  "message": "Pipeline execution in progress",
  "celery_task_id": "77403541-d39c-4cff-8a0e-bf687f15b391"
}
```

---

## 2. Job Results Endpoint (After Completion)

**Endpoint:** `GET /api/v1/jobs/{job_id}`

**When to call:** After job status becomes "completed"

**Purpose:** Provides comprehensive results including model leaderboard, feature importance, and dataset statistics

### Response Format

```typescript
{
  // Same fields as status endpoint above, PLUS:
  
  "results": {
    // Problem Info
    "problem_type": "classification",  // "classification" | "regression"
    "target_column": "loan_approved",
    
    // Dataset Information
    "dataset_info": {
      "total_rows": 5000,
      "train_size": 4000,
      "test_size": 1000,
      "total_features": 15
    },
    
    // Feature Engineering Details
    "feature_engineering": {
      "enabled": true,
      "scaling_method": "standard",  // "standard" | "minmax" | "robust" | "none"
      "original_features": 15,
      "engineered_features": 18,
      "features_used": [
        "age",
        "income",
        "credit_score",
        "age_squared",  // Polynomial features
        "income_credit_interaction"  // Interaction features
      ]
    },
    
    // Model Leaderboard (SORTED BY PERFORMANCE)
    "models_trained": [
      {
        "algorithm": "XGBoost",
        "rank": 1,
        
        // Classification Metrics
        "accuracy": 0.92,
        "precision": 0.90,
        "recall": 0.89,
        "f1_score": 0.895,
        "auc": 0.95,
        
        // Regression Metrics (if regression problem)
        "r2_score": 0.88,
        "rmse": 1250.5,
        "mae": 980.3,
        
        // Training Info
        "training_time": 45.5,  // seconds
        "cv_score": 0.91,  // Cross-validation score
        "cv_std": 0.02  // Standard deviation of CV scores
      },
      {
        "algorithm": "Random Forest",
        "rank": 2,
        "accuracy": 0.89,
        "precision": 0.87,
        "recall": 0.88,
        "f1_score": 0.875,
        "auc": 0.93,
        "training_time": 30.2,
        "cv_score": 0.88,
        "cv_std": 0.03
      },
      {
        "algorithm": "Logistic Regression",
        "rank": 3,
        "accuracy": 0.85,
        "precision": 0.83,
        "recall": 0.84,
        "f1_score": 0.835,
        "auc": 0.90,
        "training_time": 5.8,
        "cv_score": 0.84,
        "cv_std": 0.02
      }
    ],
    
    // Feature Importance (Top Features)
    "feature_importance": [
      {
        "feature": "credit_score",
        "importance": 0.35
      },
      {
        "feature": "income",
        "importance": 0.25
      },
      {
        "feature": "age",
        "importance": 0.15
      },
      {
        "feature": "debt_to_income",
        "importance": 0.12
      },
      {
        "feature": "employment_length",
        "importance": 0.08
      },
      {
        "feature": "loan_amount",
        "importance": 0.05
      }
    ],
    
    // Additional metadata
    "comparison_csv_path": "/path/to/model_comparison.csv",
    "best_model_path": "/path/to/models/best_model.pkl"
  }
}
```

---

## 3. Mock Data Example (For Testing)

If backend is not ready, you can use this mock data to test the UI:

### Mock Progress Response (While Running)

```json
{
  "id": "mock-job-123",
  "pipeline_name": "phase3_4",
  "status": "running",
  "progress": 65,
  "current_phase": "model_training",
  "current_algorithm": "XGBoost",
  "phases": [
    {"name": "data_loading", "status": "completed", "progress": 100},
    {"name": "feature_engineering", "status": "completed", "progress": 100},
    {"name": "model_training", "status": "running", "progress": 75},
    {"name": "evaluation", "status": "pending", "progress": 0}
  ],
  "algorithms_completed": 3,
  "algorithms_total": 4,
  "current_best_score": 0.89,
  "current_best_algorithm": "Random Forest",
  "elapsed_time_seconds": 120,
  "estimated_remaining_seconds": 60,
  "logs": [
    {"timestamp": "2026-02-06T10:30:15Z", "level": "INFO", "message": "Pipeline started"},
    {"timestamp": "2026-02-06T10:30:20Z", "level": "INFO", "message": "Loaded 5000 rows, 15 columns"},
    {"timestamp": "2026-02-06T10:30:35Z", "level": "INFO", "message": "Feature engineering complete - 18 features created"},
    {"timestamp": "2026-02-06T10:30:50Z", "level": "INFO", "message": "Training Logistic Regression... Accuracy: 0.85"},
    {"timestamp": "2026-02-06T10:31:20Z", "level": "INFO", "message": "Training Random Forest... Accuracy: 0.89"},
    {"timestamp": "2026-02-06T10:31:50Z", "level": "INFO", "message": "Training XGBoost..."}
  ]
}
```

### Mock Completed Response (With Results)

```json
{
  "id": "mock-job-123",
  "pipeline_name": "phase3_4",
  "status": "completed",
  "progress": 100,
  "completed_at": "2026-02-06T10:35:00Z",
  "execution_time": 300,
  "best_algorithm": "XGBoost",
  "best_score": 0.92,
  "results": {
    "problem_type": "classification",
    "target_column": "loan_approved",
    "dataset_info": {
      "total_rows": 5000,
      "train_size": 4000,
      "test_size": 1000
    },
    "feature_engineering": {
      "enabled": true,
      "scaling_method": "standard",
      "original_features": 15,
      "engineered_features": 18
    },
    "models_trained": [
      {
        "algorithm": "XGBoost",
        "accuracy": 0.92,
        "precision": 0.90,
        "recall": 0.89,
        "f1_score": 0.895,
        "training_time": 45.5,
        "cv_score": 0.91
      },
      {
        "algorithm": "Random Forest",
        "accuracy": 0.89,
        "precision": 0.87,
        "recall": 0.88,
        "f1_score": 0.875,
        "training_time": 30.2,
        "cv_score": 0.88
      }
    ],
    "feature_importance": [
      {"feature": "credit_score", "importance": 0.35},
      {"feature": "income", "importance": 0.25},
      {"feature": "age", "importance": 0.15}
    ]
  }
}
```

---

## 4. Key UI Features Enabled by This Data

### Progress Modal Shows:
✅ Overall progress bar (0-100%)
✅ Current phase with icon (Data Loading, Feature Engineering, Model Training, Evaluation)
✅ Current algorithm being trained ("Training XGBoost...")
✅ Algorithm counter ("2 of 5 algorithms completed")
✅ Current best model and score
✅ Elapsed time and estimated remaining time
✅ **Live backend logs** with color-coded log levels (INFO=green, WARNING=yellow, ERROR=red)
✅ Phase-by-phase status with checkmarks

### Results Modal Shows:
✅ Best model summary card with large metric display
✅ Dataset statistics (rows, train/test split, features)
✅ Model leaderboard table with medals (🥇🥈🥉)
✅ All metrics: Accuracy, Precision, Recall, F1, AUC (classification) or R², RMSE, MAE (regression)
✅ Feature importance bars with gradient visualization
✅ Feature engineering info card
✅ Training time for each model
✅ Deploy button for best model

---

## 5. Important Implementation Notes

1. **Logs are crucial** - The live logs at the bottom of the progress modal show users what the backend is doing in real-time. Include detailed messages!

2. **Status must be lowercase** - Use "pending", "running", "completed", "failed", "stopped" (not UPPERCASE)

3. **Progress percentage** - Should update gradually as pipeline progresses (0-100)

4. **Timestamp format** - Use ISO 8601 format: "2026-02-06T10:30:15.123Z"

5. **Metrics are 0-1 scale** - Frontend converts to percentage (0.92 → 92.0%)

6. **Models should be sorted** - Best model first (rank 1)

7. **Phases follow order** - data_loading → feature_engineering → model_training → evaluation

---

## 6. Testing Recommendations

To test the UI without backend:
1. Return mock data from the jobService.getJobStatus() function
2. Simulate progress by incrementing progress % every 2 seconds
3. Add new log entries every few seconds
4. Transition status from "running" → "completed" after 30 seconds

This will let you see the full UI experience including live logs scrolling and progress bars animating!
