import type { ReactNode } from "react";

/** 둘 이상 가운데 하나를 고르는 버튼 묶음. */
export function Segment<T extends string>({
  label,
  options,
  value,
  onChange,
  mark,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  mark?: (option: T) => ReactNode;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex max-w-full flex-wrap rounded-lg border border-line p-0.5">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className={segmentItem}
        >
          {mark?.(option)}
          {option}
        </button>
      ))}
    </div>
  );
}

export const segmentItem =
  "inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 whitespace-nowrap max-sm:px-2.5 font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-hover aria-pressed:text-ink aria-[current=page]:bg-hover aria-[current=page]:text-ink md:min-h-7";
