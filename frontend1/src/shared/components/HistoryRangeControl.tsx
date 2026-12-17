import { HISTORY_RANGES, HistoryRange } from '../historyRange';

export function HistoryRangeControl({
  value,
  onChange,
  tone = 'light',
}: {
  value: HistoryRange;
  onChange: (range: HistoryRange) => void;
  tone?: 'light' | 'dark';
}) {
  return (
    <div
      className={
        tone === 'dark'
          ? 'inline-flex rounded-xl border border-white/15 bg-white/10 p-1'
          : 'inline-flex rounded-xl border border-slate-200 bg-[#F6F7F4] p-1'
      }
      role="group"
      aria-label="History period"
    >
      {HISTORY_RANGES.map((option) => {
        const selected = value === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={selected}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              selected
                ? tone === 'dark'
                  ? 'bg-white text-slate-900'
                  : 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200'
                : tone === 'dark'
                  ? 'text-white/80 hover:bg-white/10'
                  : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
