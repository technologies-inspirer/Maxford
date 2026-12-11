// The browser's side of the backend API (backend/src/app.js). The session lives in an HttpOnly cookie the page
// cannot read; changes send the session's CSRF token in a header.
let csrfToken = '';
export const setCsrfToken = token => { csrfToken = token || ''; };

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || (status === 0 ? 'The server could not be reached. Check the connection and try again.' : `Request failed (${status}).`));
    this.status = status;
    this.code = body?.error?.code || '';
    this.fields = body?.error?.fields || {};
  }
}

// Listeners told when the server says the session ended (signed out elsewhere, disabled, expired).
const sessionListeners = new Set();
export const onSessionLost = listener => { sessionListeners.add(listener); return () => sessionListeners.delete(listener); };

export async function api(path, { method = 'GET', json, body, headers = {}, signal } = {}) {
  const all = { Accept: 'application/json', ...headers };
  if (method !== 'GET' && csrfToken) all['X-CSRF-Token'] = csrfToken;
  if (json !== undefined) { all['Content-Type'] = 'application/json'; body = JSON.stringify(json); }
  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers: all, body, credentials: 'same-origin', signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0);
  }
  const type = response.headers.get('content-type') || '';
  const data = type.includes('application/json') ? await response.json().catch(() => null) : response;
  if (!response.ok) {
    const error = new ApiError(response.status, data);
    if (response.status === 401 || ['ACCOUNT_DISABLED', 'ACCOUNT_EXPIRED'].includes(error.code)) {
      if (!path.startsWith('/auth/login')) sessionListeners.forEach(listener => listener(error));
    }
    throw error;
  }
  return data;
}

export const get = (path, options) => api(path, options);
export const post = (path, json, options) => api(path, { ...options, method: 'POST', json });
export const put = (path, json, options) => api(path, { ...options, method: 'PUT', json });
export const del = (path, options) => api(path, { ...options, method: 'DELETE' });

// Uploads a file's bytes (a page picture, cover, logo or recording) with upload progress.
export function upload(path, file, { method = 'POST', onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, `/api${path}`);
    request.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    request.setRequestHeader('Accept', 'application/json');
    if (csrfToken) request.setRequestHeader('X-CSRF-Token', csrfToken);
    request.upload.onprogress = event => { if (event.lengthComputable) onProgress?.(event.loaded / event.total); };
    request.onload = () => {
      let data = null;
      try { data = JSON.parse(request.responseText); } catch { /* not JSON */ }
      if (request.status >= 200 && request.status < 300) resolve(data);
      else reject(new ApiError(request.status, data));
    };
    request.onerror = () => reject(new ApiError(0));
    request.onabort = () => reject(Object.assign(new Error('Upload cancelled.'), { name: 'AbortError' }));
    signal?.addEventListener('abort', () => request.abort(), { once: true });
    request.send(file);
  });
}

// Saves a file the API sends (the schools CSV).
export async function download(path, filename) {
  const response = await api(path);
  const url = URL.createObjectURL(await response.blob());
  const anchor = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// datetime-local text for an ISO time, in this device's time, and back (with the offset the API needs).
export function toLocalInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  const pad = value => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export const timezoneOffsetOf = localValue => localValue ? new Date(localValue).getTimezoneOffset() : new Date().getTimezoneOffset();
