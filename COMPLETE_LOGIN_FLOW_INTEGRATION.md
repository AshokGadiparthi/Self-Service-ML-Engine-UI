# Complete Login Flow Integration - FastAPI Backend

## 🚀 Overview

This document shows the **complete end-to-end flow** from user registration to dataset creation, matching your FastAPI backend exactly.

## 📋 Backend API Endpoints (from OpenAPI Schema)

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login and get JWT token  
- `GET /auth/me` - Get current user info

### Workspaces
- `GET /api/workspaces` - List user's workspaces
- `POST /api/workspaces` - Create new workspace
- `GET /api/workspaces/{workspace_id}` - Get workspace details
- `PUT /api/workspaces/{workspace_id}` - Update workspace
- `DELETE /api/workspaces/{workspace_id}` - Delete workspace

### Projects
- `GET /api/projects` - List ALL user's projects (across workspaces)
- `GET /api/projects/workspaces/{workspace_id}` - List projects in workspace
- `POST /api/projects/workspaces/{workspace_id}` - **Create project (requires workspace_id!)**
- `GET /api/projects/{project_id}` - Get project details
- `PUT /api/projects/{project_id}` - Update project
- `DELETE /api/projects/{project_id}` - Delete project

### Datasources
- `POST /api/datasources/{project_id}` - Create datasource
- `GET /api/datasources/{project_id}` - List datasources for project
- `GET /api/datasources/details/{datasource_id}` - Get datasource details
- `DELETE /api/datasources/{datasource_id}` - Delete datasource
- `POST /api/datasources/upload/{datasource_id}` - Upload file
- `GET /api/datasources/preview/{datasource_id}` - Preview data
- `POST /api/datasources/test/{datasource_id}` - Test connection

### Datasets
- `POST /api/datasets/{project_id}` - Create dataset
- `GET /api/datasets/{project_id}` - List datasets for project
- `GET /api/datasets/details/{dataset_id}` - Get dataset details
- `DELETE /api/datasets/{dataset_id}` - Delete dataset
- `GET /api/datasets/stats/{dataset_id}` - Get statistics
- `POST /api/datasets/process/{dataset_id}` - Process dataset

## 🔄 Complete Flow (Step-by-Step)

```javascript
// ============================================
// STEP 1: Register User
// ============================================
const registerResponse = await fetch('http://192.168.1.147:8000/auth/register', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'john@example.com',
    username: 'john_doe',
    password: 'password123',
    full_name: 'John Doe' // optional
  })
});

const newUser = await registerResponse.json();
// Response: { id, email, username, full_name, is_active, created_at }

// ============================================
// STEP 2: Login User (Get JWT Token)
// ============================================
const loginResponse = await fetch('http://192.168.1.147:8000/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'john@example.com',
    password: 'password123'
  })
});

const loginData = await loginResponse.json();
// Response: { 
//   access_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
//   token_type: "bearer",
//   user: { id, email, username, full_name, is_active, created_at }
// }

// Store token for subsequent requests
const token = loginData.access_token;
localStorage.setItem('access_token', token);

// ============================================
// STEP 3: Create Workspace
// ============================================
const workspaceResponse = await fetch('http://192.168.1.147:8000/api/workspaces', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    name: 'My ML Workspace',
    slug: 'my-ml-workspace',        // lowercase, hyphens only
    description: 'For development'   // optional
  })
});

const workspace = await workspaceResponse.json();
// Response: { 
//   id, name, slug, description, owner_id, 
//   is_active, created_at, updated_at 
// }

// ============================================
// STEP 4: Create Project (IN WORKSPACE!)
// ============================================
const projectResponse = await fetch(
  `http://192.168.1.147:8000/api/projects/workspaces/${workspace.id}`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: 'Customer Churn Prediction',
      description: 'Predict customer churn',  // optional
      problem_type: 'Classification'          // Classification, Regression, Clustering
    })
  }
);

const project = await projectResponse.json();
// Response: { 
//   id, workspace_id, name, description, 
//   problem_type, status, created_at, updated_at 
// }

