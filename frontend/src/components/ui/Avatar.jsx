const PALETTE = ['bg-peach-soft', 'bg-lavender-soft', 'bg-mint-soft', 'bg-amber-soft'];

const getInitials = (name = '') => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'PW';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getPaletteBg = (name = '') => {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return PALETTE[sum % PALETTE.length];
};

export default function Avatar({ name = 'User', size = 'md', isOnline = false, showStatus = false }) {
  const sizes = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-xs',
    lg: 'w-14 h-14 text-base',
    xl: 'w-20 h-20 text-xl',
  };

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizes[size] || sizes.md} ${getPaletteBg(
          name
        )} text-ink font-semibold rounded-full flex items-center justify-center border border-line select-none`}
      >
        {getInitials(name)}
      </div>
      {showStatus && (
        <span
          title={isOnline ? 'Online' : 'Offline'}
          className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${
            isOnline ? 'bg-mint' : 'bg-muted'
          }`}
        />
      )}
    </div>
  );
}
