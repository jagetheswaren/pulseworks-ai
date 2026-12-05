export default function Chip({ active = false, children, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center h-9 px-4 rounded-full text-xs font-medium border transition-colors ${
        active
          ? 'bg-peach text-ink border-peach'
          : 'bg-white text-ink border-line hover:bg-sand'
      } ${className}`}
    >
      {children}
    </button>
  );
}
