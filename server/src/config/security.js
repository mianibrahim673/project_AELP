// Used only in production. See app.js.

// The proxies between a visitor and this server on Render: Render's own network and Cloudflare.
// Each one adds the address that it got the request from at the end of X-Forwarded-For. Express
// reads that list from the end and takes the first address that is not a trusted proxy. So a
// visitor who writes a false address at the start of the list changes nothing.
// Cloudflare's addresses are from https://www.cloudflare.com/ips
export const TRUSTED_PROXIES = [
  'loopback',
  'linklocal',
  'uniquelocal',
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

// What a page may load. Everything comes from this site, except the two fonts from Google.
export const SECURITY_HEADERS = {
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      // blob: a chosen picture is shown before it is uploaded.
      imgSrc: ["'self'", 'data:', 'blob:'],
    },
  },
};
