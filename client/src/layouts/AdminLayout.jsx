import { NavLink, Outlet } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  BarChart3,
  Package,
  Shield,
  Star,
  Users,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';

const adminNav = [
  { to: '/admin', label: 'Overview & Reports', icon: BarChart3, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/listings', label: 'Listing Moderation', icon: Package },
  { to: '/admin/trades', label: 'Trade Monitoring', icon: ArrowLeftRight },
  { to: '/admin/reports', label: 'User Reports', icon: AlertTriangle },
  { to: '/admin/reviews', label: 'Review Moderation', icon: Star },
];

export const AdminLayout = () => (
  <div className="flex min-h-screen flex-col bg-slate-100">
    <Navbar />
    <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-24 rounded-2xl bg-slate-900 p-4 text-slate-200 shadow-soft">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-700 pb-3">
            <Shield className="h-5 w-5 text-brand-400" />
            <span className="text-sm font-bold text-white">Admin Console</span>
          </div>
          <nav className="space-y-1">
            {adminNav.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-brand-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </NavLink>
            ))}
          </nav>
          <NavLink
            to="/dashboard"
            className="mt-6 flex items-center gap-2 border-t border-slate-700 pt-3 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to User Dashboard
          </NavLink>
        </div>
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
  </div>
);
