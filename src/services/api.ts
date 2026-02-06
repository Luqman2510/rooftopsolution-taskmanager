import type { Task, CreateTaskDTO, TaskState } from "../types/task.ts";
import axios from "axios";

const API_BASE_URL = "http://localhost:8000";

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    }
});

/**
 * Translation layer: Backend uses "BACKLOG", Frontend uses "BLOCKED"
 * Convert backend state to frontend state
 */
const backendToFrontend = (state: string): TaskState => {
    if (state === "BACKLOG") return "BLOCKED";
    return state as TaskState;
};

/**
 * Convert frontend state to backend state
 */
const frontendToBackend = (state: TaskState): string => {
    if (state === "BLOCKED") return "BACKLOG";
    return state;
};

/**
 * Convert a task from backend format to frontend format
 */
const convertTaskFromBackend = (task: any): Task => {
    return {
        ...task,
        state: backendToFrontend(task.state)
    };
};


export const TaskAPI = {
    getAllTasks: async (): Promise<Task[]> => {
        const response  = await api.get<any[]>("/tasks");
        // Convert all tasks from backend format (BACKLOG) to frontend format (BLOCKED)
        return response.data.map(convertTaskFromBackend);
    },


    createTask: async (task: CreateTaskDTO): Promise<Task> => {
        const response = await api.post<any>("/tasks", task);
        return convertTaskFromBackend(response.data);
    },

    updateTask: async (task_id: number, updates: Partial<CreateTaskDTO>): Promise<Task> => {
        const response = await api.patch<any>(`/tasks/${task_id}`, updates);
        return convertTaskFromBackend(response.data);
    },

    updateTaskState: async (task_id: number, state:TaskState): Promise<Task> => {
        // Convert frontend state (BLOCKED) to backend state (BACKLOG)
        const backendState = frontendToBackend(state);
        const response = await api.post<any>(`/tasks/${task_id}/state/${backendState}`);
        return convertTaskFromBackend(response.data);
    },

    addBlocker: async (task_id: number, blocker_id:number): Promise<Task> => {
        const response = await api.post<any>(`/dependencies/${task_id}/blockers/${blocker_id}`);
        return convertTaskFromBackend(response.data);
    },

    removeBlocker: async (task_id:number, blocker_id:number): Promise<void> => {
        await api .delete<any>(`/dependencies/${task_id}/blockers/${blocker_id}`);
    },

    deleteTask: async (task_id:number): Promise<void> => {
        await api.delete(`/tasks/${task_id}`);
    },
};