// ============================================
// STEP 5: Create Datasource (FOR PROJECT!)
// ============================================
const datasourceResponse = await fetch(
  `http://192.168.1.147:8000/api/datasources/${project.id}`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: 'Customer Data',
      type: 'csv',                           // csv, excel, json, parquet, postgresql, etc
      description: 'Customer information'    // optional
    })
  }
);

const datasource = await datasourceResponse.json();
// Response: { 
//   id, project_id, name, type, description, 
//   file_path, file_size, is_active, is_connected,
//   created_at, updated_at 
// }

// ============================================
// STEP 6: Upload File to Datasource
// ============================================
const formData = new FormData();
formData.append('file', fileInput.files[0]); // File object from <input type="file">

const uploadResponse = await fetch(
  `http://192.168.1.147:8000/api/datasources/upload/${datasource.id}`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
      // Don't set Content-Type - browser will set it with boundary
    },
    body: formData
  }
);

const uploadedDatasource = await uploadResponse.json();
// Updated datasource with file_path and file_size filled

// ============================================
// STEP 7: Preview Data (Optional)
// ============================================
const previewResponse = await fetch(
  `http://192.168.1.147:8000/api/datasources/preview/${datasource.id}?rows=100`,
  {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

const previewData = await previewResponse.json();
// Response: { columns: [...], data: [...], row_count, column_count }

// ============================================
// STEP 8: Create Dataset from Datasource
// ============================================
const datasetResponse = await fetch(
  `http://192.168.1.147:8000/api/datasets/${project.id}`,
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      name: 'Customer Data v1',
      datasource_id: datasource.id,
      description: 'Processed customer data'  // optional
    })
  }
);

const dataset = await datasetResponse.json();
// Response: { 
//   id, project_id, datasource_id, name, description,
//   row_count, column_count, columns_info, 
//   missing_values_count, duplicate_rows_count,
//   is_processed, created_at, updated_at 
// }

// ============================================
// STEP 9: Process Dataset (Prepare for ML)
// ============================================
const processResponse = await fetch(
  `http://192.168.1.147:8000/api/datasets/process/${dataset.id}`,
  {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  }
);

const processedDataset = await processResponse.json();
// Updated dataset with is_processed = true

