// The live website and its API have the same address.
const API_URL = import.meta.env.PROD ? '/api' : import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(message, status, fields, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    // Messages per form field, for example { email: 'Enter a valid email address' }
    this.fields = fields;
    // A fixed name to check in code, for example EMAIL_NOT_VERIFIED
    this.code = code;
  }
}

// The text to show the user. Other errors mean that the server could not be reached.
export function errorMessage(error) {
  return error instanceof ApiError ? error.message : 'Could not reach the server. Please try again.';
}

// The address of an uploaded file, for example from photoUrl.
export const fileUrl = (url) => (url.startsWith('/') ? `${API_URL}${url}` : url);

// Whether an uploaded file is still on the server.
export async function fileState(url) {
  try {
    const { ok, status } = await fetch(url, { method: 'HEAD', credentials: 'include' });
    if (ok) return 'there';
    return status === 404 ? 'gone' : 'unknown';
  } catch {
    return 'unknown';
  }
}

// Sends one large file. fetch cannot tell how much was sent, so this uses the older XMLHttpRequest.
// onProgress gets a number from 0 to 1. signal stops the upload.
export function uploadFile(path, file, { method = 'POST', onProgress, signal }) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(method, `${API_URL}${path}`);
    request.withCredentials = true; // sends the login cookie
    request.responseType = 'json';
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    request.upload.onprogress = ({ loaded, total }) => onProgress(loaded / total);
    request.onload = () => {
      const { status, response } = request;
      if (status >= 200 && status < 300) resolve(response);
      else reject(new ApiError(response?.message || 'Request failed', status, response?.fields, response?.code));
    };
    request.onerror = () => reject(new Error('Network error'));
    request.onabort = () => reject(new Error('Stopped'));
    signal.addEventListener('abort', () => request.abort());
    request.send(file);
  });
}

// Example: api('/courses', { method: 'POST', body: { title } })
export async function api(path, { method = 'GET', body, headers = {}, signal, keepalive } = {}) {
  if (!API_URL) {
    throw new ApiError('VITE_API_URL is not set. Copy web/.env.example to web/.env.', 0);
  }

  // For file uploads the browser sets the content type itself.
  const isUpload = body instanceof FormData || body instanceof Blob;
  const hasJson = body !== undefined && !isUpload;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    signal,
    keepalive, // true: the browser also sends it when the page closes
    credentials: 'include', // sends the login cookie
    headers: { ...(hasJson && { 'Content-Type': 'application/json' }), ...headers },
    body: hasJson ? JSON.stringify(body) : body,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(data?.message || 'Request failed', response.status, data?.fields, data?.code);
  }

  return data;
}
