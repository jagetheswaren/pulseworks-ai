export default function StatTile({ label, count, icon: Icon, tone = 'white', subtitle = '' }) {
  const tones = {
    white: 'bg-white border-line',
    peach: 'bg-peach-soft border-peach/40',
    lavender: 'bg-lavender-soft border-lavender/40',
    mint: 'bg-mint-soft border-mint/40',
    coral: 'bg-coral-soft border-coral/40',
  };

  const iconBgs = {
    white: 'bg-sand text-ink',
    peach: 'bg-white text-ink',
    lavender: 'bg-white text-ink',
    mint: 'bg-white text-ink',
    coral: 'bg-white text-ink',
  };

  return (
    <div
      className={`rounded-card border p-5 min-h-[124px] flex items-center justify-between gap-3 ${
        tones[tone] || tones.white
      }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-ink/70 whitespace-nowrap truncate">{label}</p>
        <p className="text-3xl font-bold text-ink mt-1 leading-tight">{count ?? 0}</p>
        {subtitle && <p className="text-[11px] text-ink/60 mt-1 whitespace-nowrap">{subtitle}</p>}
      </div>
      {Icon && (
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            iconBgs[tone] || iconBgs.white
          }`}
        >
          <Icon className="w-6 h-6" />
        </div>
      )}
    </div>
  );
}
