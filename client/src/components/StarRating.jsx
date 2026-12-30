import { Star } from 'lucide-react';

export const StarRating = ({ value = 0, count, interactive = false, onChange, size = 'sm' }) => {
  const iconSize = size === 'lg' ? 'h-6 w-6' : size === 'md' ? 'h-5 w-5' : 'h-3.5 w-3.5';

  if (interactive) {
    return (
      <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(star)}
            className="rounded p-0.5 transition hover:scale-110 focus:outline-none focus:ring-2 focus:ring-brand-500"
            aria-label={`Rate ${star} out of 5`}
          >
            <Star
              className={`${iconSize} ${
                star <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
              }`}
            />
          </button>
        ))}
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
      <Star className={`${iconSize} ${value > 0 ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
      <span>{value > 0 ? Number(value).toFixed(1) : 'New'}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="text-slate-400">({count})</span>
      )}
    </span>
  );
};
