# 🧪 Testing Automatic Dependency Logic

## How to Test All 6 Requirements

### **Requirement 1: Blocking vs Actionable**
**Test:** Create tasks with dependencies and verify blocking logic

1. Create **Task A** (no dependencies)
2. Create **Task B** (no dependencies)
3. Add Task A as a blocker for Task B
4. **Expected:** Task B should automatically become BLOCKED
5. **Verify:** Task B badge shows "BLOCKED" in red

---

### **Requirement 2: Automatic Transitions**
**Test:** Verify automatic state transitions

#### Test 2a: BLOCKED → TODO when actionable
1. With Task B blocked by Task A (from above)
2. Mark Task A as DONE
3. **Expected:** Task B should automatically transition to TODO
4. **Verify:** Task B badge changes from BLOCKED to TODO

#### Test 2b: TODO/IN_PROGRESS → BLOCKED when dependency reverts
1. Mark Task B as IN_PROGRESS
2. Revert Task A back to TODO (or any state except DONE)
3. **Expected:** Task B should automatically become BLOCKED again
4. **Verify:** Task B badge changes to BLOCKED

---

### **Requirement 3: User-Driven Transitions**
**Test:** Verify user can only make valid transitions

1. Try to change Task B (while blocked) to IN_PROGRESS
2. **Expected:** Error message: "Cannot change state of a blocked task"
3. Complete Task A (mark as DONE)
4. Now change Task B between TODO, IN_PROGRESS, DONE
5. **Expected:** All transitions work smoothly

---

### **Requirement 4: Recursive Propagation**
**Test:** Verify changes propagate through dependency chains

1. Create **Task C** that depends on Task B
2. **Expected:** Task C should be BLOCKED (because B is not DONE)
3. Mark Task A as DONE → Task B becomes TODO
4. Mark Task B as DONE → Task C becomes TODO
5. Revert Task A to TODO
6. **Expected:** Both Task B AND Task C should become BLOCKED (recursive!)

---

### **Requirement 5: Multiple Dependencies**
**Test:** Task with multiple blockers

1. Create **Task D**, **Task E**, **Task F**
2. Make Task F depend on BOTH D and E
3. **Expected:** Task F is BLOCKED
4. Mark Task D as DONE
5. **Expected:** Task F is STILL BLOCKED (E is not done)
6. Mark Task E as DONE
7. **Expected:** Task F becomes TODO (all blockers done)

---

### **Requirement 6: Reasonable Simplification**
**Test:** DONE task reverts to BLOCKED when dependency changes

1. Create Task G (depends on Task H)
2. Mark Task H as DONE → Task G becomes TODO
3. Mark Task G as DONE
4. Revert Task H to TODO
5. **Expected:** Task G (even though DONE) becomes BLOCKED

---

## 🎯 What to Look For

### In the Browser Console:
- `🔄 Auto-syncing X task(s) based on dependency rules...`
- `📢 State change affects X downstream task(s)`
- `🔗 Added dependency: Task X now depends on Task Y`
- `🔓 Removed dependency: Task X no longer depends on Task Y`

### In the UI:
- Task badges change color automatically
- Error messages appear when invalid actions attempted
- Dependency modal shows current blockers
- Tasks update in real-time after any change

---

## ✅ Success Criteria

All 6 requirements are met if:
1. ✅ Tasks automatically become BLOCKED when dependencies added
2. ✅ Tasks automatically transition BLOCKED ↔ TODO based on dependencies
3. ✅ Users cannot manually set BLOCKED or change blocked tasks
4. ✅ State changes propagate recursively through all dependents
5. ✅ Multiple dependencies work correctly (ANY not done = blocked)
6. ✅ DONE tasks revert to BLOCKED when dependencies change

---

## 🚀 Quick Test Scenario

**5-Minute Complete Test:**

1. Create 3 tasks: A, B, C
2. Make B depend on A, C depend on B (chain: A → B → C)
3. All should show correct states (B and C blocked)
4. Mark A as DONE → B becomes TODO
5. Mark B as DONE → C becomes TODO
6. Revert A to TODO → B and C both become BLOCKED (propagation!)
7. Try to change C while blocked → Error message
8. Mark A and B as DONE → C becomes TODO

**If all steps work as expected, ALL 6 REQUIREMENTS ARE MET!** 🎉

