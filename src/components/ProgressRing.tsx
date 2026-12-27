interface ProgressRingProps {
  value: number; // 0-100
  label: string;
  subtitle: string;
  colorClass: string;
  size?: number;
  strokeWidth?: number;
}

export function ProgressRing({
  value,
  label,
  subtitle,
  colorClass,
  size = 76,
  strokeWidth = 7,
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-2.5 sm:gap-3.5 text-center sm:text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-4 print-card">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`${label}: ${clamped} percent`}
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-200 dark:stroke-slate-800"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className={`progress-ring-circle ${colorClass}`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {clamped}%
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">{label}</p>
        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums leading-snug">{subtitle}</p>
      </div>
    </div>
  );
}
