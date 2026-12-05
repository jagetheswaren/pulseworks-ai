export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse bg-line/70 rounded-xl ${className}`} />;
}

export function TaskCardSkeleton() {
  return (
    <div className="bg-white rounded-card border border-line p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <Skeleton className="h-4 w-4/5" />
      <div className="flex items-center justify-between pt-2">
        <div className="flex gap-2">
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  );
}

export function StatTileSkeleton() {
  return <Skeleton className="h-32 w-full rounded-card" />;
}
