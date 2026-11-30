import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { AuthScreen } from '../components/auth/AuthScreen';
import { WorkspacePage } from '../components/workspace/WorkspacePage';
import type { AuthInput } from '../repositories/authRepository';
import { useWorkspaceStore } from '../store/useWorkspaceStore';

type AuthMode = 'login' | 'register';

function AuthRoute({ mode }: { mode: AuthMode }) {
  const session = useWorkspaceStore((state) => state.session);
  const authLoading = useWorkspaceStore((state) => state.authLoading);
  const error = useWorkspaceStore((state) => state.error);
  const authenticate = useWorkspaceStore((state) => state.authenticate);
  const clearError = useWorkspaceStore((state) => state.clearError);
  const navigate = useNavigate();

  if (session) return <Navigate to="/workspace" replace />;

  function changeMode(nextMode: AuthMode) {
    navigate(nextMode === 'login' ? '/login' : '/register');
  }

  function submit(input: AuthInput, submittedMode: AuthMode) {
    return authenticate(input, submittedMode);
  }

  return (
    <AuthScreen
      error={error}
      loading={authLoading}
      mode={mode}
      onClearError={clearError}
      onModeChange={changeMode}
      onSubmit={submit}
    />
  );
}

function WorkspaceRoute() {
  const session = useWorkspaceStore((state) => state.session);
  if (!session) return <Navigate to="/login" replace />;
  return <WorkspacePage session={session} />;
}

function HomeRoute() {
  const session = useWorkspaceStore((state) => state.session);
  return <Navigate to={session ? '/workspace' : '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRoute />} />
      <Route path="/login" element={<AuthRoute mode="login" />} />
      <Route path="/register" element={<AuthRoute mode="register" />} />
      <Route path="/workspace" element={<WorkspaceRoute />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
