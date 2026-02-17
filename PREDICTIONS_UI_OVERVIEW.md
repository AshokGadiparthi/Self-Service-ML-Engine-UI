# **Predictions Screen - UI Overview**

## **🎨 Current Status**
✅ **Full UI Implementation Complete** (Mockup Mode)  
✅ **4 Comprehensive Tabs** with Beautiful Design  
⏳ **Waiting for Backend APIs** (See `PREDICTIONS_API_SPEC.md`)

---

## **📋 Screen Structure**

### **Header Section**
- **Title**: "Predictions"
- **Model Selector**: Dropdown to select which deployed model to use
- **Model Info Card**: Shows selected model's name, algorithm, accuracy, and status

### **4 Main Tabs**

#### **Tab 1: Single Prediction** ⚡
**Purpose**: Make real-time predictions for individual records

**Left Panel - Input Form**:
- Dynamic form fields based on selected model's input features
- Numeric inputs (with min/max validation)
- Categorical dropdowns
- "Get Prediction" button
- Shows response time (~50ms)

**Right Panel - Prediction Result**:
- **Main Prediction Card**: Large display of prediction result with confidence score
- **Class Probabilities**: Visual bars showing probability for each class
- **Feature Contributions**: Bar chart showing which features contributed most to the prediction (SHAP-like)
- **Explanation Text**: Human-readable explanation of the prediction
- **Metadata**: Processing time, model version

**Example Flow**:
1. User enters: age=35, credit_score=720, income=75000
2. Clicks "Get Prediction"
3. Sees: "Approved" with 84.7% confidence
4. Sees: credit_score contributed +42%, income +28%, debt_to_income -15%

---

#### **Tab 2: Batch Prediction** 📤
**Purpose**: Upload CSV files for bulk predictions

**Left Panel - Upload Section**:
- Drag-and-drop file upload zone
- CSV format requirements and validation
- "Download CSV Template" button
- Shows required columns

**Right Panel - Job Status**:
- **Status Badge**: pending/processing/completed/failed
- **Progress Bar**: Real-time progress (0-100%)
- **Records Processed**: e.g., "850 / 1000 records processed"
- **Success/Failure Count**: Visual cards showing successful vs failed predictions
- **Prediction Summary** (when completed):
  - Distribution of predictions (e.g., "687 Approved, 311 Rejected")
  - Average confidence
  - High/low confidence counts
- **Download Results Button**: CSV file with predictions
- **Error List**: Shows errors with row numbers (e.g., "Row 245: Missing credit_score")

**Example Flow**:
1. User uploads `loan_applications.csv` (1000 rows)
2. Progress updates in real-time: 10% → 50% → 100%
3. Sees summary: "998 successful, 2 failed"
4. Downloads `predictions_batch-98765.csv` with results

---

#### **Tab 3: Prediction History** 📜
**Purpose**: View past single and batch predictions

**Features**:
- **Table Display**:
  - Columns: ID, Type (single/batch), Model, Timestamp, Result, Status, Actions
  - Each row shows prediction details
  - Badge indicators for type (⚡ Single, 📤 Batch)
  - Status badges (✅ Success, ❌ Failed)
  
- **Filters**:
  - Type filter (All / Single / Batch)
  - Date range picker
  - Model filter
  
- **Actions Menu** (per row):
  - View Details
  - Download Results (for batch)
  - Re-run Prediction

**Example Row**:
```
ID: pred-12345
Type: ⚡ Single
Model: Credit Risk Model v2.1
Timestamp: 2025-02-07 14:30:15
Result: Approved (84.7%)
Status: ✅ Success
[Actions ▼]
```

---

#### **Tab 4: Monitoring** 📊
**Purpose**: Real-time monitoring and analytics

**Stats Cards** (Top Row):
- **Total Predictions**: 15,847 (last 24 hours)
- **Avg Latency**: 48ms
- **Error Rate**: 0.2%
- **Throughput**: 660 predictions/hour

**Charts**:
1. **Prediction Distribution** (Pie Chart):
   - Shows breakdown by class (e.g., "Approved: 65%, Rejected: 35%")

2. **Confidence Distribution** (Bar Chart):
   - X-axis: Confidence ranges (0-0.2, 0.2-0.4, etc.)
   - Y-axis: Count of predictions

