import { SIGNUP_ROLES } from '../config/roles.js';

// Only these values ever leave the server.
export const publicUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  roles: user.roles.filter((role) => SIGNUP_ROLES.includes(role)),
  emailVerified: user.emailVerified,
});
