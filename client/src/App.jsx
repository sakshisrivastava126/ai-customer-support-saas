import { Navigate, Route, Routes } from 'react-router';
import AdminLayout from './components/AdminLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { useAuth } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ConversationsPage from './pages/admin/ConversationsPage.jsx';
import DocumentsPage from './pages/admin/DocumentsPage.jsx';
import TeamPage from './pages/admin/TeamPage.jsx';
import TranscriptPage from './pages/admin/TranscriptPage.jsx';
import UnansweredPage from './pages/admin/UnansweredPage.jsx';
import { ROLES, homePathFor } from './utils/roles.js';

const ADMIN_ONLY = [ROLES.ADMIN];

function AdminHome() {
  const { user } = useAuth();
  return <Navigate to={homePathFor(user.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminHome />} />
        <Route
          path="documents"
          element={
            <ProtectedRoute roles={ADMIN_ONLY}>
              <DocumentsPage />
            </ProtectedRoute>
          }
        />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="conversations/:id" element={<TranscriptPage />} />
        <Route path="unanswered" element={<UnansweredPage />} />
        <Route
          path="team"
          element={
            <ProtectedRoute roles={ADMIN_ONLY}>
              <TeamPage />
            </ProtectedRoute>
          }
        />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
