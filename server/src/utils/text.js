// Anything that is not text becomes empty, so objects can never reach a database query.
export const text = (value) => (typeof value === 'string' ? value.trim() : '');

// The name is shared by every role, so sign-up and all profiles use the same rule.
export function nameProblem(fullName) {
  return fullName.length < 2 || fullName.length > 80 ? 'Enter your full name' : null;
}
