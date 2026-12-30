// Used only in production. See app.js.

// Caddy is the only proxy between a visitor and this server. It runs beside it in the private network of
// Docker, and it writes the address of the visitor in X-Forwarded-For. It drops what a visitor wrote
// there, so nobody can get around the login limits with a false address. See deploy/Caddyfile.
export const TRUSTED_PROXIES = ['loopback', 'linklocal', 'uniquelocal'];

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
