const API_URL = import.meta.env.VITE_API_URL;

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

// Example: api('/courses', { method: 'POST', body: { title } })
export async function api(path, { method = 'GET', body, headers = {}, signal } = {}) {
  if (!API_URL) {
    throw new ApiError('VITE_API_URL is not set. Copy web/.env.example to web/.env.', 0);
  }

  // For file uploads the browser sets the content type itself.
  const isUpload = body instanceof FormData || body instanceof Blob;
  const hasJson = body !== undefined && !isUpload;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    signal,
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
