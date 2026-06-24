export function SkeletonRow({ cols = 6 }) {
  return (
    <div className="grid px-6 py-3 border-b border-neutral-100" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className={`h-4 bg-neutral-100 animate-pulse ${i === 0 ? 'w-3/4' : 'w-full'}`} />
      ))}
    </div>
  )
}

export function SkeletonTable({ rows = 5, cols = 6 }) {
  return (
    <div className="surface">
      <div className="grid px-6 py-3 border-b border-neutral-200" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: cols }).map((_, i) => (
          <div key={i} className="h-3 bg-neutral-100 animate-pulse w-2/3" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <SkeletonRow key={i} cols={cols} />
      ))}
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="surface p-6 flex flex-col gap-3">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-4 w-32 bg-neutral-100 animate-pulse" />
          <div className="h-3 w-24 bg-neutral-100 animate-pulse" />
        </div>
        <div className="h-6 w-12 bg-neutral-100 animate-pulse" />
      </div>
      <div className="h-3 w-full bg-neutral-100 animate-pulse mt-2" />
      <div className="h-3 w-2/3 bg-neutral-100 animate-pulse" />
      <div className="flex items-center justify-between mt-3">
        <div className="h-3 w-20 bg-neutral-100 animate-pulse" />
        <div className="h-8 w-32 bg-neutral-100 animate-pulse" />
      </div>
    </div>
  )
}

export function SkeletonCardGrid({ count = 6 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  )
}

export function SkeletonKpiRow({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 bg-neutral-100 animate-pulse" />
            <div className="h-3 w-8 bg-neutral-100 animate-pulse" />
          </div>
          <div className="h-6 w-20 bg-neutral-100 animate-pulse" />
          <div className="h-3 w-16 bg-neutral-100 animate-pulse" />
        </div>
      ))}
    </div>
  )
}
