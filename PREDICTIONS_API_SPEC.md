# **Predictions API Specification**

This document defines the API endpoints required for the Predictions screen.

## **Base URL**
```
http://192.168.1.147:8000/api/v1/predictions
```

---

## **1. Get Deployed Models**

### **Endpoint**
```http
GET /api/v1/predictions/deployed-models
```

### **Description**
Returns a list of all models that are deployed and available for making predictions.

### **Response Schema**
```json
{
  "models": [
    {
      "id": "string",                    // Unique model ID
      "name": "string",                  // Model display name
      "algorithm": "string",             // Algorithm name (e.g., "AdaBoostClassifier")
      "version": "string",               // Model version (e.g., "v2.1")
      "deployedAt": "string (ISO 8601)", // Deployment timestamp
      "accuracy": "number",              // Model accuracy (0-1)
      "status": "string",                // "active" | "inactive" | "error"
      "endpoint": "string",              // Prediction endpoint path
      "inputFeatures": [
        {
          "name": "string",              // Feature name
          "type": "string",              // "numeric" | "categorical"
          "min": "number (optional)",    // Min value for numeric features
          "max": "number (optional)",    // Max value for numeric features
          "options": ["string (optional)"], // Valid options for categorical
          "description": "string (optional)" // Feature description
        }
      ],
      "outputSchema": {
        "prediction": "string",          // "binary" | "multiclass" | "regression"
        "classes": ["string"],           // List of class labels
        "includesProbability": "boolean",
        "includesExplanation": "boolean (optional)"
      }
    }
  ]
}
```

### **Example Response**
```json
{
  "models": [
    {
      "id": "model-001",
      "name": "Credit Risk Model v2.1",
      "algorithm": "AdaBoostClassifier",
      "version": "v2.1",
      "deployedAt": "2025-02-01T10:30:00Z",
      "accuracy": 0.85,
      "status": "active",
      "endpoint": "/api/v1/predictions/predict",
      "inputFeatures": [
        {
          "name": "age",
          "type": "numeric",
          "min": 18,
          "max": 100,
          "description": "Customer age in years"
        },
        {
          "name": "credit_score",
          "type": "numeric",
          "min": 300,
          "max": 850,
          "description": "FICO credit score"
        },
        {
          "name": "employment_type",
          "type": "categorical",
          "options": ["Full-Time", "Part-Time", "Self-Employed", "Unemployed"],
          "description": "Employment status"
        }
      ],
      "outputSchema": {
        "prediction": "binary",
        "classes": ["Rejected", "Approved"],
        "includesProbability": true,
        "includesExplanation": true
      }
    }
  ]
}
```

---

## **2. Make Single Prediction**

### **Endpoint**
```http
POST /api/v1/predictions/predict
```

### **Description**
Makes a single prediction using the specified model.

### **Request Body**
```json
{
  "modelId": "string",           // Model ID to use for prediction
  "features": {
    "feature_name_1": "value",   // Feature values as key-value pairs
    "feature_name_2": "value"
  }
}
```

### **Example Request**
```json
{
  "modelId": "model-001",
  "features": {
    "age": 35,
    "credit_score": 720,
    "income": 75000,
    "employment_type": "Full-Time",
    "education": "Bachelor",
    "loan_amount": 25000,
    "debt_to_income": 0.35
  }
}
```

### **Response Schema**
```json
{
  "predictionId": "string",        // Unique prediction ID
  "modelId": "string",
  "modelName": "string",
  "timestamp": "string (ISO 8601)",
  "input": {
    // Echo back the input features
  },
  "output": {
    "prediction": "string",        // Predicted class/value
    "predictionLabel": "string",   // Human-readable label
    "predictionValue": "number",   // Numeric prediction (1/0 for binary)
    "probability": "number",       // Probability of predicted class (0-1)
    "probabilities": {             // All class probabilities
      "class1": "number",
      "class2": "number"
    },
    "confidence": "string",        // "high" | "medium" | "low"
    "threshold": "number"          // Classification threshold used
  },
  "explanation": {
    "topFeatures": [
      {
        "feature": "string",       // Feature name
        "contribution": "number",  // Contribution to prediction (-1 to 1)
        "direction": "string",     // "positive" | "negative"
        "value": "any"             // Actual feature value
      }
    ],
    "baselineScore": "number",     // Baseline prediction score
    "explanation": "string"        // Human-readable explanation
  },
  "metadata": {
    "processingTimeMs": "number",  // Prediction latency in milliseconds
    "modelVersion": "string"
  }
}
```

