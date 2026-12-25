// Reads a part of an open file, or returns null when the file does not have all of it.
export async function readPart(handle, start, length) {
  if (start < 0) return null;
  const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, start);
  return bytesRead === length ? buffer : null;
}
