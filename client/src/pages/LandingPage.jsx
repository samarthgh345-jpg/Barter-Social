import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import api from '../services/api';
import { ListingCard } from '../components/ListingCard';
import { CATEGORIES } from '../utils/constants';

export const LandingPage = () => {
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadFeatured = async () => {
      try {
        const { data } = await api.get('/listings?limit=8&sort=newest');
        setFeatured(data.listings || []);
      } catch (_) {
        setFeatured([]);
      } finally {
        setLoading(false);
      }
    };
    loadFeatured();
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-emerald-950 via-brand-900 to-slate-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5" />
              Trade goods &amp; skills — zero cash needed
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Swap what you have for what you <span className="text-emerald-300">actually need.</span>
            </h1>
            <p className="mt-5 max-w-xl text-base text-emerald-100/90 sm:text-lg">
              Barter Social connects people ready to exchange products and services directly. List
              your laptop, guitar, design skills, or tutoring — tell others what you want in return
              and agree on a fair swap.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-brand-400"
              >
                <Search className="h-4 w-4" />
                Explore Listings
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Visual Example Swap Card */}
          <div className="relative mx-auto w-full max-w-md">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
                How a Barter Swap Works
              </p>
              <div className="mt-4 space-y-3">
                <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-soft">
                  <span className="text-[11px] font-bold uppercase text-brand-700">Alex offers</span>
                  <p className="mt-1 text-base font-bold">MacBook Air M1 (Good condition)</p>
                  <p className="mt-1 text-xs text-slate-500">Wants: Flagship smartphone or tablet</p>
                </div>
                <div className="flex justify-center">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white shadow-lg">
                    <ArrowLeftRight className="h-5 w-5" />
                  </div>
                </div>
                <div className="rounded-2xl bg-white p-4 text-slate-900 shadow-soft">
                  <span className="text-[11px] font-bold uppercase text-indigo-700">Maya offers</span>
                  <p className="mt-1 text-base font-bold">Pixel 8 Pro (Like new, unlocked)</p>
                  <p className="mt-1 text-xs text-slate-500">Wants: Lightweight laptop for coding</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-emerald-500/20 px-4 py-2.5 text-xs font-medium text-emerald-100">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                  Dual confirmation trade
                </span>
                <span>No money exchanged</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Bartering made simple and trustworthy
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 sm:text-base">
            Every trade follows a clear workflow from listing discovery to mutual completion and
            reviews.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: ArrowLeftRight,
              title: '1. List what you offer & want',
              desc: 'Post a product or service with photos, condition, location, and exactly what you would like in exchange.',
            },
            {
              icon: MessageSquare,
              title: '2. Request & negotiate',
              desc: 'Send a barter request offering one of your active listings. Chat directly with the owner in real time to agree on terms.',
            },
            {
              icon: ShieldCheck,
              title: '3. Confirm & review',
              desc: 'A trade completes only after both parties confirm the exchange. Leave verified reviews to build community trust.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Browse Categories */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Browse by category</h2>
              <p className="mt-1 text-sm text-slate-500">
                From electronics and books to creative and tutoring services.
              </p>
            </div>
            <Link to="/explore" className="hidden text-sm font-semibold text-brand-600 hover:text-brand-700 sm:inline-flex sm:items-center sm:gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap gap-2.5">
            {CATEGORIES.map((category) => (
              <Link
                key={category}
                to={`/explore?category=${encodeURIComponent(category)}`}
                className="rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
              >
                {category}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Live Listings */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Latest community listings</h2>
            <p className="mt-1 text-sm text-slate-500">
              Fresh products and services open for barter right now.
            </p>
          </div>
          <Link to="/explore" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
            Explore all &rarr;
          </Link>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : featured.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((listing) => (
              <ListingCard key={listing._id} listing={listing} />
            ))}
          </div>
        ) : (
          <div className="card mt-8 flex flex-col items-center justify-center p-12 text-center">
            <Users className="h-10 w-10 text-brand-600" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              Be the first to list an item or service!
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              The marketplace shows only real user listings. Create an account and post your first
              barter offer.
            </p>
            <Link to="/listings/new" className="btn-primary mt-5">
              Post Your First Listing
            </Link>
          </div>
        )}
      </section>
    </div>
  );
};