3. **Hourly Trend** (Line Chart):
   - X-axis: Hour of day (0-23)
   - Y-axis (left): Number of predictions
   - Y-axis (right): Average confidence
   - Two lines: Predictions volume + Avg confidence

**Alerts Section**:
- Warning/Error alerts displayed at bottom
- Example: "⚠️ Unusual spike in low-confidence predictions detected at 2:00 AM"

---

## **🎯 Key Features**

### **1. Model Selection**
- Dropdown at top of page to select deployed model
- Shows model info: name, version, accuracy, algorithm
- Dynamically updates form fields based on selected model

### **2. Real-time Updates**
- Single predictions: ~1.5s simulation (shows loading spinner)
- Batch progress: Updates every few seconds
- Monitoring stats: Real-time charts

### **3. Responsive Design**
- Grid layouts adapt to screen size (md:grid-cols-2, md:grid-cols-4)
- Mobile-friendly tables
- Collapsible sections

### **4. Visual Feedback**
- Loading spinners during prediction
- Success/error badges
- Progress bars with percentages
- Color-coded confidence levels (high=green, medium=yellow, low=red)

### **5. Data Export**
- Batch results download as CSV
- History export functionality
- Template download for batch upload

---

## **🔧 Technical Implementation**

### **Components**
```
/src/app/components/
├── PredictionsContainer.tsx    # Main container with mock data
└── PredictionsDashboard.tsx    # UI component with 4 tabs
```

### **Mock Data Locations**
All mock data is defined in `PredictionsContainer.tsx`:
- `MOCK_DEPLOYED_MODELS` - List of available models
- `MOCK_SINGLE_PREDICTION` - Example prediction result
- `MOCK_BATCH_JOB` - Example batch job status
- `MOCK_PREDICTION_HISTORY` - History records
- `MOCK_MONITORING_STATS` - Monitoring data

### **Integration Points**
Once APIs are ready, replace mock data with real API calls:

```typescript
// Replace this:
const models = MOCK_DEPLOYED_MODELS;

// With this:
const { data: models } = await fetch('/api/v1/predictions/deployed-models');
```

---

## **📸 Visual Highlights**

### **Color Scheme**
- **Primary**: Blue (#3b82f6) - Main actions, buttons
- **Success**: Green (#10b981) - Approved, successful predictions
- **Warning**: Amber (#f59e0b) - Medium confidence, warnings
- **Error**: Red (#ef4444) - Rejected, failed predictions
- **Info**: Purple (#8b5cf6) - Secondary information

### **Icons**
- ⚡ **Zap**: Single predictions
- 📤 **Upload**: Batch predictions
- 📜 **History**: Prediction history
- 📊 **Activity**: Monitoring
- 🎯 **Target**: Model selection
- ✨ **Sparkles**: Prediction button
- ✅ **CheckCircle**: Success status
- ⏱️ **Clock**: Processing time

---

## **🚀 Next Steps**

1. **Review the UI** - Navigate to "Predictions" in the app to see all 4 tabs
2. **Check API Spec** - Read `PREDICTIONS_API_SPEC.md` for endpoint details
3. **Implement Backend** - Build the 7 API endpoints
4. **Test with Postman** - Verify each endpoint works correctly
5. **Integrate Frontend** - Replace mock data with real API calls
6. **Test End-to-End** - Test complete flow from UI to backend

---

## **💡 Tips for Backend Implementation**

### **Priority Order**
1. **Start with Endpoint 1** (deployed-models) - Needed for model selector
2. **Then Endpoint 2** (single prediction) - Core functionality
3. **Then Endpoint 6** (history) - Shows prediction records
4. **Then Endpoints 3-5** (batch) - More complex, async processing
5. **Finally Endpoint 7** (monitoring) - Analytics and stats

### **Quick Wins**
- Return hardcoded model metadata for Endpoint 1 initially
- Use simple threshold-based predictions for Endpoint 2 at first
- Store predictions in database for history (Endpoint 6)
- Implement basic batch processing before adding progress tracking

### **Advanced Features** (Can implement later)
- Real SHAP values for feature explanations
- Async batch processing with Celery
- Real-time monitoring with WebSockets
- Prediction caching for performance

---

**The UI is ready! Build the APIs and let's connect them! 🎉**
