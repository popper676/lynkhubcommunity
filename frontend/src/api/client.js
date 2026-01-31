/**
 * API client for Django and Spring Boot endpoints
 */

const DJANGO_URL = import.meta.env.VITE_DJANGO_URL || 'http://localhost:8000/api';
const DJANGO_BASE = DJANGO_URL.replace(/\/api\/?$/, '') || 'http://localhost:8000';
const MARKETPLACE_URL = import.meta.env.VITE_MARKETPLACE_URL || 'http://localhost:8082/api';

/** Resolve media URL to absolute (images are served by Django, not Vite) */
export function resolveMediaUrl(url) {
  if (!url) return url;
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const path = url.startsWith('/') ? url : `/${url}`;
  return `${DJANGO_BASE}${path}`;
}

function getAuthHeaders() {
  const token = localStorage.getItem('access_token');
  return {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

export const authApi = {
  register: (data) =>
    fetch(`${DJANGO_URL}/auth/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: (data.email || '').trim(),
        password: data.password || '',
        full_name: (data.full_name || '').trim(),
        role: data.role || 'MEMBER',
      }),
    }).then(async (r) => {
      const body = await r.json();
      if (!r.ok) {
        const msg = body.email?.[0] || body.password?.[0] || body.detail || body.error || JSON.stringify(body);
        return Promise.reject(new Error(typeof msg === 'string' ? msg : 'Registration failed'));
      }
      return body;
    }),

  login: (email, password) =>
    fetch(`${DJANGO_URL}/auth/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),  // backend uses email as USERNAME_FIELD
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  me: () =>
    fetch(`${DJANGO_URL}/auth/me/`, {
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('Unauthorized')))),

  switchToCreator: () =>
    fetch(`${DJANGO_URL}/auth/switch-to-creator/`, {
      method: 'POST',
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  verifyCreatorSubscription: (transactionId) =>
    fetch(`${DJANGO_URL}/auth/verify-creator-subscription/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ transaction_id: transactionId }),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  refreshToken: (refresh) =>
    fetch(`${DJANGO_URL}/auth/token/refresh/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('Token refresh failed')))),
};

export const dashboardApi = {
  get: () =>
    fetch(`${DJANGO_URL}/creator-dashboard/`, { headers: getAuthHeaders() }).then((r) => {
      if (r.status === 403) return Promise.reject({ error: 'Creator role required', status: 403 });
      return r.ok ? r.json() : r.json().then((e) => Promise.reject(e));
    }),
};

export const communityApi = {
  create: (data) =>
    fetch(`${DJANGO_URL}/communities/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  list: (params) => {
    const q = new URLSearchParams(params || {}).toString();
    const url = q ? `${DJANGO_URL}/communities/?${q}` : `${DJANGO_URL}/communities/`;
    return fetch(url, { headers: getAuthHeaders() }).then((r) => {
      if (!r.ok) return [];
      return r.json();
    }).then((data) => Array.isArray(data) ? data : data?.results || []);
  },
  myCommunities: () =>
    communityApi.list({ mine: '1' }),
  get: (slug) =>
    fetch(`${DJANGO_URL}/communities/${slug}/`, { headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : Promise.reject(new Error('Not found'))
    ),
  join: (slug, transactionId) =>
    fetch(`${DJANGO_URL}/communities/${slug}/join/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(transactionId ? { transaction_id: transactionId } : {}),
    }).then(async (r) => {
      const j = await r.json();
      if (r.ok) return j;
      if (r.status === 402) return j; // payment_required - return body for caller
      return Promise.reject(j);
    }),
  isMember: (slug) =>
    fetch(`${DJANGO_URL}/communities/${slug}/is_member/`, { headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : Promise.reject(new Error('Not a member'))
    ),
  channels: (slug) =>
    fetch(`${DJANGO_URL}/communities/${slug}/channels/`, { headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : r.json().then((e) => Promise.reject(e))
    ),
  members: (slug) =>
    fetch(`${DJANGO_URL}/communities/${slug}/members/`, { headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : r.json().then((e) => Promise.reject(e))
    ),
  channelMessages: (slug, channelId, limit = 50, offset = 0) =>
    fetch(`${DJANGO_URL}/communities/${slug}/channels/${channelId}/messages/?limit=${limit}&offset=${offset}`, {
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),
  sendMessage: (slug, channelId, content) =>
    fetch(`${DJANGO_URL}/communities/${slug}/channels/${channelId}/messages/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ content }),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),
};

export const postApi = {
  feed: (limit = 50, offset = 0) =>
    fetch(`${DJANGO_URL}/posts/feed/?limit=${limit}&offset=${offset}`, {
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : { results: [], total: 0 })),
  create: (data) =>
    fetch(`${DJANGO_URL}/posts/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),
  like: (postId) => {
    if (postId == null) return Promise.reject(new Error('Post ID required'));
    return fetch(`${DJANGO_URL}/posts/${postId}/like/`, { method: 'POST', headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : r.json().then((e) => Promise.reject(e))
    );
  },
  unlike: (postId) => {
    if (postId == null) return Promise.reject(new Error('Post ID required'));
    return fetch(`${DJANGO_URL}/posts/${postId}/unlike/`, { method: 'POST', headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : r.json().then((e) => Promise.reject(e))
    );
  },
  comment: (postId, content) => {
    if (postId == null) return Promise.reject(new Error('Post ID required'));
    return fetch(`${DJANGO_URL}/posts/${postId}/comment/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ content }),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))));
  },
  getComments: (postId) => {
    if (postId == null) return Promise.reject(new Error('Post ID required'));
    return fetch(`${DJANGO_URL}/posts/${postId}/comments/`, {
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))));
  },
  addMedia: (postId, file, mediaType = 'IMAGE') => {
    const pid = postId != null ? String(postId) : null;
    if (!pid) return Promise.reject(new Error('Post ID is required for media upload'));
    const fd = new FormData();
    fd.append('file', file);
    fd.append('media_type', mediaType);
    const token = localStorage.getItem('access_token');
    return fetch(`${DJANGO_URL}/posts/${pid}/add_media/`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))));
  },
};

export const searchApi = {
  search: (q, filter = 'all') =>
    fetch(`${DJANGO_URL}/search/?q=${encodeURIComponent(q)}&filter=${filter}`, {
      headers: getAuthHeaders(),
    }).then((r) => r.json()),
};

export const walletApi = {
  get: (userId) =>
    fetch(`${MARKETPLACE_URL}/wallets/${userId}`, {
      headers: getAuthHeaders(),
    }).then((r) => (r.ok ? r.json() : { balance: 0, totalEarnings: 0 })),
};

export const purchaseApi = {
  buyCourse: (data) =>
    fetch(`${MARKETPLACE_URL}/purchases/course`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  subscribeCreator: (data) =>
    fetch(`${MARKETPLACE_URL}/purchases/creator-subscription`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  joinCommunity: (data) =>
    fetch(`${MARKETPLACE_URL}/purchases/community-entry`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),
};

export const courseApi = {
  create: (data) =>
    fetch(`${DJANGO_URL}/courses/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  list: (params) => {
    const q = params && Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
    return fetch(`${DJANGO_URL}/courses/${q}`, { headers: getAuthHeaders() }).then((r) => r.json());
  },
  myCourses: (userId) =>
    courseApi.list(userId ? { creator: userId } : {}),
  get: (id) => fetch(`${DJANGO_URL}/courses/${id}/`, { headers: getAuthHeaders() }).then((r) => (r.ok ? r.json() : Promise.reject())),
  addModule: (courseId, title) =>
    fetch(`${DJANGO_URL}/courses/${courseId}/modules/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ title }),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  addLesson: (courseId, moduleId, title) =>
    fetch(`${DJANGO_URL}/courses/${courseId}/modules/${moduleId}/lessons/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ title }),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  addLessonVideo: (courseId, moduleId, lessonId, data) =>
    fetch(`${DJANGO_URL}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/videos/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),

  addLessonDocument: (courseId, moduleId, lessonId, file, title) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('title', title);
    const token = localStorage.getItem('access_token');
    return fetch(`${DJANGO_URL}/courses/${courseId}/modules/${moduleId}/lessons/${lessonId}/documents/`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: fd,
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))));
  },

  enroll: (id, transactionId) => {
    const payload = transactionId != null && transactionId !== ''
      ? { transaction_id: transactionId }
      : {};
    return fetch(`${DJANGO_URL}/courses/${id}/enroll/`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e))));
  },
};

export const skillBadgesApi = {
  get: (userId) =>
    fetch(`${DJANGO_URL}/auth/users/${userId}/skill-badges/`, { headers: getAuthHeaders() }).then((r) =>
      r.ok ? r.json() : { skill_badges: [] }
    ),
};

export const jobsApi = {
  list: () => fetch(`${MARKETPLACE_URL}/jobs`, { headers: getAuthHeaders() }).then((r) => r.json()),
  apply: (jobId, data) =>
    fetch(`${MARKETPLACE_URL}/jobs/${jobId}/apply`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    }).then((r) => (r.ok ? r.json() : r.json().then((e) => Promise.reject(e)))),
};

export const challengesApi = {
  list: () => fetch(`${DJANGO_URL}/challenges/`, { headers: getAuthHeaders() }).then((r) => r.json()),
};

export const projectsApi = {
  list: () => fetch(`${MARKETPLACE_URL}/projects`, { headers: getAuthHeaders() }).then((r) => r.json()),
};
