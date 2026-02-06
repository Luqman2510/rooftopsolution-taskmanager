import { useState, useEffect, useRef } from "react";
import type { Task, CreateTaskDTO, TaskState } from "../types/task.ts";
import { TaskAPI } from "../services/api.ts";
import { detectCycle, getRequiredStateUpdates, getAffectedTasks } from "../utils/dependencyLogic.ts";

export const useTasks = () => {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const isSyncing = useRef(false); // Prevent infinite loops during sync

    /**
     * Synchronize task states based on dependency rules
     * This implements automatic state transitions and propagation
     */
    const syncTaskStates = async (currentTasks: Task[], depth = 0) => {
        // Prevent re-entrant calls
        if (isSyncing.current) return currentTasks;

        // Prevent infinite loops - max 10 iterations
        if (depth >= 10) {
            console.warn('⚠️ Max sync depth reached. Stopping to prevent infinite loop.');
            return currentTasks;
        }

        try {
            isSyncing.current = true;

            // Get all tasks that need state updates
            const updates = getRequiredStateUpdates(currentTasks);

            if (updates.length === 0) {
                return currentTasks; // No updates needed
            }

            if (depth === 0) {
                console.log(`🔄 Auto-syncing ${updates.length} task(s) based on dependency rules...`);
                updates.forEach(({ taskId, currentState, newState }) => {
                    console.log(`   Task #${taskId}: ${currentState} → ${newState}`);
                });
            } else {
                console.log(`🔄 Propagating ${updates.length} more update(s)... (depth: ${depth})`);
            }

            // Apply all updates to the backend
            const updatePromises = updates.map(({ taskId, newState }) =>
                TaskAPI.updateTaskState(taskId, newState)
                    .then(() => ({ taskId, newState, success: true }))
                    .catch((err) => {
                        console.error(`Failed to update task ${taskId}:`, err);
                        return { taskId, newState, success: false };
                    })
            );

            await Promise.all(updatePromises);

            // Fetch fresh data from backend
            const freshTasks = await TaskAPI.getAllTasks();

            // Reset the flag before recursive call
            isSyncing.current = false;

            // Check if we need another round of updates (recursive propagation)
            const moreUpdates = getRequiredStateUpdates(freshTasks);
            if (moreUpdates.length > 0) {
                // Recursively sync (logging happens at the start of next iteration)
                return await syncTaskStates(freshTasks, depth + 1);
            }

            return freshTasks;
        } finally {
            isSyncing.current = false;
        }
    };

    const fetchTasks = async () => {
        try {
            setLoading(true);
            const data = await TaskAPI.getAllTasks();

            // Automatically sync states after fetching
            const syncedData = await syncTaskStates(data);
            setTasks(syncedData);
            setError(null);

        } catch (err) {
            setError('Failed to fetch tasks.');
            console.error(err);
        }finally {
            setLoading(false);
        }
    };

    const createTask = async (taskData: CreateTaskDTO) => {
        try {
            const newTask = await TaskAPI.createTask(taskData);
            setTasks([...tasks, newTask]);
            return newTask;
        } catch (err) {
            setError('Failed to create task.');
            console.error(err);
        }
    };

    const updateTask = async (task_id: number, updates: Partial<CreateTaskDTO>) => {
        try {
            await TaskAPI.updateTask(task_id, updates);
            await fetchTasks(); // Refresh to get updated data
        } catch (err) {
            setError('Failed to update task.');
            console.error(err);
        }
    };

    const updateTaskState = async (task_id: number, state: TaskState) => {
        try{
            // Find the task
            const task = tasks.find(t => t.id === task_id);
            if (!task) {
                setError('Task not found.');
                return;
            }

            // Only validate that users cannot manually set BLOCKED
            if (state === 'BLOCKED') {
                setError('Cannot manually set task to BLOCKED. Tasks are automatically blocked when dependencies are not done.');
                return;
            }

            // Allow the state change attempt - backend will handle validation
            // If the task has incomplete dependencies, backend will keep it BLOCKED
            const updatedTask = await TaskAPI.updateTaskState(task_id, state);

            console.log('🔍 State change attempt:', {
                requestedState: state,
                returnedState: updatedTask.state,
                taskId: task_id
            });

            // Check if the backend kept it as BLOCKED (rejected the state change)
            // This happens when the task has incomplete dependencies
            if (updatedTask.state === 'BLOCKED') {
                console.log('❌ Backend rejected state change - task is still BLOCKED');
                setError('Cannot change state of a blocked task. Complete its dependencies first.');
                // Don't call fetchTasks() here because it will clear the error!
                // Just update the tasks array with the returned task
                setTasks(tasks.map(t => t.id === task_id ? updatedTask : t));
                return;
            }

            // Get affected tasks for propagation
            const affectedTasks = getAffectedTasks(task_id, tasks);
            console.log(`📢 State change affects ${affectedTasks.length} downstream task(s)`);

            // Refresh and sync all tasks (this will handle propagation)
            await fetchTasks();

            // Clear any previous errors
            setError(null);
        } catch (err: any) {
            // Handle backend errors
            const errorMessage = err.response?.data?.detail || 'Failed to update task state.';
            setError(errorMessage);
            console.error(err);

            // Refresh tasks to show the correct state from backend
            await fetchTasks();
        }
    };

    const addDependency = async (task_id: number, blocker_id: number) => {
        try{
            // Check for circular dependency
            if (detectCycle(task_id, blocker_id, tasks)) {
                setError('Cannot add dependency: This would create a circular dependency!');
                return;
            }

            // Check if trying to add itself as blocker
            if (task_id === blocker_id) {
                setError('Cannot add a task as a blocker of itself!');
                return;
            }

            await TaskAPI.addBlocker(task_id, blocker_id);

            console.log(`🔗 Added dependency: Task ${task_id} now depends on Task ${blocker_id}`);

            // Refresh and sync (this will auto-block the task if needed)
            await fetchTasks();
            setError(null);
        } catch (err: any) {
            const errorMessage = err.response?.data?.detail || 'Failed to add dependency.';
            setError(errorMessage);
            console.error(err);
        }
    };

    const removeDependency = async (task_id: number, blocker_id: number) => {
        try{
            await TaskAPI.removeBlocker(task_id, blocker_id);

            console.log(`🔓 Removed dependency: Task ${task_id} no longer depends on Task ${blocker_id}`);

            // Refresh and sync (this might unblock the task)
            await fetchTasks();
            setError(null);
        } catch (err: any) {
            const errorMessage = err.response?.data?.detail || 'Failed to remove dependency.';
            setError(errorMessage);
            console.error(err);
        }
    };

    const deleteTask = async (task_id: number) => {
        try{
            await TaskAPI.deleteTask(task_id);
            setTasks(tasks.filter(task => task.id !== task_id));
        } catch (err) {
            setError('Failed to delete task.');
            console.error(err);
        }
        
    };

    const clearError = () => {
        setError(null);
    };

    useEffect(() => {
        fetchTasks();
    }, []);

    return {
        tasks,
        loading,
        error,
        createTask,
        updateTask,
        updateTaskState,
        addDependency,
        removeDependency,
        deleteTask,
        clearError,
    }
}