const STORAGE_KEY = 'preferredRole';

export const rolePath = (role) => `/${role}`;

// Where a user goes after login: their only role, their remembered role, or the page to choose one.
export function landingPath(user) {
  if (user.roles.length === 1) return rolePath(user.roles[0]);
  const preferred = localStorage.getItem(STORAGE_KEY);
  return user.roles.includes(preferred) ? rolePath(preferred) : '/login/role';
}

export function rememberRole(role) {
  if (role) localStorage.setItem(STORAGE_KEY, role);
  else localStorage.removeItem(STORAGE_KEY);
}