console.log('✅ Dataset ready for ML!', processedDataset);
```

## 🎯 Key Points to Remember

1. **JWT Token Required**: All `/api/*` endpoints require `Authorization: Bearer {token}` header
2. **Workspace Required for Projects**: Projects MUST be created under a workspace
3. **Project Required for Datasources**: Datasources MUST be created under a project
4. **Project Required for Datasets**: Datasets MUST be created under a project
5. **Datasource Required for Datasets**: Datasets link to a datasource via `datasource_id`

## 📊 Data Hierarchy

```
User (auth/register, auth/login)
  └── Workspace (api/workspaces)
       └── Project (api/projects/workspaces/{workspace_id})
            ├── Datasource (api/datasources/{project_id})
            │    └── File Upload
            └── Dataset (api/datasets/{project_id})
                 └── links to → Datasource
```

## 🔧 Frontend Service Integration

### AuthService ✅ (Already Correct)
```typescript
// /src/services/auth/authService.ts
import apiClient from '../api/client';

export const register = async (data: RegisterRequest) => {
  const response = await apiClient.post<RegisterResponse>('/auth/register', data);
  return response.data;
};

export const login = async (data: LoginRequest) => {
  const response = await apiClient.post<LoginResponse>('/auth/login', data);
  setAuthToken(response.data.access_token);
  setCurrentUser(response.data.user);
  return response.data;
};

export const getCurrentUser = async () => {
  const response = await apiClient.get<User>('/auth/me');
  return response.data;
};
```

### WorkspaceService ✅ (Already Correct)
```typescript
// /src/services/workspaces/workspaceService.ts
export const getWorkspaces = async () => {
  const response = await apiClient.get<Workspace[]>('/api/workspaces');
  return response.data;
};

export const createWorkspace = async (data: CreateWorkspaceRequest) => {
  const response = await apiClient.post<Workspace>('/api/workspaces', data);
  return response.data;
};
```

### ProjectService ✅ (FIXED!)
```typescript
// /src/services/projects/projectService.ts
export const getProjects = async () => {
  const response = await apiClient.get<Project[]>('/api/projects');
  return response.data;
};

export const getWorkspaceProjects = async (workspaceId: string) => {
  const response = await apiClient.get<Project[]>(`/api/projects/workspaces/${workspaceId}`);
  return response.data;
};

// ✅ FIXED: Now requires workspace_id
export const createProject = async (workspaceId: string, data: CreateProjectRequest) => {
  const response = await apiClient.post<Project>(`/api/projects/workspaces/${workspaceId}`, data);
  return response.data;
};

export const updateProject = async (id: string, data: UpdateProjectRequest) => {
  const response = await apiClient.put<Project>(`/api/projects/${id}`, data);
  return response.data;
};
```

### DatasourceService (TO BE CREATED)
```typescript
// /src/services/datasources/datasourceService.ts
export const createDatasource = async (projectId: string, data: CreateDatasourceRequest) => {
  const response = await apiClient.post<Datasource>(`/api/datasources/${projectId}`, data);
  return response.data;
};

export const uploadFile = async (datasourceId: string, file: File) => {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post<Datasource>(
    `/api/datasources/upload/${datasourceId}`, 
    formData
  );
  return response.data;
};

export const previewData = async (datasourceId: string, rows: number = 100) => {
  const response = await apiClient.get(`/api/datasources/preview/${datasourceId}`, {
    params: { rows }
  });
  return response.data;
};
```

### DatasetService (TO BE CREATED)
```typescript
// /src/services/datasets/datasetService.ts
export const createDataset = async (projectId: string, data: CreateDatasetRequest) => {
  const response = await apiClient.post<Dataset>(`/api/datasets/${projectId}`, data);
  return response.data;
};

export const processDataset = async (datasetId: string) => {
  const response = await apiClient.post<Dataset>(`/api/datasets/process/${datasetId}`);
  return response.data;
};

export const getDatasetStats = async (datasetId: string) => {
  const response = await apiClient.get(`/api/datasets/stats/${datasetId}`);
  return response.data;
};
```

## 🧪 Testing with Swagger UI

1. Open: `http://192.168.1.147:8000/docs`
2. Click **"Authorize"** button (top right)
3. Paste your JWT token from login response
4. Click **"Authorize"** and **"Close"**
5. Now you can test all endpoints with authentication!

## 🧪 Testing with cURL

```bash
# 1. Register
curl -X POST http://192.168.1.147:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "username": "john", "password": "password123"}'

# 2. Login  
curl -X POST http://192.168.1.147:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "password123"}'

# Save token from response
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# 3. Create workspace
curl -X POST http://192.168.1.147:8000/api/workspaces \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name": "My Workspace", "slug": "my-workspace"}'

# Save workspace_id from response
WORKSPACE_ID="550e8400-e29b-41d4-a716-446655440000"

# 4. Create project
curl -X POST "http://192.168.1.147:8000/api/projects/workspaces/$WORKSPACE_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"name": "Churn Prediction", "problem_type": "Classification"}'

# Save project_id from response
PROJECT_ID="550e8400-e29b-41d4-a716-446655440001"

# 5. List all projects
curl -X GET http://192.168.1.147:8000/api/projects \
  -H "Authorization: Bearer $TOKEN"
```

## ✅ Status

- ✅ Auth Service - Fully integrated
- ✅ Workspace Service - Fully integrated
- ✅ Project Service - **FIXED** (now uses `/api/projects/workspaces/{workspace_id}`)
- 🔄 Datasource Service - Exists but needs verification
- 🔄 Dataset Service - Exists but needs verification

## 🚀 Next Steps

1. Update `ProjectContext.tsx` to handle workspace requirement
2. Update `NewProjectModal.tsx` to select workspace before creating project
3. Verify datasource and dataset services match API exactly
4. Test complete flow end-to-end with real backend

---

**Last Updated**: 2026-01-31  
**Backend**: FastAPI @ http://192.168.1.147:8000  
**API Docs**: http://192.168.1.147:8000/docs
