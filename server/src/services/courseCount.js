// How many courses each category has: a Map from category id (text) to number. A category without
// courses is not in it. There are no courses yet, so it is empty. AELP-55 counts them here, and
// the admin page and the check before deleting a category then work without other changes.
export async function countCoursesByCategory() {
  return new Map();
}
