# Task Manager - Frontend Assessment

A modern, Apple-style task management application built with React, TypeScript, and Vite. Features intelligent dependency management with automatic state propagation and a beautiful glassmorphism UI.

![Task Manager](https://img.shields.io/badge/React-19.2.0-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue)
![Vite](https://img.shields.io/badge/Vite-7.2.4-purple)

## 🚀 How to Run the Project

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v9 or higher)
- **Docker** (for running the backend API)

### Backend Setup

1. **Start the backend API** (provided as a Docker container):
   ```bash
   docker run -p 8000:8000 <backend-image-name>
   ```
   The backend API will be available at `http://localhost:8000`

### Frontend Setup

1. **Navigate to the project directory**:
   ```bash
   cd task-manager
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   The application will be available at `http://localhost:5174`

4. **Build for production** (optional):
   ```bash
   npm run build
   npm run preview
   ```

### Additional Scripts

- **Reset database** (delete all tasks):
  ```bash
  ./reset_database.sh
  ```

- **Lint code**:
  ```bash
  npm run lint
  ```

---

## 🧠 Approach to Dependency Evaluation and Propagation

### Core Concepts

The application implements a **reactive dependency system** where task states automatically propagate through dependency chains. The system follows these principles:

#### 1. **Dependency Rules**
- Tasks can have **blockers** (dependencies that must be completed first)
- Tasks can have **dependents** (tasks that depend on this task)
- A task is **BLOCKED** if ANY of its blockers is NOT in DONE state
- A task becomes **actionable** (TODO) when ALL blockers are DONE

#### 2. **Automatic State Propagation**

When a task's state changes, the system:

1. **Identifies affected tasks**: Uses recursive traversal to find all downstream dependents
2. **Calculates correct states**: Evaluates each task's dependencies to determine its correct state
3. **Applies updates**: Batch updates all affected tasks
4. **Recursive propagation**: Continues until no more updates are needed (with depth limit of 10)

**Example Flow:**
```
Task A (TODO) ← blocks ← Task B (BLOCKED) ← blocks ← Task C (BLOCKED)

User marks Task A as DONE:
1. Task A → DONE
2. Task B becomes actionable → TODO (blocker is done)
3. Task C remains BLOCKED (Task B is not done yet)

User marks Task B as DONE:
1. Task B → DONE
2. Task C becomes actionable → TODO (all blockers done)
```

#### 3. **Circular Dependency Prevention**

Before adding a dependency, the system performs **cycle detection** using depth-first search:
- Traverses the dependency graph from the proposed blocker
- Checks if the current task appears in the blocker's dependency chain
- Prevents the addition if a cycle is detected

#### 4. **Backend-Frontend State Translation**

The backend uses `BACKLOG` state, but requirements specify `BLOCKED`. A translation layer converts:
- **Backend → Frontend**: `BACKLOG` → `BLOCKED`
- **Frontend → Backend**: `BLOCKED` → `BACKLOG`

This ensures the UI matches requirements while maintaining backend compatibility.

---

## 📊 Data Structures and Algorithms

### Data Structures

#### 1. **Task Object**
```typescript
interface Task {
  id: number;
  title: string;
  description: string | null;
  state: "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";
  due_date: string | null;
  blockers: number[];      // Array of task IDs that block this task
  dependents: number[];    // Array of task IDs that depend on this task
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}
```

#### 2. **Adjacency List Representation**
- Each task stores arrays of blocker IDs and dependent IDs
- Enables efficient traversal in both directions (upstream and downstream)
- O(1) access to direct dependencies

### Algorithms

#### 1. **Cycle Detection** - O(V + E)
```typescript
// Depth-First Search with visited set
const detectCycle = (taskId, blockerId, allTasks) => {
  const visited = new Set<number>();

  const hasCycle = (currentId) => {
    if (currentId === taskId) return true;  // Cycle found
    if (visited.has(currentId)) return false;
    visited.add(currentId);

    const current = allTasks.find(t => t.id === currentId);
    return current.blockers.some(bid => hasCycle(bid));
  };

  return hasCycle(blockerId);
};
```
- **Time Complexity**: O(V + E) where V = tasks, E = dependencies
- **Space Complexity**: O(V) for visited set

#### 2. **Downstream Propagation** - O(V + E)
```typescript
// Recursive traversal to find all affected tasks
const getDownstreamDependents = (taskId, allTasks) => {
  const result = [];
  const visited = new Set<number>();

  const traverse = (id) => {
    if (visited.has(id)) return;
    visited.add(id);

    const task = allTasks.find(t => t.id === id);
    task.dependents.forEach(dependentId => {
      result.push(allTasks.find(t => t.id === dependentId));
      traverse(dependentId);  // Recursive
    });
  };

  traverse(taskId);
  return result;
};
```
- **Time Complexity**: O(V + E)
- **Space Complexity**: O(V) for visited set and result array

#### 3. **State Calculation** - O(B)
```typescript
// Determine correct state based on blockers
const calculateCorrectState = (task, allTasks) => {
  if (task.blockers.length === 0) {
    return task.state === 'BLOCKED' ? 'TODO' : task.state;
  }

  const hasIncompleteBlocker = task.blockers.some(blockerId => {
    const blocker = allTasks.find(t => t.id === blockerId);
    return blocker && blocker.state !== 'DONE';
  });

  return hasIncompleteBlocker ? 'BLOCKED' :
         (task.state === 'BLOCKED' ? 'TODO' : task.state);
};
```
- **Time Complexity**: O(B) where B = number of blockers for the task
- **Space Complexity**: O(1)

#### 4. **Batch State Updates** - O(V × B)
```typescript
// Find all tasks needing state updates
const getRequiredStateUpdates = (allTasks) => {
  const updates = [];

  for (const task of allTasks) {
    const correctState = calculateCorrectState(task, allTasks);
    if (correctState !== task.state) {
      updates.push({ taskId: task.id, newState: correctState });
    }
  }

  return updates;
};
```
- **Time Complexity**: O(V × B) where V = tasks, B = avg blockers per task
- **Space Complexity**: O(U) where U = number of updates needed

---

## 🎯 Assumptions and Trade-offs

### Assumptions

1. **Backend Immutability**
   - The backend API cannot be modified
   - Backend uses `BACKLOG` state instead of `BLOCKED`
   - Backend automatically manages BLOCKED state based on dependencies

2. **State Transition Rules**
   - Users can only manually set: TODO, IN_PROGRESS, DONE
   - BLOCKED state is automatic and managed by the system
   - Users can attempt to change BLOCKED tasks, but backend will reject if dependencies incomplete

3. **Dependency Semantics**
   - "Blocker" = dependency that must be completed first
   - "Dependent" = task that depends on this task
   - Bidirectional relationship maintained by backend

4. **Network Reliability**
   - API calls may fail, so error handling is essential
   - Optimistic updates are avoided to prevent state inconsistencies
   - Always fetch fresh data after mutations

### Trade-offs

#### 1. **Recursive Propagation vs. Single Pass**

**Chosen**: Recursive propagation with depth limit (max 10 iterations)

**Pros**:
- Handles complex dependency chains correctly
- Ensures all affected tasks are updated
- Catches cascading state changes

**Cons**:
- Multiple API calls for deep chains
- Potential performance impact for large graphs
- Risk of infinite loops (mitigated by depth limit)

**Alternative**: Single-pass update
- Faster but may miss cascading updates
- Would require multiple manual refreshes

#### 2. **Frontend State Calculation vs. Backend Trust**

**Chosen**: Hybrid approach - calculate on frontend, verify with backend

**Pros**:
- Immediate UI feedback
- Validation of backend responses
- Better error messages

**Cons**:
- Duplicate logic between frontend and backend
- Potential for inconsistencies
- More complex code

**Alternative**: Pure backend trust
- Simpler frontend code
- But no validation or error detection

#### 3. **Translation Layer vs. Backend Modification**

**Chosen**: Translation layer (BACKLOG ↔ BLOCKED)

**Pros**:
- No backend changes required
- Meets requirements exactly
- Transparent to users

**Cons**:
- Additional complexity
- Potential for bugs in translation
- Performance overhead (minimal)

**Alternative**: Use BACKLOG in frontend
- Simpler but doesn't meet requirements

#### 4. **Optimistic Updates vs. Pessimistic Updates**

**Chosen**: Pessimistic updates (wait for backend confirmation)

**Pros**:
- Always shows correct state
- No rollback logic needed
- Prevents user confusion

**Cons**:
- Slower perceived performance
- UI feels less responsive
- More loading states

**Alternative**: Optimistic updates
- Faster UI but risk of rollbacks and confusion

---

## 🔮 Potential Improvements (Given More Time)

### 1. **Performance Optimizations**

#### a. **Memoization and Caching**
- Cache dependency calculations to avoid recomputation
- Use React.memo for TaskCard components
- Implement useMemo for expensive calculations
- Add request deduplication for concurrent API calls

#### b. **Batch API Calls**
- Combine multiple state updates into single batch request
- Reduce network overhead for cascading updates
- Implement debouncing for rapid state changes

#### c. **Virtual Scrolling**
- For large task lists (1000+ tasks)
- Only render visible tasks
- Significant performance improvement

### 2. **Advanced Dependency Features**

#### a. **Dependency Visualization**
- Interactive dependency graph using D3.js or Cytoscape
- Visual cycle detection
- Highlight critical paths
- Show impact analysis before changes

#### b. **Smart Scheduling**
- Calculate earliest start dates based on dependencies
- Critical path analysis
- Gantt chart view
- Resource allocation

#### c. **Dependency Templates**
- Save common dependency patterns
- Quick setup for recurring workflows
- Project templates

### 3. **User Experience Enhancements**

#### a. **Undo/Redo**
- Command pattern for all mutations
- History stack for state changes
- Keyboard shortcuts (Cmd+Z / Cmd+Shift+Z)

#### b. **Drag and Drop**
- Reorder tasks
- Visual dependency creation
- Bulk operations

#### c. **Keyboard Shortcuts**
- Quick task creation (Cmd+N)
- Navigation (J/K for up/down)
- State changes (1-4 for states)
- Search (Cmd+F)

#### d. **Advanced Filtering**
- Filter by due date
- Filter by dependency status
- Search by title/description
- Saved filter presets

### 4. **Data Management**

#### a. **Offline Support**
- Service Worker for offline functionality
- IndexedDB for local storage
- Sync queue for pending changes
- Conflict resolution

#### b. **Real-time Collaboration**
- WebSocket connection for live updates
- Optimistic locking for concurrent edits
- User presence indicators
- Activity feed

#### c. **Data Export/Import**
- Export to JSON, CSV, or Excel
- Import from other task managers
- Backup and restore functionality

### 5. **Testing and Quality**

#### a. **Comprehensive Test Suite**
- Unit tests for all utility functions (Jest)
- Integration tests for API layer
- E2E tests for critical flows (Playwright/Cypress)
- Visual regression tests

#### b. **Performance Monitoring**
- React DevTools Profiler integration
- Custom performance metrics
- Error tracking (Sentry)
- Analytics (user behavior)

### 6. **Accessibility**

#### a. **WCAG 2.1 AA Compliance**
- Keyboard navigation for all features
- Screen reader support (ARIA labels)
- Focus management
- Color contrast improvements

#### b. **Internationalization (i18n)**
- Multi-language support
- Date/time localization
- RTL language support

### 7. **Architecture Improvements**

#### a. **State Management**
- Migrate to Zustand or Redux for complex state
- Better separation of concerns
- Easier testing and debugging

#### b. **API Layer**
- Request/response interceptors
- Automatic retry logic
- Request cancellation
- Better error handling

#### c. **Code Organization**
- Feature-based folder structure
- Shared component library
- Custom hooks library
- Better TypeScript types

---

## 🏗️ Project Structure

```
task-manager/
├── src/
│   ├── components/          # React components
│   │   ├── TaskCard.tsx     # Individual task card
│   │   ├── FilterBar.tsx    # State filter bar
│   │   ├── DependencyModal.tsx  # Dependency management
│   │   └── DependencyView.tsx   # Graph visualization
│   ├── hooks/
│   │   └── useTasks.ts      # Main task management hook
│   ├── services/
│   │   └── api.ts           # API client with translation layer
│   ├── utils/
│   │   └── dependencyLogic.ts   # Core dependency algorithms
│   ├── types/
│   │   └── task.ts          # TypeScript type definitions
│   ├── App.tsx              # Main application component
│   ├── App.css              # Application styles
│   └── index.css            # Global styles & design system
├── public/                  # Static assets
├── dist/                    # Production build output
├── reset_database.sh        # Utility script to clear all tasks
└── package.json             # Dependencies and scripts
```

---

## 🎨 Design System

The application features a modern **Apple-style design** with:

- **Glassmorphism effects**: Frosted glass backgrounds with backdrop blur
- **Vibrant color palette**: Apple system colors (Blue, Orange, Green, Red)
- **Smooth animations**: Cubic-bezier easing for natural motion
- **SF Pro Display font**: Apple's signature typography
- **Responsive layout**: Works on desktop and tablet
- **Accessibility**: High contrast, keyboard navigation

---

## 🛠️ Technologies Used

- **React 19.2.0** - UI framework
- **TypeScript 5.9.3** - Type safety
- **Vite 7.2.4** - Build tool and dev server
- **Axios 1.13.4** - HTTP client
- **CSS3** - Styling with modern features (backdrop-filter, gradients)

---

## 📝 License

This project is part of a frontend assessment and is for evaluation purposes only.

---

## 👤 Author

**Wan Luqman**

---

## 🙏 Acknowledgments

- Backend API provided as part of the assessment
- Apple Design Guidelines for UI inspiration
- React and TypeScript communities for excellent documentation
# rooftopsolution-taskmanager
