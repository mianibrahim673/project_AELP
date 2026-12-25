import { Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { ROLES } from './config/roles.js';
import AuthLayout from './layouts/AuthLayout.jsx';
import RoleLayout from './layouts/RoleLayout.jsx';
import { rolePath } from './lib/landing.js';
import ChooseRole from './pages/ChooseRole.jsx';
import ClientProfile from './pages/ClientProfile.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Home from './pages/Home.jsx';
import InstructorProfile from './pages/InstructorProfile.jsx';
import Login from './pages/Login.jsx';
import NotFound from './pages/NotFound.jsx';
import ResetPassword from './pages/ResetPassword.jsx';
import RoleHome from './pages/RoleHome.jsx';
import SignupForm from './pages/SignupForm.jsx';
import SignupRole from './pages/SignupRole.jsx';
import VerifyEmail from './pages/VerifyEmail.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />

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
            {role.value === 'client' && <Route path="settings" element={<ClientProfile />} />}
            {role.value === 'instructor' && <Route path="settings" element={<InstructorProfile />} />}
          </Route>
        </Route>
      ))}

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
