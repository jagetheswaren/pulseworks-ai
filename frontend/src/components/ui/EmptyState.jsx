export default function EmptyState({ title, description, action = null }) {
  return (
    <div className="bg-white rounded-card border border-line p-10 text-center flex flex-col items-center justify-center">
      {/* Minimalist Flat Illustration */}
      <svg
        width="120"
        height="90"
        viewBox="0 0 120 90"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mb-4"
        aria-hidden="true"
      >
        <rect x="16" y="18" width="88" height="58" rx="14" fill="#F4F5F8" />
        <rect x="28" y="30" width="42" height="10" rx="5" fill="#F6A57C" />
        <rect x="28" y="46" width="64" height="8" rx="4" fill="#B9A4F2" />
        <rect x="28" y="59" width="36" height="8" rx="4" fill="#8FD3B6" />
        <circle cx="92" cy="24" r="10" fill="#111111" />
        <path
          d="M88.5 24L91 26.5L95.5 21.5"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {description && <p className="mt-1 text-sm text-muted max-w-sm">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
