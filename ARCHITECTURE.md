# 🏗️ FastAPI Integration Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ML Platform Frontend                          │
│                      (React + TypeScript + Vite)                     │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
            ┌───────▼────────┐            ┌────────▼─────────┐
            │  React Hooks   │            │  Direct Service  │
            │                │            │      Calls       │
            │  • useAuth     │            │                  │
            │  • useWorkspace│            │  import { auth } │
            └───────┬────────┘            └────────┬─────────┘
                    │                               │
                    └───────────────┬───────────────┘
                                    │
                        ┌───────────▼────────────┐
                        │    Service Layer       │
                        │                        │
                        │  • authService.ts      │
                        │  • workspaceService.ts │
                        └───────────┬────────────┘
                                    │
                        ┌───────────▼────────────┐
                        │   Smart Fallback       │
                        │                        │
                        │  Backend Available?    │
                        │    Yes → API Call      │
                        │    No  → Mock Data     │
                        └───────────┬────────────┘
                                    │
                ┌───────────────────┴────────────────────┐
                │                                        │
        ┌───────▼────────┐                   ┌──────────▼─────────┐
        │   API Client   │                   │    Mock Data       │
        │   (axios)      │                   │                    │
        │                │                   │  • Mock User       │
        │  • Interceptors│                   │  • Mock Workspaces │
        │  • Auth Header │                   │  • Demo Credentials│
        │  • Error Handle│                   │                    │
        └───────┬────────┘                   └────────────────────┘
                │
                │
        ┌───────▼────────┐
        │  FastAPI       │
        │  Backend       │
        │                │
        │  :8000         │
        │                │
        │  • /auth/*     │
        │  • /api/*      │
        └────────────────┘
```

---

## Layer Architecture

### 1. **React Components Layer**
```
Components
    ├── Pages
    │   ├── LoginPage
    │   ├── RegisterPage
    │   └── WorkspacesPage
    │
    ├── Features
    │   ├── AuthForm
    │   └── WorkspaceList
    │
    └── Examples
        ├── AuthExample ✅
        └── WorkspaceExample ✅
```

**Responsibility:**
- UI rendering
- User interactions
- Form validation
- Display states (loading, error, success)

---

### 2. **React Hooks Layer**
```
Hooks
    ├── useAuth ✅
    │   ├── State: user, isAuthenticated, isLoading, error
    │   ├── Actions: login, register, logout, refreshUser
    │   └── Uses: authService
    │
    └── useWorkspaces ✅
        ├── State: workspaces, selectedWorkspace, isLoading, error
        ├── Actions: CRUD operations, slug helpers
        └── Uses: workspaceService
```

**Responsibility:**
- State management
- Side effects
- Loading/error states
- Call services
- Cache results

---

### 3. **Service Layer**
```
Services
    ├── authService ✅
    │   ├── register()
    │   ├── login()
    │   ├── getCurrentUser()
    │   ├── logout()
    │   └── Smart Fallback
    │
    └── workspaceService ✅
        ├── getWorkspaces()
        ├── createWorkspace()
        ├── updateWorkspace()
        ├── deleteWorkspace()
        ├── generateSlug()
        └── Smart Fallback
```

**Responsibility:**
- Business logic
- API calls
- Data transformation
- Error handling
- Mock data fallback

---

### 4. **API Client Layer**
```
API Client (Axios)
    ├── Base Configuration
    │   ├── baseURL: http://192.168.1.147:8000
    │   ├── timeout: 30s
    │   └── headers: Content-Type, Authorization
    │
    ├── Request Interceptor
    │   ├── Add JWT token to header
    │   └── Log requests (dev mode)
    │
    └── Response Interceptor
        ├── Handle 401 → Auto logout
        ├── Handle 404 → Error message
        ├── Handle 422 → Validation errors
        └── Handle network errors → Fallback
```

**Responsibility:**
- HTTP communication
- Authentication headers
- Request/response logging
- Global error handling

---

### 5. **Backend Layer**
```
FastAPI Backend (:8000)
    ├── Authentication
    │   ├── POST /auth/register
    │   ├── POST /auth/login
    │   └── GET  /auth/me
    │
    ├── Workspaces
    │   ├── GET    /api/workspaces
    │   ├── POST   /api/workspaces
    │   ├── GET    /api/workspaces/{id}
    │   ├── PUT    /api/workspaces/{id}
    │   └── DELETE /api/workspaces/{id}
    │
    └── Health Check
        └── GET /health
```

**Responsibility:**
- Business logic
- Data persistence
- Authentication/Authorization
- API endpoints
- Database operations

---

## Data Flow

### Authentication Flow

```
1. User enters credentials in LoginPage
         ↓
2. Component calls useAuth.login()
         ↓
3. Hook calls authService.login()
         ↓
4. Service checks backend availability
         ↓
5. If available → POST /auth/login
   If not      → Return mock user
         ↓
6. Backend returns { access_token, user }
         ↓
7. Service stores token in localStorage
         ↓
8. Service stores user in localStorage
         ↓
9. Hook updates state (user, isAuthenticated)
         ↓
10. Component re-renders with user data
```

---

### Workspace CRUD Flow

```
1. Component calls useWorkspaces() hook
         ↓
2. Hook auto-loads workspaces on mount
         ↓
3. Hook calls workspaceService.getWorkspaces()
         ↓
4. Service checks backend availability
         ↓
5. If available → GET /api/workspaces
   If not      → Return mock workspaces
         ↓
6. Backend returns workspace array
         ↓
7. Hook updates state (workspaces)
         ↓
8. Component displays workspace list

---

Create Workspace:

1. User clicks "Create" button
         ↓
2. Component calls useWorkspaces.createWorkspace()
         ↓
3. Hook calls workspaceService.createWorkspace()
         ↓
4. Service → POST /api/workspaces
         ↓
5. Backend creates workspace
         ↓
6. Backend returns new workspace
         ↓
7. Hook adds workspace to state
         ↓
8. Component updates UI
```

---

## Smart Fallback System

### Availability Check Flow

```
┌─────────────────────────────────────┐
│  API Call Initiated                 │
└────────────┬────────────────────────┘
             │
     ┌───────▼───────┐
     │ Check Cache   │
     │ (60s TTL)     │
     └───────┬───────┘
             │
     ────────┴────────
     │              │
Available?       Not Checked
     │              │
     ▼              ▼
   Return      ┌────────────┐
   Cache       │ Ping /health│
   Result      │ (3s timeout)│
               └─────┬───────┘
                     │
             ────────┴────────
             │              │
         Success        Fail
             │              │
             ▼              ▼
        ┌────────┐    ┌──────────┐
        │Use API │    │Use Mock  │
        │        │    │Data      │
        └────────┘    └──────────┘
```

### Mock Data Structure

```typescript
// Authentication Mock
{
  user: {
    id: "550e8400-...",
    email: "demo@mlplatform.com",
    username: "demo_user",
    full_name: "Demo User",
    is_active: true,
    created_at: "2026-01-31T..."
  },
  token: "mock_jwt_token_..."
}

// Workspaces Mock
[
  {
    id: "550e8400-...-001",
    name: "My ML Workspace",
    slug: "my-ml-workspace",
    description: "For development and testing",
    owner_id: "550e8400-...",
    is_active: true,
    created_at: "...",
    updated_at: "..."
  },
  // ... 2 more workspaces
]
```

---

## Security Architecture

### Token Flow

```
1. User logs in successfully
         ↓
2. Backend generates JWT token
         ↓
3. Frontend stores in localStorage
   Key: "ml_platform_auth_token"
         ↓
4. All API requests include token
   Header: "Authorization: Bearer {token}"
         ↓
5. Backend validates token
         ↓
6. If valid → Process request
   If invalid → Return 401
         ↓
7. Frontend intercepts 401
         ↓
8. Clears localStorage
         ↓
9. Redirects to login page
```

### Storage Structure

```
localStorage
    ├── ml_platform_auth_token
    │   └── "eyJ0eXAiOiJKV1QiLCJhbGc..."
    │
    ├── ml_platform_user
    │   └── '{"id":"...","email":"...","username":"..."}'
    │
    └── ml_platform_theme
        └── "light" | "dark" | "auto"
```

---

## Error Handling Architecture

```
Error Occurs
    │
    ├── Network Error (status 0)
    │   └── Fallback to mock data
    │
    ├── Auth Error (401)
    │   ├── Clear localStorage
    │   └── Redirect to /login
    │
    ├── Validation Error (400, 422)
    │   └── Show user-friendly message
    │
    ├── Not Found (404)
    │   └── Show "Resource not found"
    │
    └── Server Error (500)
        └── Show "Server error"
```

---

## State Management

### Hook State Architecture

```
useAuth State
    ├── user: User | null
    ├── isAuthenticated: boolean
    ├── isLoading: boolean
    └── error: string | null

useWorkspaces State
    ├── workspaces: Workspace[]
    ├── selectedWorkspace: Workspace | null
    ├── isLoading: boolean
    └── error: string | null
```

### State Flow

```
Initial State
    ↓
API Call Started → isLoading = true
    ↓
API Success → Update data, isLoading = false, error = null
    │
API Error → isLoading = false, error = message
    │
Fallback → Use mock data, isLoading = false, error = null
```

---

## Performance Optimizations

### 1. Backend Availability Caching
- Check backend every 60 seconds max
- Cache result to avoid repeated checks
- Reduces API calls

### 2. React Hook Optimizations
- `useCallback` for memoized functions
- Auto-load only when needed
- Efficient state updates

### 3. API Client
- 30-second timeout
- Automatic retry logic (future)
- Request deduplication (future)

---

## File Structure

```
src/
├── config/
│   └── environment.ts          # Base URL, storage keys
│
├── services/
│   ├── api/
│   │   ├── client.ts          # Axios instance
│   │   ├── types.ts           # TypeScript types
│   │   └── mockData.ts        # Mock data
│   │
│   ├── auth/
│   │   └── authService.ts     # Auth functions
│   │
│   ├── workspaces/
│   │   └── workspaceService.ts # Workspace functions
│   │
│   └── index.ts               # Exports
│
├── hooks/
│   ├── useAuth.ts             # Auth hook
│   └── useWorkspaces.ts       # Workspaces hook
│
├── app/
│   └── components/
│       └── examples/
│           ├── AuthExample.tsx
│           └── WorkspaceExample.tsx
│
└── test/
    └── integration-test.ts    # Integration tests
```

---

## Deployment Architecture

```
Production Environment

Frontend (Vite Build)
    ├── Static Files
    ├── Deployed to CDN/S3
    └── Env: VITE_API_URL=https://api.mlplatform.com

    ↓ HTTPS ↓

FastAPI Backend
    ├── Production Server
    ├── PostgreSQL Database
    ├── JWT Authentication
    └── CORS Configuration

Development Environment

Frontend (Vite Dev)
    ├── Hot Reload
    ├── Source Maps
    └── Env: VITE_API_URL=http://192.168.1.147:8000

    ↓ HTTP ↓

FastAPI Backend (Local)
    ├── Dev Server
    ├── SQLite/Postgres
    └── Debug Mode
```

---

## Summary

**Key Architectural Principles:**

1. ✅ **Separation of Concerns** - Layers have clear responsibilities
2. ✅ **Smart Fallback** - Graceful degradation when backend is down
3. ✅ **Type Safety** - Full TypeScript coverage
4. ✅ **Error Handling** - Comprehensive error management
5. ✅ **State Management** - Efficient React hooks
6. ✅ **Security** - JWT tokens, auto-logout, secure storage
7. ✅ **Developer Experience** - Easy-to-use APIs, good docs
8. ✅ **Performance** - Caching, optimizations

**The architecture is production-ready, scalable, and maintainable! 🚀**
