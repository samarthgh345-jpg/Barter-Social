import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, PackageSearch, Search, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import { ListingCard } from '../components/ListingCard';
import { EmptyState, ErrorAlert, LoadingSpinner } from '../components/Feedback';
import { CATEGORIES, CONDITIONS } from '../utils/constants';
import { getErrorMessage } from '../utils/formatters';

export const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || 'all';
  const type = searchParams.get('type') || '';
  const condition = searchParams.get('condition') || '';
  const locationFilter = searchParams.get('location') || '';
  const sort = searchParams.get('sort') || 'newest';
  const page = parseInt(searchParams.get('page'), 10) || 1;

  const [localSearch, setLocalSearch] = useState(q);
  const [localLocation, setLocalLocation] = useState(locationFilter);

  useEffect(() => {
    setLocalSearch(q);
  }, [q]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value && value !== 'all') next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setLocalSearch('');
    setLocalLocation('');
    setSearchParams({});
  };

  const fetchListings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (category && category !== 'all') params.set('category', category);
      if (type) params.set('type', type);
      if (condition) params.set('condition', condition);
      if (locationFilter) params.set('location', locationFilter);
      if (sort) params.set('sort', sort);
      params.set('page', String(page));
      params.set('limit', '12');

      const { data } = await api.get(`/listings?${params.toString()}`);
      setListings(data.listings || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [q, category, type, condition, locationFilter, sort, page]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (localSearch.trim()) next.set('q', localSearch.trim());
    else next.delete('q');
    if (localLocation.trim()) next.set('location', localLocation.trim());
    else next.delete('location');
    next.delete('page');
    setSearchParams(next);
  };

  const hasActiveFilters = q || (category && category !== 'all') || type || condition || locationFilter;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">
            {category && category !== 'all' ? category : q ? `Results for "${q}"` : 'Explore Listings'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {pagination.total} {pagination.total === 1 ? 'listing' : 'listings'} available for direct barter
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="sort" className="text-xs font-semibold text-slate-500">
            Sort by:
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => updateParam('sort', e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 focus:border-brand-500 focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="most_viewed">Most viewed</option>
            <option value="title_asc">Title A–Z</option>
          </select>
        </div>
      </div>

      {/* Filter bar */}
      <div className="card mt-6 p-4">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search items, services, or wanted..."
              className="input-field !pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <input
              type="text"
              value={localLocation}
              onChange={(e) => setLocalLocation(e.target.value)}
              placeholder="City or location"
              className="input-field"
            />
          </div>

          <div className="md:col-span-2">
            <select
              value={type}
              onChange={(e) => updateParam('type', e.target.value)}
              className="input-field"
              aria-label="Filter by type"
            >
              <option value="">All types</option>
              <option value="product">Products</option>
              <option value="service">Services</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={condition}
              onChange={(e) => updateParam('condition', e.target.value)}
              className="input-field"
              aria-label="Filter by condition"
            >
              <option value="">Any condition</option>
              {CONDITIONS.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>

          <button type="submit" className="btn-primary md:col-span-1">
            <SlidersHorizontal className="h-4 w-4" />
            <span className="md:hidden">Apply Filters</span>
          </button>
        </form>

        {/* Category pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => updateParam('category', 'all')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              category === 'all'
                ? 'bg-brand-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => updateParam('category', cat)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-brand-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
            >
              <X className="h-3.5 w-3.5" />
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="mt-8">
        {loading ? (
          <LoadingSpinner label="Finding barter listings..." />
        ) : error ? (
          <ErrorAlert message={error} onRetry={fetchListings} />
        ) : listings.length === 0 ? (
          <EmptyState
            icon={PackageSearch}
            title="No listings match your search"
            description="Try broadening your keywords or clearing some filters to discover more barter opportunities."
            action={
              hasActiveFilters && (
                <button type="button" onClick={clearAllFilters} className="btn-secondary">
                  Reset all filters
                </button>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {listings.map((listing) => (
                <ListingCard key={listing._id} listing={listing} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateParam('page', String(page - 1))}
                  className="btn-secondary !px-3 !py-2"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </button>
                <span className="text-sm font-medium text-slate-600">
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages}
                  onClick={() => updateParam('page', String(page + 1))}
                  className="btn-secondary !px-3 !py-2"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