### **Example Response**
```json
{
  "predictionId": "pred-12345",
  "modelId": "model-001",
  "modelName": "Credit Risk Model v2.1",
  "timestamp": "2025-02-07T14:30:15Z",
  "input": {
    "age": 35,
    "credit_score": 720,
    "income": 75000,
    "employment_type": "Full-Time",
    "education": "Bachelor",
    "loan_amount": 25000,
    "debt_to_income": 0.35
  },
  "output": {
    "prediction": "Approved",
    "predictionLabel": "Approved",
    "predictionValue": 1,
    "probability": 0.847,
    "probabilities": {
      "Rejected": 0.153,
      "Approved": 0.847
    },
    "confidence": "high",
    "threshold": 0.5
  },
  "explanation": {
    "topFeatures": [
      {
        "feature": "credit_score",
        "contribution": 0.42,
        "direction": "positive",
        "value": 720
      },
      {
        "feature": "income",
        "contribution": 0.28,
        "direction": "positive",
        "value": 75000
      },
      {
        "feature": "debt_to_income",
        "contribution": -0.15,
        "direction": "negative",
        "value": 0.35
      }
    ],
    "baselineScore": 0.295,
    "explanation": "High credit score (720) and stable income ($75,000) are the primary drivers for approval."
  },
  "metadata": {
    "processingTimeMs": 45,
    "modelVersion": "v2.1"
  }
}
```

---

## **3. Start Batch Prediction Job**

### **Endpoint**
```http
POST /api/v1/predictions/batch
```

### **Description**
Starts a batch prediction job by uploading a CSV file.

### **Request**
- **Content-Type**: `multipart/form-data`
- **Form Fields**:
  - `modelId` (string): Model ID to use
  - `file` (file): CSV file with input data

### **Example Request (cURL)**
```bash
curl -X POST \
  http://192.168.1.147:8000/api/v1/predictions/batch \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "modelId=model-001" \
  -F "file=@loan_applications.csv"
```

### **Response Schema**
```json
{
  "jobId": "string",               // Unique batch job ID
  "modelId": "string",
  "modelName": "string",
  "status": "string",              // "pending" | "processing" | "completed" | "failed"
  "progress": "number",            // 0-100
  "totalRecords": "number",
  "processedRecords": "number",
  "successfulRecords": "number",
  "failedRecords": "number",
  "startedAt": "string (ISO 8601)",
  "estimatedCompletionAt": "string (ISO 8601, optional)",
  "inputFile": {
    "name": "string",
    "size": "number",              // File size in bytes
    "records": "number"
  }
}
```

### **Example Response**
```json
{
  "jobId": "batch-98765",
  "modelId": "model-001",
  "modelName": "Credit Risk Model v2.1",
  "status": "processing",
  "progress": 15,
  "totalRecords": 1000,
  "processedRecords": 150,
  "successfulRecords": 148,
  "failedRecords": 2,
  "startedAt": "2025-02-07T08:00:00Z",
  "estimatedCompletionAt": "2025-02-07T08:06:00Z",
  "inputFile": {
    "name": "loan_applications_feb_2025.csv",
    "size": 245000,
    "records": 1000
  }
}
```

---

## **4. Get Batch Job Status**

### **Endpoint**
```http
GET /api/v1/predictions/batch/{jobId}
```

### **Description**
Retrieves the status and results of a batch prediction job.

### **Path Parameters**
- `jobId` (string): Batch job ID

### **Response Schema**
```json
{
  "jobId": "string",
  "modelId": "string",
  "modelName": "string",
  "status": "string",              // "pending" | "processing" | "completed" | "failed"
  "progress": "number",            // 0-100
  "totalRecords": "number",
  "processedRecords": "number",
  "successfulRecords": "number",
  "failedRecords": "number",
  "startedAt": "string (ISO 8601)",
  "completedAt": "string (ISO 8601, optional)",
  "durationSeconds": "number (optional)",
  "inputFile": {
    "name": "string",
    "size": "number",
    "records": "number"
  },
  "outputFile": {                  // Only present when status is "completed"
    "url": "string",               // Download URL
    "name": "string",
    "size": "number"
  },
  "summary": {                     // Only present when status is "completed"
    "predictions": {
      "class1": "number",          // Count of predictions per class
      "class2": "number"
    },
    "averageConfidence": "number", // Average prediction confidence
    "highConfidencePredictions": "number",
    "lowConfidencePredictions": "number"
  },
  "errors": [                      // List of errors encountered
    {
      "row": "number",
      "error": "string"
    }
  ]
}
```

