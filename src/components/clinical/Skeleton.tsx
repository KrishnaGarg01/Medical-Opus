export function SkeletonBlock({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`clinical-skeleton rounded-sm bg-clinical-sunken ${className}`}
    />
  );
}

export function TableSkeleton({ rows = 4, label = "Loading encounters..." }: { rows?: number; label?: string }) {
  return (
    <div role="status" className="clinical-surface overflow-hidden">
      <span className="sr-only">{label}</span>
      <div className="border-b border-clinical-rule bg-clinical-sunken/70 px-5 py-3">
        <div className="grid grid-cols-4 gap-4 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <SkeletonBlock className="h-3 w-28 bg-clinical-rule/70" />
          <SkeletonBlock className="h-3 w-16 bg-clinical-rule/70" />
          <SkeletonBlock className="hidden h-3 w-20 bg-clinical-rule/70 md:block" />
          <SkeletonBlock className="hidden h-3 w-16 bg-clinical-rule/70 md:block" />
        </div>
      </div>
      <div className="divide-y divide-clinical-rule">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="grid grid-cols-2 items-center gap-4 px-5 py-4 md:grid-cols-[2.1fr_9rem_1fr_1fr_5.5rem_5rem]">
            <SkeletonBlock className="h-4 w-48 max-w-full" />
            <SkeletonBlock className="h-5 w-20" />
            <SkeletonBlock className="hidden h-3.5 w-28 md:block" />
            <SkeletonBlock className="hidden h-3.5 w-28 md:block" />
            <SkeletonBlock className="hidden h-5 w-10 md:block" />
            <SkeletonBlock className="hidden h-4 w-12 md:ml-auto md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function KnowledgeSkeleton() {
  return (
    <main className="min-h-screen bg-clinical-sheet text-clinical-ink">
      <div role="status" className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        <span className="sr-only">Loading clinical knowledge...</span>
        <div className="clinical-surface mb-6 flex flex-wrap justify-between gap-4 p-6 sm:p-7">
          <div className="space-y-3">
            <SkeletonBlock className="h-3 w-36" />
            <SkeletonBlock className="h-8 w-72 max-w-full" />
            <SkeletonBlock className="h-4 w-96 max-w-full" />
          </div>
          <SkeletonBlock className="h-9 w-52" />
        </div>
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="clinical-surface space-y-2 px-5 py-4">
              <SkeletonBlock className="h-3 w-28" />
              <SkeletonBlock className="h-7 w-16" />
              <SkeletonBlock className="h-3 w-40" />
            </div>
          ))}
        </div>
        <div className="grid items-start gap-6 md:grid-cols-[17.5rem_1fr]">
          <div className="clinical-surface divide-y divide-clinical-rule overflow-hidden">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="space-y-2 px-4 py-3">
                <SkeletonBlock className="h-4 w-32" />
                <SkeletonBlock className="h-3 w-24" />
              </div>
            ))}
          </div>
          <div className="clinical-surface space-y-6 p-6 sm:p-8">
            <div className="space-y-3 border-b border-clinical-rule pb-5">
              <SkeletonBlock className="h-7 w-48" />
              <SkeletonBlock className="h-4 w-80 max-w-full" />
            </div>
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="grid gap-4 border-b border-clinical-rule pb-5 lg:grid-cols-2">
                <div className="space-y-2">
                  <SkeletonBlock className="h-4 w-44" />
                  <SkeletonBlock className="h-3.5 w-full" />
                  <SkeletonBlock className="h-3.5 w-4/5" />
                </div>
                <div className="space-y-2 rounded-sm border border-clinical-rule bg-clinical-sheet p-3.5">
                  <SkeletonBlock className="h-3 w-28" />
                  <SkeletonBlock className="h-4 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export function IntakeSkeleton() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Loading intake...</span>
      <div className="clinical-surface space-y-5 p-6">
        <SkeletonBlock className="h-6 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonBlock className="h-11 sm:col-span-2" />
          <SkeletonBlock className="h-11" />
          <SkeletonBlock className="h-11" />
        </div>
      </div>
      <div className="clinical-surface divide-y divide-clinical-rule overflow-hidden">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <SkeletonBlock className="h-4 w-56 max-w-full" />
            <SkeletonBlock className="h-4 w-32" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkspaceSkeleton() {
  return (
    <div role="status" className="flex flex-1 flex-col bg-clinical-sheet">
      <span className="sr-only">Opening saved encounter...</span>
      <div className="border-b border-clinical-rule bg-clinical-paper px-5 py-4">
        <SkeletonBlock className="mb-3 h-3 w-28" />
        <div className="flex flex-wrap gap-8">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="space-y-1.5">
              <SkeletonBlock className="h-2.5 w-20" />
              <SkeletonBlock className="h-5 w-24" />
            </div>
          ))}
        </div>
      </div>
      <div className="border-b border-clinical-rule bg-clinical-sunken px-5 py-4">
        <SkeletonBlock className="h-4 w-64" />
      </div>
      <div className="grid flex-1 grid-cols-1 gap-px bg-clinical-rule min-[1280px]:grid-cols-[minmax(0,21fr)_minmax(0,32fr)_minmax(0,47fr)]">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="space-y-4 bg-clinical-paper p-5">
            <SkeletonBlock className="h-4 w-36" />
            <SkeletonBlock className="h-20 w-full" />
            <SkeletonBlock className="h-12 w-full" />
            <SkeletonBlock className="h-12 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function RuleLabSkeleton() {
  return (
    <main role="status" className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <span className="sr-only">Loading laboratory...</span>
      <SkeletonBlock className="mb-3 h-4 w-40" />
      <SkeletonBlock className="mb-5 h-9 w-80 max-w-full" />
      <SkeletonBlock className="mb-5 h-14 w-full" />
      <div className="grid gap-5 md:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="clinical-surface space-y-4 p-6">
            <SkeletonBlock className="h-6 w-40" />
            <SkeletonBlock className="h-10 w-full" />
            <SkeletonBlock className="h-28 w-full" />
            <SkeletonBlock className="h-11 w-32" />
          </div>
        ))}
      </div>
    </main>
  );
}
