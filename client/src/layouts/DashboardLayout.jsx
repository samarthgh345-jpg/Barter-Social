import { NavLink, Outlet } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  Heart,
  History,
  LayoutDashboard,
  MessageSquare,
  Package,
  PlusCircle,
  Settings,
  Star,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

const navItems = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/listings', label: 'My Listings', icon: Package },
  { to: '/listings/new', label: 'Create Listing', icon: PlusCircle },
  { to: '/requests/incoming', label: 'Incoming Requests', icon: ArrowDownLeft },
  { to: '/requests/outgoing', label: 'Outgoing Requests', icon: ArrowUpRight },
  { to: '/trades', label: 'Trades & History', icon: History },
  { to: '/messages', label: 'Messages', icon: MessageSquare },
  { to: '/favourites', label: 'Favourites', icon: Heart },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/reviews', label: 'Ratings & Reviews', icon: Star },
  { to: '/profile/edit', label: 'Edit Profile', icon: Settings },
];

export const DashboardLayout = () => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
      <aside className="hidden w-60 shrink-0 lg:block">
        <nav className="card sticky top-24 space-y-1 p-3">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
    </div>
    <Footer />
  </div>
);
