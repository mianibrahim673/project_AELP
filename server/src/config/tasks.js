// An assignment has only total marks. A project is marked by its criteria and has a pass mark.
export const TASK_KINDS = ['assignment', 'project'];

// The website gets these from the server, so they are only here.
export const TASK_RULES = {
  maxTasks: 50, // in one course
  minInstructions: 20, // characters
  maxInstructions: 5000,
  maxMarks: 1000,
  // Of one project:
  maxCriteria: 10,
  maxCriterion: 100, // characters
};
