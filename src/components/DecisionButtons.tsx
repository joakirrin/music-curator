import { Check, Clock, X } from "lucide-react";

export type Decision = "keep" | "skip" | "pending";

const OPTIONS = [
  {
    value: "keep",
    label: "Keep",
    pressedLabel: "Kept",
    Icon: Check,
    idle: "bg-fonea-stock text-fonea-teal border-fonea-rule hover:border-fonea-teal",
    pressed: "bg-fonea-teal text-white border-fonea-teal",
    badge: "text-fonea-teal",
  },
  {
    value: "skip",
    label: "Skip",
    pressedLabel: "Skipped",
    Icon: X,
    idle: "bg-fonea-stock text-fonea-magenta border-fonea-rule hover:border-fonea-magenta",
    pressed: "bg-fonea-magenta text-white border-fonea-magenta",
    badge: "text-fonea-magenta",
  },
  {
    value: "pending",
    label: "Pending",
    pressedLabel: "Pending",
    Icon: Clock,
    idle: "bg-fonea-stock text-fonea-ink-2 border-fonea-rule hover:border-fonea-ink",
    pressed: "bg-fonea-ink-2 text-white border-fonea-ink-2",
    badge: "text-fonea-ink-2",
  },
] as const;

type Props = {
  value: Decision;
  onChange: (next: Decision) => void;
  /** Keep and Skip only, stacked icon over label: used in the row's decision stub */
  compact?: boolean;
};

// Equal-width columns and a single line of text: no state can change a button's size.
// Tapping the active Keep or Skip returns the song to Pending.
export const DecisionButtons = ({ value, onChange, compact = false }: Props) => {
  const options = compact ? OPTIONS.filter((o) => o.value !== "pending") : OPTIONS;
  return (
    <div
      role="group"
      aria-label="Your decision"
      className={compact ? "grid grid-cols-2 gap-1.5" : "grid w-full grid-cols-3 gap-2 sm:w-[360px]"}
    >
      {options.map(({ value: option, label, pressedLabel, Icon, idle, pressed, badge }) => {
        const isPressed = value === option;
        return (
          <button
            key={option}
            type="button"
            aria-pressed={isPressed}
            onClick={() => onChange(isPressed ? "pending" : option)}
            className={`inline-flex h-11 min-w-0 items-center justify-center whitespace-nowrap border-[1.5px] font-bold transition-colors ${
              compact ? "w-12 flex-col gap-0 rounded-lg px-0 text-[11px]" : "gap-1 rounded-xl px-1 py-0 text-sm"
            } ${isPressed ? pressed : idle}`}
          >
            {/* Selected state adds a white badge behind the icon, so it does not rely on color alone */}
            <span aria-hidden="true" className={`rounded-full p-0.5 ${isPressed ? `bg-white ${badge}` : ""}`}>
              <Icon className={compact ? "h-3.5 w-3.5" : "h-3 w-3"} strokeWidth={3} />
            </span>
            {isPressed ? pressedLabel : label}
          </button>
        );
      })}
    </div>
  );
};
