import { API_BASE_URL, getAuthHeaders } from './apiConfig';

const NOTES_ENDPOINT = `${API_BASE_URL}/notes`;

async function requestNotes(path = '', options = {}) {
  let response;
  try {
    response = await fetch(`${NOTES_ENDPOINT}${path}`, {
      ...options,
      credentials: 'include',
      headers: getAuthHeaders({ Accept: 'application/json', ...options.headers }),
    });
  } catch (error) {
    if (error instanceof TypeError || /failed to fetch|networkerror|load failed/i.test(error.message || '')) {
      throw new Error('Unable to connect to the Sukham backend server. Please try again.');
    }
    throw error;
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    throw new Error(data.message || `Notes request failed (HTTP ${response.status})`);
  }
  return data;
}

function jsonOptions(method, body) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

export async function getNotes(limit) {
  const query = limit ? `?limit=${encodeURIComponent(limit)}` : '';
  const data = await requestNotes(query);
  return data.notes || [];
}

export async function createNote(content, options = {}) {
  const data = await requestNotes('', {
    ...jsonOptions('POST', { content }),
    keepalive: Boolean(options.keepalive),
  });
  return data.note;
}

export async function updateNote(id, content, options = {}) {
  const data = await requestNotes(`/${encodeURIComponent(id)}`, {
    ...jsonOptions('PUT', { content }),
    keepalive: Boolean(options.keepalive),
  });
  return data.note;
}

export async function setNotePinned(id, pinned) {
  const data = await requestNotes(`/${encodeURIComponent(id)}/pin`, jsonOptions('PATCH', { pinned }));
  return data.note;
}

export async function deleteNote(id) {
  return requestNotes(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
