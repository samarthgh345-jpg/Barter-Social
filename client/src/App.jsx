import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { NotificationProvider } from './context/NotificationContext';
import { AdminRoute, ProtectedRoute } from './components/ProtectedRoute';

import { MainLayout } from './layouts/MainLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AdminLayout } from './layouts/AdminLayout';

// Public & Auth pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupPage } from './pages/auth/SignupPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ExplorePage } from './pages/ExplorePage';
import { ListingDetailsPage } from './pages/ListingDetailsPage';
import { ProfilePage } from './pages/ProfilePage';
import { NotFoundPage } from './pages/NotFoundPage';

// Authenticated Dashboard pages
import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage';
import { MyListingsPage } from './pages/dashboard/MyListingsPage';
import { ListingFormPage } from './pages/dashboard/ListingFormPage';
import { FavouritesPage } from './pages/dashboard/FavouritesPage';
import { BarterRequestsPage } from './pages/dashboard/BarterRequestsPage';
import { TradesPage } from './pages/dashboard/TradesPage';
import { TradeDetailsPage } from './pages/dashboard/TradeDetailsPage';
import { MessagesPage } from './pages/dashboard/MessagesPage';
import { NotificationsPage } from './pages/dashboard/NotificationsPage';
import { ReviewsPage } from './pages/dashboard/ReviewsPage';
import { EditProfilePage } from './pages/dashboard/EditProfilePage';

// Admin pages
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminListingsPage } from './pages/admin/AdminListingsPage';
import { AdminTradesPage } from './pages/admin/AdminTradesPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminReviewsPage } from './pages/admin/AdminReviewsPage';

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <NotificationProvider>
              <Routes>
                {/* Public Routes */}
                <Route element={<MainLayout />}>
                  <Route path="/" element={<LandingPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/explore" element={<ExplorePage />} />
                  <Route path="/listings/:id" element={<ListingDetailsPage />} />
                  <Route path="/profile/:id" element={<ProfilePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Protected User Dashboard Routes */}
                <Route
                  element={
                    <ProtectedRoute>
                      <DashboardLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path="/dashboard" element={<DashboardOverviewPage />} />
                  <Route path="/dashboard/listings" element={<MyListingsPage />} />
                  <Route path="/listings/new" element={<ListingFormPage />} />
                  <Route path="/listings/:id/edit" element={<ListingFormPage />} />
                  <Route path="/favourites" element={<FavouritesPage />} />
                  <Route path="/requests/incoming" element={<BarterRequestsPage mode="incoming" />} />
                  <Route path="/requests/outgoing" element={<BarterRequestsPage mode="outgoing" />} />
                  <Route path="/trades" element={<TradesPage />} />
                  <Route path="/trades/:id" element={<TradeDetailsPage />} />
                  <Route path="/messages" element={<MessagesPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/reviews" element={<ReviewsPage />} />
                  <Route path="/profile/edit" element={<EditProfilePage />} />
                </Route>

                {/* Protected Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="listings" element={<AdminListingsPage />} />
                  <Route path="trades" element={<AdminTradesPage />} />
                  <Route path="reports" element={<AdminReportsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                </Route>
              </Routes>
            </NotificationProvider>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
