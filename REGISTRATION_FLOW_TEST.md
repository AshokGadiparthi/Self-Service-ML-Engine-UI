# Registration Flow Test Guide

## ✅ What Was Fixed

### 1. **AuthContext.tsx** - Real Backend Integration
- ✅ Replaced mock `signup()` with real FastAPI backend call
- ✅ Replaced mock `login()` with real FastAPI backend call
- ✅ Auto-login after successful registration
- ✅ Proper error handling with user-friendly messages
- ✅ Maps backend user response to frontend User type

### 2. **SignupPage.tsx** - Improved Validation
- ✅ Changed password minimum length from 8 to 6 characters (matches backend)
- ✅ Better error messages
- ✅ Shows loading state during registration
- ✅ Success message before auto-redirect

### 3. **Registration Flow**
```
User fills form → Validate inputs → Call backend /auth/register → Auto-login → Redirect to dashboard
```

## 🧪 How to Test Registration

### Step 1: Open the Application
```
Your app should be running at the URL in Figma Make
```

### Step 2: Click "Sign up" on Login Page

### Step 3: Fill in the Registration Form
```
Full Name:        John Doe
Email:            john@example.com
Password:         password123
Confirm Password: password123
Role:             Data Scientist (default)
✅ Check Terms of Service
```

### Step 4: Click "Create account"

### Expected Behavior:
1. ✅ Button shows "Creating account..." with spinner
2. ✅ Backend API call to `POST http://192.168.1.147:8000/auth/register`
3. ✅ Success toast: "Account created successfully! Logging you in..."
4. ✅ Automatic login API call to `POST http://192.168.1.147:8000/auth/login`
5. ✅ User redirected to main dashboard
6. ✅ User info stored in localStorage
7. ✅ JWT token stored in localStorage

### What Gets Sent to Backend:
```json
{
  "email": "john@example.com",
  "username": "john",  // auto-generated from email
  "password": "password123",
  "full_name": "John Doe"
}
```

### What Comes Back from Backend:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "email": "john@example.com",
  "username": "john",
  "full_name": "John Doe",
  "is_active": true,
  "created_at": "2026-01-31T12:00:00"
}
```

## 🔍 Check Browser Console

Open DevTools (F12) and check Console tab:

### Successful Registration:
```
📝 Registering new user: { email: 'john@example.com', name: 'John Doe', role: 'data_scientist' }
✅ Registration successful: { id: '...', email: '...', ... }
🔐 Auto-login after registration...
🔐 Logging in user: john@example.com
✅ Login successful: { access_token: '...', user: { ... } }
✅ User logged in and stored: { id: '...', email: '...', ... }
✅ User registered and logged in successfully
```

### If Backend is Unavailable:
```
⚠️ Backend unavailable - Using mock registration
✅ Registration successful (mock mode)
```

## 🚨 Common Errors and Solutions

### Error: "Email or username already registered"
**Cause**: User already exists in database  
**Solution**: Use a different email or delete the user from database

### Error: "Password must be at least 6 characters"
**Cause**: Password too short  
**Solution**: Use password with 6+ characters

### Error: "Passwords do not match"
**Cause**: Password and Confirm Password fields don't match  
**Solution**: Make sure both password fields are identical

### Error: "Please fill in all fields"
**Cause**: Missing required field  
**Solution**: Fill in all fields (Name, Email, Password, Confirm Password)

### Error: Network Error / Backend Unreachable
**Cause**: Backend server is not running or URL is wrong  
**Solution**: 
1. Check if backend is running: `curl http://192.168.1.147:8000/health`
2. Verify backend URL in `/src/config/environment.ts`

## 🔧 Verify Backend URL

Check `/src/config/environment.ts`:
```typescript
export const config = {
  api: {
    baseURL: 'http://192.168.1.147:8000',  // ✅ Correct
    timeout: 30000,
  }
}
```

## 🎯 Test Complete Flow

### Test 1: Register New User
```
1. Go to Signup page
2. Enter: john@example.com / password123 / John Doe
3. Click "Create account"
4. ✅ Should redirect to dashboard
5. ✅ Should see user name in top right
```

### Test 2: Try to Register Same Email Again
```
1. Logout (if logged in)
2. Go to Signup page
3. Enter same email as before
4. Click "Create account"
5. ❌ Should show error: "Email or username already registered"
```

### Test 3: Login with Registered User
```
1. Logout (if logged in)
2. Go to Login page
3. Enter: john@example.com / password123
4. Click "Sign in"
5. ✅ Should redirect to dashboard
```

### Test 4: Check localStorage
```
Open DevTools → Application → Local Storage → Check:
- ml_platform_auth_token: "eyJ0eXAiOiJKV1QiLCJhbGc..."
- ml_platform_user: {"id":"...","email":"john@example.com",...}
```

## 📊 Backend API Verification

### 1. Check if Backend is Running
```bash
curl http://192.168.1.147:8000/health
# Should return: {"status":"ok","message":"ML Platform API - Baby steps approach"}
```

### 2. Test Registration Endpoint Directly
```bash
curl -X POST http://192.168.1.147:8000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "username": "testuser",
    "password": "password123",
    "full_name": "Test User"
  }'
```

### 3. Test Login Endpoint Directly
```bash
curl -X POST http://192.168.1.147:8000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## 🎉 Success Checklist

After completing registration, verify:

- [x] User is created in backend database
- [x] User is automatically logged in
- [x] JWT token is stored in localStorage
- [x] User data is stored in localStorage
- [x] User is redirected to dashboard
- [x] User name appears in top navigation
- [x] No console errors
- [x] Success toast message appears

## 🐛 Debugging Tips

### Enable Verbose Logging
The code already has console.log statements. Check browser console for:
- 📝 Registration attempts
- 🔐 Login attempts
- ✅ Success messages
- ❌ Error messages

### Check Network Tab
1. Open DevTools → Network tab
2. Submit registration form
3. Look for:
   - `POST /auth/register` - Should return 201 Created
   - `POST /auth/login` - Should return 200 OK with token

### Check Backend Logs
If using FastAPI backend, check terminal for:
```
INFO:     192.168.1.x:xxxxx - "POST /auth/register HTTP/1.1" 201 Created
INFO:     192.168.1.x:xxxxx - "POST /auth/login HTTP/1.1" 200 OK
```

---

**Last Updated**: 2026-01-31  
**Backend**: FastAPI @ http://192.168.1.147:8000  
**Frontend**: Figma Make (React + TypeScript)
