import { Navigate, Outlet, Route, Routes } from 'react-router';
import AdminLayout from './components/AdminLayout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import ChatPage from './pages/ChatPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import SignupPage from './pages/SignupPage.jsx';
import ConversationsPage from './pages/admin/ConversationsPage.jsx';
import DocumentsPage from './pages/admin/DocumentsPage.jsx';
import TeamPage from './pages/admin/TeamPage.jsx';
import TranscriptPage from './pages/admin/TranscriptPage.jsx';
import UnansweredPage from './pages/admin/UnansweredPage.jsx';
import WidgetPage from './pages/admin/WidgetPage.jsx';
import { ROLES, homePathFor } from './utils/roles.js';

const ADMIN_ONLY = [ROLES.ADMIN];

function AuthenticatedApp() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

function AdminHome() {
  const { user } = useAuth();
  return <Navigate to={homePathFor(user.role)} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/chat/:slug" element={<ChatPage />} />
      <Route element={<AuthenticatedApp />}>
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
            path="widget"
            element={
              <ProtectedRoute roles={ADMIN_ONLY}>
                <WidgetPage />
              </ProtectedRoute>
            }
          />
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
      </Route>
    </Routes>
  );
}
