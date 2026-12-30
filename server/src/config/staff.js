// What each staff role can open. The menu of the website uses the same list, because the server sends it.
export const STAFF_AREAS = {
  superadmin: ['reviews', 'categories', 'refunds', 'staff', 'activity'],
  moderator: ['reviews', 'categories'],
  finance: ['refunds'],
};
export const STAFF_ROLES = Object.keys(STAFF_AREAS);

// The same names are in web/src/config/staff.js.
export const STAFF_ROLE_NAMES = { superadmin: 'Super admin', moderator: 'Moderator', finance: 'Finance officer' };

// invited: has no password yet. off: cannot log in, but the account and its history stay.
export const STAFF_STATUSES = ['invited', 'active', 'off'];
