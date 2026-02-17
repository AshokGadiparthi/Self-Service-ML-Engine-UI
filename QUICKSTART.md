# ⚡ Quick Start Guide - FastAPI Integration

## 🎯 What Changed?

Your ML Platform now uses **FastAPI** instead of Spring Boot:

- **Old Backend:** `http://192.168.1.147:8080/api` (Spring Boot)
- **New Backend:** `http://192.168.1.147:8000` (FastAPI)

All API calls have been updated automatically! ✅

---

## 🚀 Getting Started in 3 Steps

### Step 1: Check the Integration

Open your browser console and run:

```javascript
// Import services
import { authService, workspaceService } from './services';

// Test auth
await authService.login({
  email: 'demo@mlplatform.com',
  password: 'password123'
});

// Test workspaces
const workspaces = await workspaceService.getWorkspaces();
console.log(workspaces);
```

---

### Step 2: Use in React Components

#### Authentication Example:

```typescript
import { useAuth } from '@/hooks/useAuth';

function MyComponent() {
  const { user, login, logout, isAuthenticated } = useAuth();

  const handleLogin = async () => {
    await login({
      email: 'demo@mlplatform.com',
      password: 'password123'
    });
  };

  return (
    <div>
      {isAuthenticated ? (
        <div>
          <p>Welcome, {user?.full_name}!</p>
          <button onClick={logout}>Logout</button>
        </div>
      ) : (
        <button onClick={handleLogin}>Login</button>
      )}
    </div>
  );
}
```

#### Workspaces Example:

```typescript
import { useWorkspaces } from '@/hooks/useWorkspaces';

function MyComponent() {
  const { workspaces, createWorkspace, generateSlug } = useWorkspaces();

  const handleCreate = async () => {
    await createWorkspace({
      name: 'My Workspace',
      slug: generateSlug('My Workspace'),
      description: 'Test workspace'
    });
  };

  return (
    <div>
      <button onClick={handleCreate}>Create Workspace</button>
      <ul>
        {workspaces.map(ws => (
          <li key={ws.id}>{ws.name}</li>
        ))}
      </ul>
    </div>
  );
}
```

---

### Step 3: View Example Components

We've created two ready-to-use example components:

```typescript
import { AuthExample } from '@/app/components/examples/AuthExample';
import { WorkspaceExample } from '@/app/components/examples/WorkspaceExample';

function App() {
  return (
    <div>
      <h1>Authentication Example</h1>
      <AuthExample />

      <h1>Workspace Management Example</h1>
      <WorkspaceExample />
    </div>
  );
}
```

---

## 🔧 What's Included?

### ✅ Services

**Authentication Service** (`/src/services/auth/authService.ts`)
- `register()` - Create new user
- `login()` - Login and get JWT token
- `getCurrentUser()` - Get current user
- `logout()` - Clear auth data
- `isAuthenticated()` - Check if logged in

**Workspace Service** (`/src/services/workspaces/workspaceService.ts`)
- `getWorkspaces()` - List all workspaces
- `getWorkspace(id)` - Get specific workspace
- `createWorkspace()` - Create new workspace
- `updateWorkspace(id, data)` - Update workspace
- `deleteWorkspace(id)` - Delete workspace
- `generateSlug(name)` - Generate URL-friendly slug
- `validateSlug(slug)` - Validate slug format

### ✅ React Hooks

- **useAuth** - Easy authentication in React
- **useWorkspaces** - Easy workspace management in React

### ✅ TypeScript Types

All API types are fully typed:
- `User`, `Workspace`
- `RegisterRequest`, `LoginRequest`, `LoginResponse`
- `CreateWorkspaceRequest`, `UpdateWorkspaceRequest`

### ✅ Smart Fallback

- Automatically uses mock data when backend is down
- No errors thrown - seamless fallback
- Perfect for offline development

### ✅ Example Components

- **AuthExample** - Complete login/register example
- **WorkspaceExample** - Complete CRUD example

---

## 📋 API Endpoints

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login (returns JWT) |
| GET | `/auth/me` | Get current user |

### Workspaces

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/workspaces` | List workspaces |
| POST | `/api/workspaces` | Create workspace |
| GET | `/api/workspaces/{id}` | Get workspace |
| PUT | `/api/workspaces/{id}` | Update workspace |
| DELETE | `/api/workspaces/{id}` | Delete workspace |

---

## 🧪 Testing

### Run Integration Tests

Open browser console:

```javascript
// Load test suite
import integrationTest from '@/test/integration-test';

// Run all tests
await integrationTest.runAll();

// Quick connectivity test
await integrationTest.quick();

// Test mock fallback
await integrationTest.testFallback();
```

### Test with curl

```bash
# Register
curl -X POST "http://192.168.1.147:8000/auth/register" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","username":"test","password":"test123","full_name":"Test User"}'

# Login
curl -X POST "http://192.168.1.147:8000/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"test123"}'

# Get workspaces (with token)
TOKEN="your-token-here"
curl -X GET "http://192.168.1.147:8000/api/workspaces" \
  -H "Authorization: Bearer $TOKEN"
```

---

## 📚 Documentation

Full documentation available in:
- `/FASTAPI_INTEGRATION_SUMMARY.md` - Complete integration details
- `/src/services/README_FASTAPI_INTEGRATION.md` - API usage guide

---

## 🐛 Troubleshooting

### Backend Not Running?

**No problem!** The app will automatically use mock data:

```
⚠️ Backend unreachable - Using mock data as fallback
```

Mock data includes:
- Demo user account
- 3 sample workspaces

### Can't Login?

Use the demo credentials:
- Email: `demo@mlplatform.com`
- Password: `password123`

### Slug Validation Error?

Slugs must be:
- Lowercase only
- No spaces (use hyphens)
- No special characters
- Example: `my-workspace` ✅
- Example: `My Workspace` ❌

Use the helper:
```typescript
const slug = generateSlug('My Workspace'); // 'my-workspace'
```

---

## 🎉 You're All Set!

The FastAPI integration is complete and ready to use. Your existing code continues to work, and you now have:

- ✅ Modern authentication system
- ✅ Workspace management
- ✅ Smart fallback for offline work
- ✅ TypeScript support
- ✅ React hooks for easy usage
- ✅ Example components to learn from

**Start building! 🚀**