### **Example Response**
```json
{
  "jobId": "batch-98765",
  "modelId": "model-001",
  "modelName": "Credit Risk Model v2.1",
  "status": "completed",
  "progress": 100,
  "totalRecords": 1000,
  "processedRecords": 1000,
  "successfulRecords": 998,
  "failedRecords": 2,
  "startedAt": "2025-02-07T08:00:00Z",
  "completedAt": "2025-02-07T08:05:23Z",
  "durationSeconds": 323,
  "inputFile": {
    "name": "loan_applications_feb_2025.csv",
    "size": 245000,
    "records": 1000
  },
  "outputFile": {
    "url": "/api/v1/predictions/batch/batch-98765/download",
    "name": "predictions_batch-98765.csv",
    "size": 312000
  },
  "summary": {
    "predictions": {
      "Approved": 687,
      "Rejected": 311
    },
    "averageConfidence": 0.823,
    "highConfidencePredictions": 856,
    "lowConfidencePredictions": 142
  },
  "errors": [
    {
      "row": 245,
      "error": "Missing required field: credit_score"
    },
    {
      "row": 678,
      "error": "Invalid value for age: -5"
    }
  ]
}
```

---

## **5. Download Batch Results**

### **Endpoint**
```http
GET /api/v1/predictions/batch/{jobId}/download
```

### **Description**
Downloads the batch prediction results as a CSV file.

### **Path Parameters**
- `jobId` (string): Batch job ID

### **Response**
- **Content-Type**: `text/csv`
- **Content-Disposition**: `attachment; filename="predictions_batch-{jobId}.csv"`

### **CSV Format**
The output CSV should include all input columns plus prediction columns:
```csv
age,credit_score,income,employment_type,prediction,probability,confidence
35,720,75000,Full-Time,Approved,0.847,high
42,650,62000,Self-Employed,Rejected,0.682,medium
...
```

---

## **6. Get Prediction History**

### **Endpoint**
```http
GET /api/v1/predictions/history
```

### **Description**
Retrieves paginated prediction history (both single and batch predictions).

### **Query Parameters**
- `page` (number, optional): Page number (default: 1)
- `limit` (number, optional): Items per page (default: 20, max: 100)
- `type` (string, optional): Filter by type ("single" | "batch")
- `modelId` (string, optional): Filter by model ID
- `startDate` (string, optional): Filter by start date (ISO 8601)
- `endDate` (string, optional): Filter by end date (ISO 8601)

### **Response Schema**
```json
{
  "predictions": [
    {
      "id": "string",              // Prediction or batch job ID
      "type": "string",            // "single" | "batch"
      "modelId": "string",
      "modelName": "string",
      "timestamp": "string (ISO 8601)",
      
      // For single predictions:
      "prediction": "string (optional)",
      "confidence": "number (optional)",
      
      // For batch predictions:
      "recordsProcessed": "number (optional)",
      
      "status": "string"           // "success" | "failed" | "pending"
    }
  ],
  "pagination": {
    "currentPage": "number",
    "totalPages": "number",
    "totalItems": "number",
    "itemsPerPage": "number"
  }
}
```

### **Example Response**
```json
{
  "predictions": [
    {
      "id": "pred-12345",
      "type": "single",
      "modelId": "model-001",
      "modelName": "Credit Risk Model v2.1",
      "timestamp": "2025-02-07T14:30:15Z",
      "prediction": "Approved",
      "confidence": 0.847,
      "status": "success"
    },
    {
      "id": "batch-98765",
      "type": "batch",
      "modelId": "model-001",
      "modelName": "Credit Risk Model v2.1",
      "timestamp": "2025-02-07T08:00:00Z",
      "recordsProcessed": 1000,
      "status": "completed"
    }
  ],
  "pagination": {
    "currentPage": 1,
    "totalPages": 5,
    "totalItems": 97,
    "itemsPerPage": 20
  }
}
```

