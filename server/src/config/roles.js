// The only roles a person can choose when signing up. Staff roles must never be added here.
export const SIGNUP_ROLES = ['student', 'instructor', 'client', 'freelancer'];

// Every role an account can have. Only scripts/make-admin.js gives the admin role.
export const ACCOUNT_ROLES = [...SIGNUP_ROLES, 'admin'];
