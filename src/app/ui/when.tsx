const field =
  "min-h-11 rounded-lg border border-line-strong bg-page px-2.5 text-base text-ink outline-none focus:border-focus sm:min-h-8 sm:text-sm";

export function WhenFields({
  date,
  time,
  min,
  onChange,
}: {
  date: string;
  time: string;
  min: string;
  onChange: (when: { date: string; time: string }) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <input
        type="date"
        aria-label="게시 날짜"
        value={date}
        min={min}
        required
        onChange={(event) => onChange({ date: event.target.value, time })}
        className={field}
      />
      <input
        type="time"
        aria-label="게시 시간"
        value={time}
        required
        onChange={(event) => onChange({ date, time: event.target.value })}
        className={field}
      />
    </div>
  );
}