---

## **7. Get Monitoring Statistics**

### **Endpoint**
```http
GET /api/v1/predictions/monitoring/stats
```

### **Description**
Retrieves real-time monitoring statistics for predictions.

### **Query Parameters**
- `modelId` (string, optional): Filter by specific model
- `timeRange` (string, optional): Time range ("last_hour" | "last_24_hours" | "last_7_days", default: "last_24_hours")

### **Response Schema**
```json
{
  "modelId": "string (optional)",
  "modelName": "string (optional)",
  "timeRange": "string",
  "stats": {
    "totalPredictions": "number",
    "averageLatencyMs": "number",
    "errorRate": "number",         // 0-1
    "throughput": "number"         // Predictions per hour
  },
  "predictionDistribution": {
    "class1": "number",
    "class2": "number"
  },
  "confidenceDistribution": [
    {
      "range": "string",           // e.g., "0.8-1.0"
      "count": "number"
    }
  ],
  "hourlyTrend": [
    {
      "hour": "number",            // 0-23
      "predictions": "number",
      "avgConfidence": "number"
    }
  ],
  "alerts": [
    {
      "id": "string",
      "severity": "string",        // "info" | "warning" | "critical"
      "message": "string",
      "timestamp": "string (ISO 8601)"
    }
  ]
}
```

### **Example Response**
```json
{
  "modelId": "model-001",
  "modelName": "Credit Risk Model v2.1",
  "timeRange": "last_24_hours",
  "stats": {
    "totalPredictions": 15847,
    "averageLatencyMs": 48,
    "errorRate": 0.002,
    "throughput": 660
  },
  "predictionDistribution": {
    "Approved": 10234,
    "Rejected": 5613
  },
  "confidenceDistribution": [
    { "range": "0.0-0.2", "count": 234 },
    { "range": "0.2-0.4", "count": 892 },
    { "range": "0.4-0.6", "count": 2341 },
    { "range": "0.6-0.8", "count": 5678 },
    { "range": "0.8-1.0", "count": 6702 }
  ],
  "hourlyTrend": [
    { "hour": 0, "predictions": 523, "avgConfidence": 0.82 },
    { "hour": 1, "predictions": 412, "avgConfidence": 0.79 },
    ...
  ],
  "alerts": [
    {
      "id": "alert-1",
      "severity": "warning",
      "message": "Unusual spike in low-confidence predictions detected at 2:00 AM",
      "timestamp": "2025-02-07T02:15:00Z"
    }
  ]
}
```

---

## **Error Responses**

All endpoints return standard error responses:

### **400 Bad Request**
```json
{
  "error": "Bad Request",
  "message": "Missing required field: modelId",
  "statusCode": 400
}
```

### **404 Not Found**
```json
{
  "error": "Not Found",
  "message": "Model with ID 'model-999' not found",
  "statusCode": 404
}
```

### **500 Internal Server Error**
```json
{
  "error": "Internal Server Error",
  "message": "Failed to process prediction",
  "statusCode": 500
}
```

---

## **Implementation Checklist**

- [ ] **Endpoint 1**: GET `/api/v1/predictions/deployed-models`
- [ ] **Endpoint 2**: POST `/api/v1/predictions/predict`
- [ ] **Endpoint 3**: POST `/api/v1/predictions/batch`
- [ ] **Endpoint 4**: GET `/api/v1/predictions/batch/{jobId}`
- [ ] **Endpoint 5**: GET `/api/v1/predictions/batch/{jobId}/download`
- [ ] **Endpoint 6**: GET `/api/v1/predictions/history`
- [ ] **Endpoint 7**: GET `/api/v1/predictions/monitoring/stats`

---

## **Notes**

1. **Feature Explanations**: Use SHAP values or similar techniques to compute feature contributions
2. **Batch Processing**: Implement async processing for batch jobs (use Celery, background tasks, etc.)
3. **File Storage**: Store uploaded CSV files and results in a temporary or persistent storage
4. **Monitoring**: Track prediction latency, errors, and distribution in real-time
5. **Authentication**: All endpoints should require authentication (Bearer token)

---

**Ready to implement! Once your APIs are ready, we'll integrate them with the frontend. 🚀**
