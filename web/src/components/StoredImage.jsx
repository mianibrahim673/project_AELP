import { useState } from 'react';
import { fileUrl } from '../lib/api.js';

// An uploaded picture. fallback is shown when there is no picture or when its file is gone.
export default function StoredImage({ url, fallback, ...props }) {
  const [brokenUrl, setBrokenUrl] = useState(null);
  if (!url || url === brokenUrl) return fallback;
  return <img src={fileUrl(url)} onError={() => setBrokenUrl(url)} {...props} />;
}
