// The only roles a person can choose when signing up. Staff are not users: see config/staff.js.
export const SIGNUP_ROLES = ['student', 'instructor', 'client', 'freelancer'];

// What the database accepts. Before staff accounts, some users also had the role "admin". It gives no
// rights any more, and publicUser.js does not send it.
export const ACCOUNT_ROLES = [...SIGNUP_ROLES, 'admin'];
