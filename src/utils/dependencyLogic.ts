import type { Task, TaskState } from "../types/task";

/**
 * Check if a task is blocked by any of its dependencies
 * A task is blocked if ANY of its blockers is NOT in DONE state
 */
export const isTaskBlocked = (task: Task, allTasks: Task[]): boolean => {
    if (task.blockers.length === 0) {
        return false;
    }

    return task.blockers.some(blockerId => {
        const blocker = allTasks.find(t => t.id === blockerId);
        return blocker && blocker.state !== 'DONE';
    });
};

/**
 * Check if a task is actionable (all dependencies are done)
 * A task is actionable if ALL of its blockers are in DONE state
 */
export const isTaskActionable = (task: Task, allTasks: Task[]): boolean => {
    if (task.blockers.length === 0) {
        return true;
    }

    return task.blockers.every(blockerId => {
        const blocker = allTasks.find(t => t.id === blockerId);
        return blocker && blocker.state === 'DONE';
    });
};

/**
 * Get all tasks that depend on this task (recursively)
 */
export const getDownstreamDependents = (taskId: number, allTasks: Task[]): Task[] => {
    const result: Task[] = [];
    const visited = new Set<number>();

    const traverse = (id: number) => {
        if (visited.has(id)) return;
        visited.add(id);

        const task = allTasks.find(t => t.id === id);
        if (!task) return;

        task.dependents.forEach(dependentId => {
            const dependent = allTasks.find(t => t.id === dependentId);
            if (dependent && !visited.has(dependentId)) {
                result.push(dependent);
                traverse(dependentId);
            }
        });
    };

    traverse(taskId);
    return result;
};

/**
 * Detect if adding a blocker would create a circular dependency
 */
export const detectCycle = (taskId: number, blockerId: number, allTasks: Task[]): boolean => {
    // If taskId is in the dependency chain of blockerId, it's a cycle
    const visited = new Set<number>();

    const hasCycle = (currentId: number): boolean => {
        if (currentId === taskId) return true;
        if (visited.has(currentId)) return false;
        visited.add(currentId);

        const current = allTasks.find(t => t.id === currentId);
        if (!current) return false;

        return current.blockers.some(bid => hasCycle(bid));
    };

    return hasCycle(blockerId);
};

/**
 * Validate if a state change is allowed
 * Returns { allowed: boolean, reason?: string }
 */
export const validateStateChange = (
    _task: Task,
    newState: TaskState,
    _allTasks: Task[]
): { allowed: boolean; reason?: string } => {
    // Users cannot manually set BLOCKED state
    if (newState === 'BLOCKED') {
        return {
            allowed: false,
            reason: 'Cannot manually set task to BLOCKED. Tasks are automatically blocked when dependencies are not done.'
        };
    }

    // Allow users to try changing blocked tasks
    // The backend will automatically revert it back to BLOCKED if dependencies are incomplete
    // This allows the user to attempt the change and see the error message

    // Allow all other state changes
    return { allowed: true };
};

/**
 * Get the blocker tasks for a given task
 */
export const getBlockerTasks = (task: Task, allTasks: Task[]): Task[] => {
    return task.blockers
        .map(blockerId => allTasks.find(t => t.id === blockerId))
        .filter((t): t is Task => t !== undefined);
};

/**
 * Get the dependent tasks for a given task
 */
export const getDependentTasks = (task: Task, allTasks: Task[]): Task[] => {
    return task.dependents
        .map(dependentId => allTasks.find(t => t.id === dependentId))
        .filter((t): t is Task => t !== undefined);
};

/**
 * Calculate what state a task SHOULD be in based on its dependencies
 * This is the core logic for automatic state transitions
 */
export const calculateCorrectState = (task: Task, allTasks: Task[]): TaskState => {
    // If task has no blockers, keep its current state (unless it's BLOCKED, which shouldn't happen)
    if (task.blockers.length === 0) {
        return task.state === 'BLOCKED' ? 'TODO' : task.state;
    }

    // Check if any blocker is not DONE
    const hasIncompleteBlocker = task.blockers.some(blockerId => {
        const blocker = allTasks.find(t => t.id === blockerId);
        return blocker && blocker.state !== 'DONE';
    });

    if (hasIncompleteBlocker) {
        // Task should be BLOCKED
        return 'BLOCKED';
    } else {
        // All blockers are DONE - task is actionable
        // If currently BLOCKED, transition to TODO
        if (task.state === 'BLOCKED') {
            return 'TODO';
        }
        // Otherwise keep current state
        return task.state;
    }
};

/**
 * Get all tasks that need state updates based on dependency rules
 * Returns array of { taskId, newState } for tasks that need updating
 */
export const getRequiredStateUpdates = (
    allTasks: Task[]
): Array<{ taskId: number; currentState: TaskState; newState: TaskState }> => {
    const updates: Array<{ taskId: number; currentState: TaskState; newState: TaskState }> = [];

    for (const task of allTasks) {
        const correctState = calculateCorrectState(task, allTasks);
        if (correctState !== task.state) {
            updates.push({
                taskId: task.id,
                currentState: task.state,
                newState: correctState
            });
        }
    }

    return updates;
};

/**
 * Get all tasks affected by a state change (for propagation)
 * Returns all downstream dependents that might need state updates
 */
export const getAffectedTasks = (taskId: number, allTasks: Task[]): Task[] => {
    const affected = new Set<number>();
    const visited = new Set<number>();

    const traverse = (id: number) => {
        if (visited.has(id)) return;
        visited.add(id);

        const task = allTasks.find(t => t.id === id);
        if (!task) return;

        // Add all dependents (tasks that depend on this task)
        task.dependents.forEach(dependentId => {
            affected.add(dependentId);
            traverse(dependentId); // Recursive propagation
        });
    };

    traverse(taskId);

    return Array.from(affected)
        .map(id => allTasks.find(t => t.id === id))
        .filter((t): t is Task => t !== undefined);
};

