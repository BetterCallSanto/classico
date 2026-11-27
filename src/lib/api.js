/**
 * FastAPI Backend API Client
 * Compatible with Vercel deployment and local development.
 */

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  // Add auth token if present
  const sessionStr = localStorage.getItem('classico_fallback_session');
  if (sessionStr) {
    try {
      const parsed = JSON.parse(sessionStr);
      if (parsed?.access_token) {
        headers['Authorization'] = `Bearer ${parsed.access_token}`;
      }
    } catch (e) {}
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    const errorMsg = json?.error?.message || json?.message || `HTTP ${response.status}`;
    throw new Error(errorMsg);
  }

  return json?.data !== undefined ? json.data : json;
}

// --- Subjects & Trainers ---
export const api = {
  // Subjects
  getSubjects: () => request('/subjects'),
  createSubject: (data) => request('/subjects', { method: 'POST', body: JSON.stringify(data) }),
  deleteSubject: (id) => request(`/subjects/${id}`, { method: 'DELETE' }),

  // Trainers
  getTrainers: () => request('/trainers'),
  createTrainer: (data) => request('/trainers', { method: 'POST', body: JSON.stringify(data) }),
  updateTrainer: (id, data) => request(`/trainers/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteTrainer: (id) => request(`/trainers/${id}`, { method: 'DELETE' }),

  // Topics
  getTopics: (subjectId) => {
    const query = subjectId && subjectId !== 'all' ? `?subject_id=${subjectId}` : '';
    return request(`/topics${query}`);
  },
  createTopic: (data) => request('/topics', { method: 'POST', body: JSON.stringify(data) }),
  updateTopic: (id, data) => request(`/topics/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateTopicLearningFlow: (id, points) => request(`/topics/${id}/flow`, { method: 'PATCH', body: JSON.stringify({ points }) }),
  updateTopicCodeSnippets: (id, data) => request(`/topics/${id}/snippets`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteTopic: (id) => request(`/topics/${id}`, { method: 'DELETE' }),
  reorderTopics: (topicsList) => request('/topics/reorder', { method: 'PUT', body: JSON.stringify(topicsList) }),
  toggleVideoLike: (refId, currentLiked) => request(`/video-references/${refId}/like`, { method: 'PATCH', body: JSON.stringify({ current_liked: currentLiked }) }),
  addVideoReference: (data) => request('/video-references', { method: 'POST', body: JSON.stringify(data) }),

  // Auth & Profile
  login: (email, password) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  forgotPassword: (email) => request('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  getMe: () => request('/auth/me'),
  getUserProfile: () => request('/auth/profile'),
  saveUserProfile: (data) => request('/auth/profile', { method: 'POST', body: JSON.stringify(data) }),

  // LearnTrack Journeys
  getJourneys: () => request('/lt/journeys'),
  getJourney: (id) => request(`/lt/journeys/${id}`),
  createJourney: (data) => request('/lt/journeys', { method: 'POST', body: JSON.stringify(data) }),
  updateJourney: (id, data) => request(`/lt/journeys/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteJourney: (id) => request(`/lt/journeys/${id}`, { method: 'DELETE' }),
  getJourneysSummaryMap: () => request('/lt/journeys/summary'),
  resetJourneyRevision: (id) => request(`/lt/journeys/${id}/reset-revision`, { method: 'POST' }),

  // LearnTrack Daily Logs
  getDailyLogs: (journeyId) => request(`/lt/logs?journey_id=${journeyId}`),
  createDailyLog: (data) => request('/lt/logs', { method: 'POST', body: JSON.stringify(data) }),
  updateDailyLog: (id, journeyId, data) => request(`/lt/logs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDailyLog: (id, journeyId) => request(`/lt/logs/${id}${journeyId ? `?journey_id=${journeyId}` : ''}`, { method: 'DELETE' }),
  swapDailyLogs: (logAId, logBId) => request('/lt/logs/swap', { method: 'POST', body: JSON.stringify({ log_a_id: logAId, log_b_id: logBId }) }),
  resetDayRevision: (logId) => request(`/lt/logs/${logId}/reset-revision`, { method: 'POST' }),

  // LearnTrack Notes & Snippets
  createShortNote: (data) => request('/lt/short-notes', { method: 'POST', body: JSON.stringify(data) }),
  updateShortNote: (id, data) => request(`/lt/short-notes/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteShortNote: (id) => request(`/lt/short-notes/${id}`, { method: 'DELETE' }),
  reorderShortNotes: (notes) => request('/lt/short-notes/reorder', { method: 'PUT', body: JSON.stringify(notes) }),

  createCodeSnippet: (data) => request('/lt/code-snippets', { method: 'POST', body: JSON.stringify(data) }),
  updateCodeSnippet: (id, data) => request(`/lt/code-snippets/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteCodeSnippet: (id) => request(`/lt/code-snippets/${id}`, { method: 'DELETE' }),

  // Attachments
  createAttachment: (data) => request('/lt/attachments', { method: 'POST', body: JSON.stringify(data) }),
  deleteAttachment: (id) => request(`/lt/attachments/${id}`, { method: 'DELETE' }),

  // Remote Compiler & AI
  executeCode: (data) => request('/code/execute', { method: 'POST', body: JSON.stringify(data) }),
  chatWithPam: (data) => request('/ai/interview/chat', { method: 'POST', body: JSON.stringify(data) }).then(res => res?.reply || res),
  searchLearnTrackGlobal: (query) => request(`/lt/search?query=${encodeURIComponent(query)}`)
};
