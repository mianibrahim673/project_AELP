import { BookOpen, Briefcase, Code, GraduationCap, ShieldCheck } from 'lucide-react';

// The roles to choose from when signing up, in the order of the design.
// The values must match server/src/config/roles.js.
export const ROLES = [
  {
    value: 'student',
    label: 'Student',
    summary: 'Learn and exchange skills',
    signupTitle: 'Sign up as a student',
    signupText: 'Tell us what you want to learn so we can suggest courses.',
    Icon: GraduationCap,
  },
  {
    value: 'freelancer',
    label: 'Freelancer',
    summary: 'Find projects and get paid',
    signupTitle: 'Sign up as a freelancer',
    signupText: 'Create your account now. You can add your skills and portfolio later.',
    Icon: Code,
  },
  {
    value: 'client',
    label: 'Client',
    summary: 'Hire people for your projects',
    signupTitle: 'Sign up as a client',
    signupText: 'Create your account now. You can add your company details later.',
    Icon: Briefcase,
  },
  {
    value: 'instructor',
    label: 'Instructor',
    summary: 'Create and teach courses',
    signupTitle: 'Sign up as an instructor',
    signupText: 'Create your account now. You can add your qualifications later.',
    Icon: BookOpen,
  },
];

// Every role with a dashboard. Nobody can sign up as an admin.
export const DASHBOARD_ROLES = [
  ...ROLES,
  { value: 'admin', label: 'Admin', summary: 'Manage the platform', Icon: ShieldCheck },
];

export const INTERESTS = [
  'Web development',
  'App development',
  'WordPress',
  'Graphic design',
  'Blockchain',
  'Other',
];
