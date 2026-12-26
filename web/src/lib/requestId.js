// A random text for a request that moves money. When the same request arrives twice, the server
// sees the same text and does the work only once. crypto.randomUUID needs https, this does not.
export const newRequestId = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((byte) => byte.toString(16).padStart(2, '0')).join('');
