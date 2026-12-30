import { getInitials } from '../utils/formatters';

export const Avatar = ({ src, name = '', size = 'md' }) => {
  const sizeClass =
    size === 'xl'
      ? 'h-20 w-20 text-xl'
      : size === 'lg'
        ? 'h-12 w-12 text-base'
        : size === 'sm'
          ? 'h-7 w-7 text-xs'
          : 'h-9 w-9 text-sm';

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${sizeClass} rounded-full border border-slate-200 object-cover`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
};
