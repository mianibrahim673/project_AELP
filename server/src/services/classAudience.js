// Who a live class is for: everyone in the course, or one group of it. Every page, link, reminder and
// list of a class uses these, so they always agree.

// The search for the enrollments of the students that the class is for.
export const audienceOf = ({ course, group }) => ({ course, ...(group && { group }) });

export const isFor = (liveClass, enrollment) => !liveClass.group || liveClass.group.equals(enrollment.group);

// The search for the classes of one enrolled student. Classes from before there were groups have no
// group at all, and null finds them too.
export const classesFor = ({ course, group }) => ({ course, group: { $in: [null, group ?? null] } });
