export type TaskState = "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";

export interface Task {
    id: number;
    title: string;
    description: string | null;
    due_date: string | null;
    state: TaskState;
    completed_at: string | null;
    createdAt: string;
    updatedAt: string;
    blockers: number[];  // Array of task IDs that block this task
    dependents: number[];  // Array of task IDs that depend on this task
}

export interface CreateTaskDTO {
    title: string;
    description?: string | null;
    due_date?: string | null;
    state?: TaskState;
}


