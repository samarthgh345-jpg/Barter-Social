import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export const NotFoundPage = () => (
  <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
    <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
      <Compass className="h-8 w-8" />
    </div>
    <h1 className="mt-5 text-3xl font-extrabold text-slate-900">Page not found</h1>
    <p className="mt-2 text-sm text-slate-500">
      The page you are looking for does not exist or may have been moved.
    </p>
    <div className="mt-6 flex gap-3">
      <Link to="/" className="btn-primary">
        <ArrowLeft className="h-4 w-4" /> Back Home
      </Link>
      <Link to="/explore" className="btn-secondary">
        Explore Listings
      </Link>
    </div>
  </div>
);
