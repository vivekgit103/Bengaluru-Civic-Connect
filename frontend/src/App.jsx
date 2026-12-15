import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import Landing from './pages/Landing';
import Register from './pages/Register';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import CitizenDashboard from './pages/CitizenDashboard';
import SubmitComplaint from './pages/SubmitComplaint';
import ComplaintDetails from './pages/ComplaintDetails';
import MapView from './pages/MapView';
import OfficialDashboard from './pages/OfficialDashboard';
import AdminDashboard from './pages/AdminDashboard';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <NotificationProvider>
            <div className="flex min-h-screen flex-col bg-stone-100 transition-colors dark:bg-slate-950">
              <Navbar />
              <main className="flex-1">
                <Routes>
                  <Route path="/" element={<Landing />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={['citizen']}>
                        <CitizenDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/submit"
                    element={
                      <ProtectedRoute allowedRoles={['citizen', 'admin']}>
                        <SubmitComplaint />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/complaints/:id"
                    element={
                      <ProtectedRoute
                        allowedRoles={['citizen', 'official', 'admin']}
                      >
                        <ComplaintDetails />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/map"
                    element={
                      <ProtectedRoute
                        allowedRoles={['citizen', 'official', 'admin']}
                      >
                        <MapView />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/official"
                    element={
                      <ProtectedRoute allowedRoles={['official']}>
                        <OfficialDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute allowedRoles={['admin']}>
                        <AdminDashboard />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 3500,
                  style: {
                    background: 'var(--toast-bg)',
                    color: 'var(--toast-color)',
                  },
                }}
              />
            </div>
          </NotificationProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

