import type { ParsedTask } from './gemini';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000';

export interface TaskInstance {
  id: string;
  userId: string;
  title: string;
  scheduled_date: string;
  suggested_time: string | null;
  duration_min: number;
  priority: string;
  category: string;
  status: 'pending' | 'done' | 'skipped' | 'overdue';
  completed_at: string | null;
  created_at: string;
}

export interface UserStats {
  currentStreak: number;
  longestStreak: number;
  tasksScheduled: number;
  tasksCompleted: number;
  completionRate: number;
  averagePerDay: number;
  week: Array<{ day: string; completed: number; pending: number }>;
  topCategories: Array<{ name: string; sessions: number; progress: number }>;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed with status ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export async function createTask(userId: string, parsedTask: ParsedTask): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId, parsedTask }),
  });
  await handleResponse(response);
}

export async function getTasksForDate(userId: string, dateStr: string): Promise<TaskInstance[]> {
  const params = new URLSearchParams({ userId, date: dateStr });
  const response = await fetch(`${API_BASE_URL}/api/tasks?${params.toString()}`);
  return handleResponse<TaskInstance[]>(response);
}

export async function getTasksForRange(userId: string, startDate: string, endDate: string): Promise<TaskInstance[]> {
  const params = new URLSearchParams({ userId, startDate, endDate });
  const response = await fetch(`${API_BASE_URL}/api/tasks/range?${params.toString()}`);
  return handleResponse<TaskInstance[]>(response);
}

export async function markTaskDone(taskId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}/done`, {
    method: 'PATCH',
  });
  await handleResponse(response);
}

export async function updateTask(taskId: string, updates: Partial<TaskInstance>): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  await handleResponse(response);
}

export async function updateStreak(userId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/streaks/${userId}/increment`, {
    method: 'POST',
  });
  await handleResponse(response);
}

export async function getUserStats(userId: string, days = 30): Promise<UserStats> {
  const params = new URLSearchParams({ days: String(days) });
  const response = await fetch(`${API_BASE_URL}/api/stats/${userId}?${params.toString()}`);
  return handleResponse<UserStats>(response);
}
