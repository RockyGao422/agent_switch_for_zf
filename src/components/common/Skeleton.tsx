interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = '' }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded ${className}`}
    />
  );
}

export function MessageSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex items-end gap-2 justify-end">
        <Skeleton className="h-16 w-3/4 rounded-2xl rounded-br-md" />
      </div>
      <div className="flex items-start gap-2">
        <Skeleton className="h-8 w-8 rounded-full shrink-0" />
        <Skeleton className="h-24 w-2/3 rounded-2xl rounded-bl-md" />
      </div>
      <div className="flex items-end gap-2 justify-end">
        <Skeleton className="h-10 w-1/2 rounded-2xl rounded-br-md" />
      </div>
    </div>
  );
}
