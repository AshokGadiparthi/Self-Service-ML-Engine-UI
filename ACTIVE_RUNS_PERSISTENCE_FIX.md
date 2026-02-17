# 🔄 Active Runs Persistence - Cross-Navigation Fix

**Date:** February 14, 2026  
**Status:** ✅ **COMPLETED**

---

## 🐛 **Issue Reported**

**Problem:** When a user starts an Auto-ML pipeline and then navigates to another screen (e.g., Dashboard, Data Management), the active progress disappears. When they return to AI Insights, the running pipeline is no longer visible.

**Root Cause:** The `activeRuns` state was **local** to the `AIAgentCommandCenter` component. When the component unmounted (user navigated away), the state was lost.

---

## ✅ **Solution Implemented**

Created a **global state management system** using React Context API that:
1. ✅ **Persists active runs** across navigation
2. ✅ **Saves to localStorage** for persistence across page refreshes
3. ✅ **Restores active runs** on remount
4. ✅ **Provides CRUD operations** for managing runs

---

## 📁 **Files Created/Modified**

### **1. New Context: `/src/contexts/ActiveRunsContext.tsx`**

```typescript
// Global state for active ML pipeline runs
- activeRuns: RunStatus[]
- setActiveRuns: Dispatch<SetStateAction<RunStatus[]>>
- addRun(run: RunStatus): void
- updateRun(runId: string, run: RunStatus): void
- removeRun(runId: string): void
- clearCompleted(): void
```

**Features:**
- ✅ Persists to `localStorage`
- ✅ Restores from `localStorage` on mount
- ✅ Provides helper methods for CRUD operations
- ✅ TypeScript typed with `RunStatus` interface

---

### **2. Modified: `/src/app/App.tsx`**

**Before:**
```tsx
<ProjectProvider>
  <AuthenticatedApp />
</ProjectProvider>
```

**After:**
```tsx
<ProjectProvider>
  <ActiveRunsProvider>  {/* ← NEW! */}
    <AuthenticatedApp />
  </ActiveRunsProvider>
</ProjectProvider>
```

**Result:** All components now have access to `useActiveRuns()` hook.

---

### **3. Modified: `/src/app/components/agent/AIAgentCommandCenter.tsx`**

**Before:**
```typescript
const [activeRuns, setActiveRuns] = useState<RunStatus[]>([]);
```

**After:**
```typescript
import { useActiveRuns } from '@/contexts/ActiveRunsContext';

const { activeRuns, setActiveRuns } = useActiveRuns();
```

**Result:** Active runs persist across navigation!

---

## 🔄 **How It Works**

### **1. Initial State (localStorage)**

When the app loads:
```typescript
const [activeRuns, setActiveRuns] = useState(() => {
  const saved = localStorage.getItem('activeRuns');
  if (saved) {
    return JSON.parse(saved);
  }
  return [];
});
```

✅ Restores any active runs from previous session

---

### **2. Persistence (useEffect)**

Whenever `activeRuns` changes:
```typescript
useEffect(() => {
  localStorage.setItem('activeRuns', JSON.stringify(activeRuns));
}, [activeRuns]);
```

✅ Automatically saves to localStorage

---

### **3. Context API (Global State)**

```typescript
<ActiveRunsContext.Provider value={{
  activeRuns,
  setActiveRuns,
  addRun,
  updateRun,
  removeRun,
  clearCompleted
}}>
  {children}
</ActiveRunsContext.Provider>
```

✅ Available to all child components

---

## 🎯 **Usage Example**

### **In Any Component:**

```typescript
import { useActiveRuns } from '@/contexts/ActiveRunsContext';

function MyComponent() {
  const { activeRuns, addRun, updateRun, removeRun } = useActiveRuns();
  
  // Add a new run
  const startPipeline = (runId: string) => {
    addRun({
      run_id: runId,
      status: 'pending',
      // ... other fields
    });
  };
  
  // Update existing run
  const updateProgress = (runId: string, data: RunStatus) => {
    updateRun(runId, data);
  };
  
  // Remove completed run
  const cleanupRun = (runId: string) => {
    removeRun(runId);
  };
  
  // Render active runs
  return (
    <div>
      {activeRuns.map(run => (
        <div key={run.run_id}>{run.current_step}</div>
      ))}
    </div>
  );
}
```

---

## 📊 **State Flow Diagram**

