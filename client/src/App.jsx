import { lazy, Suspense } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import LogoIntro from './components/LogoIntro';
import HoverFX from './components/HoverFX';
import CircleCursor from './components/CircleCursor';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Register from './pages/Register';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Providers from './pages/Providers';
import ProviderDetail from './pages/ProviderDetail';
import RequestService from './pages/RequestService';
import BecomeProvider from './pages/BecomeProvider';
import ProviderDashboard from './pages/ProviderDashboard';
import MyRequests from './pages/MyRequests';
import Saved from './pages/Saved';
import Terms from './pages/Terms';
import Privacy from './pages/Privacy';
import Contact from './pages/Contact';

import './layout.css';
import './status.css';
import './motion.css';
import EditProfile from './pages/EditProfile';
import Account from './pages/Account';
import NotFound from './pages/NotFound';

// Admin tooling is only ever opened by a handful of accounts, so it is split
// out of the main bundle instead of shipping to every visitor.
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminCategories = lazy(() => import('./pages/AdminCategories'));
const AdminRequests = lazy(() => import('./pages/AdminRequests'));
const AdminOverview = lazy(() => import('./pages/AdminOverview'));
const AdminReports = lazy(() => import('./pages/AdminReports'));

function App() {
  const location = useLocation();

  const authPaths = ['/login', '/register', '/forgot-password'];
  const isAuthPage = authPaths.includes(location.pathname) || location.pathname.startsWith('/reset-password');
  const isHome = location.pathname === '/';

  return (
    <div className="app-shell">
      <LogoIntro />
      <HoverFX />
      <CircleCursor />
      <a className="skip-link" href="#main-content">Skip to content</a>
      {!isAuthPage && <Navbar />}
      <main id="main-content" tabIndex={-1} className={isAuthPage || isHome ? undefined : 'page'}>
        <Suspense fallback={<p className="meta">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/providers" element={<Providers />} />
          <Route path="/providers/:id" element={<ProviderDetail />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />

          <Route path="/request/:providerId" element={<ProtectedRoute><RequestService /></ProtectedRoute>} />
          <Route path="/become-provider" element={<ProtectedRoute><BecomeProvider /></ProtectedRoute>} />
          <Route path="/my-requests" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
          <Route path="/saved" element={<ProtectedRoute roles={['customer']}><Saved /></ProtectedRoute>} />
          <Route path="/provider-dashboard" element={<ProtectedRoute><ProviderDashboard /></ProtectedRoute>} />
          <Route path="/edit-profile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/admin-dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin-reports" element={<ProtectedRoute roles={['admin']}><AdminReports /></ProtectedRoute>} />
          <Route path="/admin-overview" element={<ProtectedRoute roles={['admin']}><AdminOverview /></ProtectedRoute>} />
          <Route path="/admin-categories" element={<ProtectedRoute roles={['admin']}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin-requests" element={<ProtectedRoute roles={['admin']}><AdminRequests /></ProtectedRoute>} />
        </Routes>
        </Suspense>
      </main>
      {!isAuthPage && <Footer />}
    </div>
  );
}

export default App;
