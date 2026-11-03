import { Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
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
import AdminDashboard from './pages/AdminDashboard';
import AdminCategories from './pages/AdminCategories';
import './layout.css';
import './status.css';
import EditProfile from './pages/EditProfile';
import AdminRequests from './pages/AdminRequests';
import Account from './pages/Account';
import AdminOverview from './pages/AdminOverview';
import NotFound from './pages/NotFound';

function App() {
  const location = useLocation();

  const authPaths = ['/login', '/register', '/forgot-password'];
  const isAuthPage = authPaths.includes(location.pathname) || location.pathname.startsWith('/reset-password');
  const isHome = location.pathname === '/';

  return (
    <div className="app-shell">
      {!isAuthPage && <Navbar />}
      <main className={isAuthPage || isHome ? undefined : 'page'}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/register" element={<Register />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/providers" element={<Providers />} />
          <Route path="/providers/:id" element={<ProviderDetail />} />
          <Route path="*" element={<NotFound />} />

          <Route path="/request/:providerId" element={<ProtectedRoute><RequestService /></ProtectedRoute>} />
          <Route path="/become-provider" element={<ProtectedRoute><BecomeProvider /></ProtectedRoute>} />
          <Route path="/my-requests" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
          <Route path="/provider-dashboard" element={<ProtectedRoute><ProviderDashboard /></ProtectedRoute>} />
          <Route path="/edit-profile" element={<ProtectedRoute><EditProfile /></ProtectedRoute>} />
          <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
          <Route path="/admin-dashboard" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin-overview" element={<ProtectedRoute roles={['admin']}><AdminOverview /></ProtectedRoute>} />
          <Route path="/admin-categories" element={<ProtectedRoute roles={['admin']}><AdminCategories /></ProtectedRoute>} />
          <Route path="/admin-requests" element={<ProtectedRoute roles={['admin']}><AdminRequests /></ProtectedRoute>} />
        </Routes>
      </main>
      {!isAuthPage && <Footer />}
    </div>
  );
}

export default App;
