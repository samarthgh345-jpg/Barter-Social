import { Link } from 'react-router-dom';
import { ArrowLeftRight } from 'lucide-react';

export const Footer = () => (
  <footer className="mt-auto border-t border-slate-200 bg-white">
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <ArrowLeftRight className="h-4 w-4" />
            </div>
            <span className="text-base font-extrabold text-slate-900">
              Barter<span className="text-brand-600">Social</span>
            </span>
          </Link>
          <p className="mt-3 max-w-md text-sm text-slate-500">
            Exchange products and services directly with people in your community — no money required.
            Trade smart, build trust, and give items a second life.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Discover</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/explore" className="hover:text-brand-600">Explore Listings</Link></li>
            <li><Link to="/explore?type=product" className="hover:text-brand-600">Products</Link></li>
            <li><Link to="/explore?type=service" className="hover:text-brand-600">Services</Link></li>
            <li><Link to="/listings/new" className="hover:text-brand-600">Create a Listing</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-900">Account</h4>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li><Link to="/dashboard" className="hover:text-brand-600">Dashboard</Link></li>
            <li><Link to="/trades" className="hover:text-brand-600">Trade History</Link></li>
            <li><Link to="/login" className="hover:text-brand-600">Log in</Link></li>
            <li><Link to="/signup" className="hover:text-brand-600">Sign up</Link></li>
          </ul>
        </div>
      </div>

      <div className="mt-8 border-t border-slate-100 pt-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} Barter Social. Built for direct product &amp; service exchanges.
      </div>
    </div>
  </footer>
);
