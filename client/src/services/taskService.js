import { API_BASE_URL, getAuthHeaders } from './apiConfig';

const TASKS_ENDPOINT = `${API_BASE_URL}/tasks`;

/**
 * Helper to safely extract error message from API response
 */
async function extractErrorMessage(response, defaultMsg) {
  try {
    const errorJson = await response.json();
    return errorJson.message || defaultMsg;
  } catch {
    return defaultMsg;
  }
}

/**
 * Helper to detect network/connection errors and format a helpful user message
 */
function formatNetworkError(err) {
  const isNetworkFailure =
    err instanceof TypeError ||
    err?.name === 'TypeError' ||
    err?.message === 'Failed to fetch' ||
    /failed to fetch|networkerror|load failed|econnrefused/i.test(err?.message || '');

  if (isNetworkFailure) {
    return new Error(
      'Unable to connect to the Sukham backend server. Please verify the backend service is running and accessible.'
    );
  }
  return err;
}

/**
 * Fetch all tasks with optional filters and search
 */
export async function getTasks(filters = {}) {
  const params = new URLSearchParams();

  if (filters.status && filters.status !== 'all') {
    params.append('status', filters.status);
  }
  if (filters.priority && filters.priority !== 'all') {
    params.append('priority', filters.priority);
  }
  if (filters.category && filters.category !== 'all') {
    params.append('category', filters.category);
  }
  if (filters.search && filters.search.trim()) {
    params.append('search', filters.search.trim());
  }
  if (filters.sortBy) {
    params.append('sortBy', filters.sortBy);
  }
  if (filters.sortOrder) {
    params.append('sortOrder', filters.sortOrder);
  }

  const queryString = params.toString();
  const url = queryString ? `${TASKS_ENDPOINT}?${queryString}` : TASKS_ENDPOINT;

  try {
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders({
        Accept: 'application/json',
      }),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to fetch tasks (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data.tasks || [];
  } catch (err) {
    throw formatNetworkError(err);
  }
}

/**
 * Fetch a single task by ID
 */
export async function getTaskById(id) {
  if (!id) throw new Error('Task ID is required');

  try {
    const response = await fetch(`${TASKS_ENDPOINT}/${id}`, {
      method: 'GET',
      credentials: 'include',
      headers: getAuthHeaders({
        Accept: 'application/json',
      }),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to fetch task (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data.task;
  } catch (err) {
    throw formatNetworkError(err);
  }
}

/**
 * Create a new task
 */
export async function createTask(task) {
  try {
    const response = await fetch(TASKS_ENDPOINT, {
      method: 'POST',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify(task),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to create task (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data.task;
  } catch (err) {
    throw formatNetworkError(err);
  }
}

/**
 * Toggle task completion (PATCH /api/tasks/:id/complete)
 */
export async function completeTask(id, completed) {
  if (!id) throw new Error('Task ID is required');

  try {
    const response = await fetch(`${TASKS_ENDPOINT}/${id}/complete`, {
      method: 'PATCH',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify({ completed: Boolean(completed) }),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to update completion status (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data.task;
  } catch (err) {
    throw formatNetworkError(err);
  }
}

/**
 * Update an existing task (PUT /api/tasks/:id)
 */
export async function updateTask(id, updates) {
  if (!id) throw new Error('Task ID is required');

  try {
    const response = await fetch(`${TASKS_ENDPOINT}/${id}`, {
      method: 'PUT',
      credentials: 'include',
      headers: getAuthHeaders({
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }),
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to update task (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data.task;
  } catch (err) {
    throw formatNetworkError(err);
  }
}

/**
 * Delete a task (DELETE /api/tasks/:id)
 */
export async function deleteTask(id) {
  if (!id) throw new Error('Task ID is required');

  try {
    const response = await fetch(`${TASKS_ENDPOINT}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeaders({
        Accept: 'application/json',
      }),
    });

    if (!response.ok) {
      const msg = await extractErrorMessage(response, `Failed to delete task (HTTP ${response.status})`);
      throw new Error(msg);
    }

    const data = await response.json();
    return data;
  } catch (err) {
    throw formatNetworkError(err);
  }
}
