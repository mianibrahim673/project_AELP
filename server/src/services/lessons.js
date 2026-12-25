// The one place that counts the lessons of a course. Lessons do not exist yet, so it is always 0.
// AELP-57 fills in count, which already gets the id of the course. It is in an object so that the
// tests can replace it.
export const lessons = {
  async count() {
    return 0;
  },
};