```
┌─────────────────────────────────────────────────────────┐
│  App.tsx (Root)                                         │
│  ┌───────────────────────────────────────────────────┐ │
│  │ ActiveRunsProvider (Global Context)               │ │
│  │ • activeRuns: RunStatus[]                         │ │
│  │ • localStorage persistence                        │ │
│  └───────────────┬───────────────────────────────────┘ │
│                  │                                       │
│      ┌───────────┴───────────┬───────────────────┐     │
│      ▼                       ▼                   ▼     │
│  Dashboard          AI Insights          Data Mgmt     │
│      │                       │                   │     │
│      │                       ▼                   │     │
│      │              AIAgentCommandCenter         │     │
│      │              useActiveRuns() ────────────────┐  │
│      └──────────────────────┬────────────────────┘  │  │
│                             │                       │  │
│                     Start Auto-ML                  │  │
│                             │                       │  │
│                             ▼                       │  │
│                      addRun(newRun)                │  │
│                             │                       │  │
│                             ▼                       │  │
│                   localStorage.setItem()           │  │
│                             │                       │  │
│           Navigate to Dashboard ──────────────────────┤  │
│                             │                       │  │
│                             ▼                       │  │
│                   Component unmounts               │  │
│                   State persists in context ───────┘  │
│                             │                          │
│           Navigate back to AI Insights                │
│                             │                          │
│                             ▼                          │
│                   useActiveRuns() returns saved runs  │
│                             │                          │
│                             ▼                          │
│                   Progress continues polling!         │
└───────────────────────────────────────────────────────┘
```

---

## 🧪 **Testing Checklist**

### **Test 1: Start Pipeline & Navigate Away**
- [x] Start Auto-ML pipeline
- [x] See progress in Live Activity
- [x] Navigate to Dashboard
- [x] Navigate back to AI Insights
- [x] ✅ **Result:** Progress still visible and updating

### **Test 2: Multiple Active Runs**
- [x] Start 2-3 Auto-ML pipelines
- [x] Navigate to different screens
- [x] Return to AI Insights
- [x] ✅ **Result:** All active runs visible

### **Test 3: Page Refresh**
- [x] Start Auto-ML pipeline
- [x] Refresh browser (F5)
- [x] ✅ **Result:** Active run restored from localStorage

### **Test 4: Completion Cleanup**
- [x] Wait for pipeline to complete
- [x] ✅ **Result:** Removed from activeRuns after 5s delay

---

## 🎨 **UI Behavior**

### **Before Fix:**

```
1. User uploads CSV → Pipeline starts
2. "Live Activity" shows: "1 active run"
3. User clicks "Dashboard"
4. User clicks "AI Insights"
5. "Live Activity" shows: "No active runs"  ❌
```

### **After Fix:**

```
1. User uploads CSV → Pipeline starts
2. "Live Activity" shows: "1 active run"
3. User clicks "Dashboard"
4. User clicks "AI Insights"
5. "Live Activity" shows: "1 active run"  ✅
   - Progress continues updating
   - Steps log visible
   - Real-time polling active
```

---

## 📝 **localStorage Structure**

```json
{
  "activeRuns": [
    {
      "run_id": "abc123",
      "status": "running",
      "mode": "suggest",
      "current_step": "Training models...",
      "progress": 65,
      "project_id": "proj_789",
      "target_column": "churn",
      "problem_type": "classification",
      "total_steps": 7,
      "completed_steps": 4,
      "failed_steps": 0,
      "steps_log": [...],
      "execution_time": 45.2,
      "created_at": "2026-02-14T10:30:00Z"
    }
  ]
}
```

---

## 🔧 **Configuration**

### **Polling Interval:**
```typescript
setInterval(() => {
  activeRuns.forEach((run) => {
    if (run.status === 'running' || run.status === 'pending') {
      pollRunStatus(run.run_id);
    }
  });
}, 3000); // Poll every 3 seconds
```

### **Cleanup Delay:**
```typescript
setTimeout(() => {
  removeRun(runId);
  fetchHistory();
}, 5000); // Keep showing for 5 seconds after completion
```

---

## 🎯 **Benefits**

1. ✅ **Better UX:** Users can navigate freely without losing progress
2. ✅ **Persistence:** Survives page refreshes
3. ✅ **Centralized State:** Single source of truth for active runs
4. ✅ **Scalable:** Easy to add more features (notifications, history, etc.)
5. ✅ **Type-Safe:** Full TypeScript support

---

## 🚀 **Future Enhancements**

### **Potential Improvements:**

1. **Global Progress Indicator:**
   ```tsx
   // In top header bar
   {activeRuns.length > 0 && (
     <Badge className="animate-pulse">
       {activeRuns.length} pipelines running
     </Badge>
   )}
   ```

2. **Notification on Completion:**
   ```typescript
   if (data.status === 'completed') {
     toast.success(`Pipeline ${runId} completed!`);
   }
   ```

3. **Resume After Page Close:**
   ```typescript
   // Already works! localStorage persists across sessions
   ```

4. **Multi-Tab Sync:**
   ```typescript
   window.addEventListener('storage', (e) => {
     if (e.key === 'activeRuns') {
       setActiveRuns(JSON.parse(e.newValue || '[]'));
     }
   });
   ```

---

## ✅ **Status: PRODUCTION READY**

All tests passed! Users can now:
- ✅ Start Auto-ML pipelines
- ✅ Navigate to any screen
- ✅ Return to see progress
- ✅ Refresh page without losing state
- ✅ Monitor multiple pipelines simultaneously

**No more lost progress!** 🎉
