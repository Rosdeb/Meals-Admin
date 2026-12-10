import { Navigate, Route, Routes, useRouteError } from 'react-router-dom';
import Layout from './components/Layout';
import { ErrorBox, Spinner } from './components/ui';
import Bazar from './pages/Bazar';
import Dashboard from './pages/Dashboard';
import Landing from './pages/Landing';
import Login from './pages/Login';
import DeleteAccount from './pages/DeleteAccount';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Meals from './pages/Meals';
import Members from './pages/Members';
import Money from './pages/Money';
import NoAccess from './pages/NoAccess';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Shared from './pages/Shared';
import Statements from './pages/Statements';
import { guardDecision, useSession } from './state/session';

/** Route guard: only a manager/owner ever reaches the panel; members get NoAccess. */
function Guard() {
  const s = useSession();
  switch (guardDecision(s)) {
    case 'wait': return <Spinner />;
    case 'login': return <Navigate to="/welcome" replace />;
    case 'no-access': return <NoAccess />;
    default: return <Layout />;
  }
}

function RouteError() {
  return <div className="mx-auto max-w-2xl p-6"><ErrorBox error={useRouteError()} /></div>;
}

export default function App() {
  const s = useSession();
  const isAuthed = s.status === 'ready';
  const isLoading = s.status === 'loading';
  return (
    <Routes>
      <Route errorElement={<RouteError />}>
        <Route path="/welcome" element={isAuthed ? <Navigate to="/" replace /> : isLoading ? <Spinner /> : <Landing />} />
        <Route path="/login" element={isAuthed ? <Navigate to="/" replace /> : isLoading ? <Spinner /> : <Login />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/account/delete" element={<DeleteAccount />} />
        <Route element={<Guard />}>
          <Route index element={<Dashboard />} />
          <Route path="meals" element={<Meals />} />
          <Route path="bazar" element={<Bazar />} />
          <Route path="money" element={<Money />} />
          <Route path="members" element={<Members />} />
          <Route path="shared" element={<Shared />} />
          <Route path="reports" element={<Reports />} />
          <Route path="statements" element={<Statements />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
