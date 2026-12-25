// Only these values ever leave the server.
export const publicUser = (user) => ({
  id: user.id,
  fullName: user.fullName,
  email: user.email,
  roles: user.roles,
  emailVerified: user.emailVerified,
});
