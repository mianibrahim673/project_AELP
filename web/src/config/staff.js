// The same names as in server/src/config/staff.js.
export const STAFF_ROLES = [
  { value: 'superadmin', label: 'Super admin' },
  { value: 'moderator', label: 'Moderator' },
  { value: 'finance', label: 'Finance officer' },
];
export const staffRoleName = (value) => STAFF_ROLES.find((role) => role.value === value)?.label;

// What a staff member can open. The server says which areas a role has, and checks every request itself.
export const STAFF_AREAS = [
  { value: 'reviews', label: 'Course reviews', summary: 'Check courses before students can find them' },
  { value: 'refunds', label: 'Refunds', summary: 'Decide about refund requests' },
  { value: 'categories', label: 'Categories', summary: 'Keep learning content organized' },
  { value: 'staff', label: 'Staff', summary: 'Everyone who can work on the platform' },
  { value: 'activity', label: 'Activity log', summary: 'Who did what, and when' },
];
export const areaPath = (area) => `/admin/${area}`;
