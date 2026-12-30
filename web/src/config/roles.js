import { BookOpen, Briefcase, Code, GraduationCap } from 'lucide-react';

// The roles to choose from when signing up, in the order of the design.
// The values must match server/src/config/roles.js.
export const ROLES = [
  {
    value: 'student',
    label: 'Student',
    summary: 'Take courses and join live classes',
    signupTitle: 'Sign up as a student',
    signupText: 'Create your account and start with your first course.',
    Icon: GraduationCap,
  },
  {
    value: 'freelancer',
    label: 'Freelancer',
    summary: 'Set up your profile and portfolio. Jobs are coming soon.',
    signupTitle: 'Sign up as a freelancer',
    signupText: 'Create your account now. You can add your skills and portfolio later.',
    Icon: Code,
  },
  {
    value: 'client',
    label: 'Client',
    summary: 'Set up your company profile. Hiring is coming soon.',
    signupTitle: 'Sign up as a client',
    signupText: 'Create your account now. You can add your company details later.',
    Icon: Briefcase,
  },
  {
    value: 'instructor',
    label: 'Instructor',
    summary: 'Create courses and teach live classes',
    signupTitle: 'Sign up as an instructor',
    signupText: 'Create your account now. You can add your qualifications later.',
    Icon: BookOpen,
  },
];

export const INTERESTS = [
  'Web development',
  'App development',
  'WordPress',
  'Graphic design',
  'Blockchain',
  'Other',
];
