import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ROLES } from './config/roles.js';
import { StaffProvider } from './context/StaffContext.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import RoleLayout from './layouts/RoleLayout.jsx';
import StaffLayout from './layouts/StaffLayout.jsx';
import { rolePath } from './lib/landing.js';
import AdminActivity from './pages/AdminActivity.jsx';
import AdminCategories from './pages/AdminCategories.jsx';
import AdminHome from './pages/AdminHome.jsx';
import AdminRefund from './pages/AdminRefund.jsx';
import AdminRefunds from './pages/AdminRefunds.jsx';
import AdminReview from './pages/AdminReview.jsx';
import AdminReviews from './pages/AdminReviews.jsx';
import AdminStaff from './pages/AdminStaff.jsx';
import ChooseRole from './pages/ChooseRole.jsx';
import ClientProfile from './pages/ClientProfile.jsx';
import Courses from './pages/Courses.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Course from './pages/Course.jsx';
import CourseEditor from './pages/CourseEditor.jsx';
import CourseLessons from './pages/CourseLessons.jsx';
import CoursePrice from './pages/CoursePrice.jsx';
import CourseResources from './pages/CourseResources.jsx';
import Freelance from './pages/Freelance.jsx';
import FreelancerProfile from './pages/FreelancerProfile.jsx';
import Home from './pages/Home.jsx';
import InstructorAttendance from './pages/InstructorAttendance.jsx';
import InstructorClass from './pages/InstructorClass.jsx';
import InstructorCourses from './pages/InstructorCourses.jsx';
import InstructorEarnings from './pages/InstructorEarnings.jsx';
import InstructorGroups from './pages/InstructorGroups.jsx';
import InstructorLiveClasses from './pages/InstructorLiveClasses.jsx';
import InstructorProfile from './pages/InstructorProfile.jsx';
import InstructorQuizzes from './pages/InstructorQuizzes.jsx';
import InstructorRecordings from './pages/InstructorRecordings.jsx';
import InstructorRecords from './pages/InstructorRecords.jsx';
import InstructorStudents from './pages/InstructorStudents.jsx';
import InstructorTasks from './pages/InstructorTasks.jsx';
import InstructorWithdraw from './pages/InstructorWithdraw.jsx';
import LearnCourse from './pages/LearnCourse.jsx';
import LearnFiles from './pages/LearnFiles.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import QuizEditor from './pages/QuizEditor.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import RoleHome from './pages/RoleHome.jsx';
import SignupForm from './pages/SignupForm.jsx';
import SignupRole from './pages/SignupRole.jsx';
import StaffForgotPassword from './pages/StaffForgotPassword.jsx';
import StaffLogin from './pages/StaffLogin.jsx';
import StaffSetPassword from './pages/StaffSetPassword.jsx';
import StudentAddMoney from './pages/StudentAddMoney.jsx';
import StudentCheckout from './pages/StudentCheckout.jsx';
import StudentClass from './pages/StudentClass.jsx';
import StudentCourse from './pages/StudentCourse.jsx';
import StudentCourses from './pages/StudentCourses.jsx';
import StudentLearning from './pages/StudentLearning.jsx';
import StudentNotifications from './pages/StudentNotifications.jsx';
import StudentProfile from './pages/StudentProfile.jsx';
import StudentQuiz from './pages/StudentQuiz.jsx';
import StudentQuizResult from './pages/StudentQuizResult.jsx';
import StudentReceipt from './pages/StudentReceipt.jsx';
import StudentRefund from './pages/StudentRefund.jsx';
import StudentTask from './pages/StudentTask.jsx';
import StudentTransactions from './pages/StudentTransactions.jsx';
import StudentWallet from './pages/StudentWallet.jsx';
import StudentWishlist from './pages/StudentWishlist.jsx';
import TaskEditor from './pages/TaskEditor.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';

const CompletedLearning = () => <StudentLearning completed />;

// The pages of each dashboard after Home. RoleLayout.jsx has their links in the sidebar.
const ROLE_PAGES = {
  student: [
    { path: 'courses', Page: StudentCourses },
    { path: 'courses/:id', Page: StudentCourse },
    { path: 'courses/:id/checkout', Page: StudentCheckout },
    { path: 'courses/:id/receipt', Page: StudentReceipt },
    { path: 'courses/:id/refund', Page: StudentRefund },
    { path: 'learning', Page: StudentLearning },
    { path: 'learning/completed', Page: CompletedLearning },
    { path: 'learning/wishlist', Page: StudentWishlist },
    { path: 'classes/:id', Page: StudentClass },
    { path: 'quizzes/:id', Page: StudentQuiz },
    { path: 'assignments/:id', Page: StudentTask },
    { path: 'quiz-results/:id', Page: StudentQuizResult },
    { path: 'learning/:id/files', Page: LearnFiles },
    { path: 'learning/:id/:lessonId?', Page: LearnCourse },
    { path: 'notifications', Page: StudentNotifications },
    { path: 'wallet', Page: StudentWallet },
    { path: 'wallet/add', Page: StudentAddMoney },
    { path: 'wallet/transactions', Page: StudentTransactions },
    { path: 'settings', Page: StudentProfile },
  ],
  freelancer: [{ path: 'settings/:tab?', Page: FreelancerProfile }],
  client: [{ path: 'settings', Page: ClientProfile }],
  instructor: [
    { path: 'courses', Page: InstructorCourses },
    { path: 'courses/:id', Page: CourseEditor },
    { path: 'courses/:id/students', Page: InstructorStudents },
    { path: 'courses/:id/groups', Page: InstructorGroups },
    { path: 'courses/:id/lessons', Page: CourseLessons },
    { path: 'courses/:id/resources', Page: CourseResources },
    { path: 'courses/:id/price', Page: CoursePrice },
    { path: 'live-classes/recordings', Page: InstructorRecordings },
    { path: 'live-classes/:id/attendance', Page: InstructorAttendance },
    { path: 'live-classes/:id', Page: InstructorClass },
    { path: 'live-classes', Page: InstructorLiveClasses },
    { path: 'quizzes', Page: InstructorQuizzes },
    { path: 'quizzes/:id', Page: QuizEditor },
    { path: 'assignments', Page: InstructorTasks },
    { path: 'assignments/:id', Page: TaskEditor },
    { path: 'earnings', Page: InstructorEarnings },
    { path: 'earnings/withdraw', Page: InstructorWithdraw },
    { path: 'earnings/history', Page: InstructorRecords },
    { path: 'settings/:tab?', Page: InstructorProfile },
  ],
};

// The pages of staff. StaffLayout.jsx shows only those that the role can open.
const STAFF_PAGES = [
  { path: 'reviews', Page: AdminReviews },
  { path: 'reviews/:id', Page: AdminReview },
  { path: 'refunds', Page: AdminRefunds },
  { path: 'refunds/:id', Page: AdminRefund },
  { path: 'categories', Page: AdminCategories },
  { path: 'staff', Page: AdminStaff },
  { path: 'activity', Page: AdminActivity },
];

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/courses" element={<Courses />} />
      <Route path="/courses/:id" element={<Course />} />
      <Route path="/freelance" element={<Freelance />} />

      <Route element={<AuthLayout />}>
        <Route path="/signup" element={<SignupRole />} />
        <Route path="/signup/:role" element={<SignupForm />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/login/role" element={<ChooseRole />} />
        </Route>
      </Route>

      {/* /student, /freelancer, /client and /instructor */}
      {ROLES.map((role) => (
        <Route key={role.value} element={<ProtectedRoute role={role.value} />}>
          <Route path={rolePath(role.value)} element={<RoleLayout role={role} />}>
            <Route index element={<RoleHome role={role} />} />
            {ROLE_PAGES[role.value].map(({ path, Page }) => (
              <Route key={path} path={path} element={<Page />} />
            ))}
          </Route>
        </Route>
      ))}

      {/* Staff have their own login. */}
      <Route element={<StaffProvider />}>
        <Route element={<AuthLayout isStaff />}>
          <Route path="/staff/login" element={<StaffLogin />} />
          <Route path="/staff/forgot-password" element={<StaffForgotPassword />} />
          <Route path="/staff/set-password" element={<StaffSetPassword />} />
        </Route>
        <Route path="/admin" element={<StaffLayout />}>
          <Route index element={<AdminHome />} />
          {STAFF_PAGES.map(({ path, Page }) => (
            <Route key={path} path={path} element={<Page />} />
          ))}
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
