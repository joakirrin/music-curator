import { Check, Clock, X } from "lucide-react";

export type Decision = "keep" | "skip" | "pending";

const OPTIONS = [
  {
    value: "keep",
    label: "Keep",
    pressedLabel: "Kept",
    Icon: Check,
    idle: "bg-gray-900 text-green-300 border-green-400 hover:border-green-400",
    pressed: "bg-green-700 text-white border-green-300 hover:border-green-300",
    badge: "text-green-700",
  },
  {
    value: "skip",
    label: "Skip",
    pressedLabel: "Skipped",
    Icon: X,
    idle: "bg-gray-900 text-red-300 border-red-400 hover:border-red-400",
    pressed: "bg-red-700 text-white border-red-300 hover:border-red-300",
    badge: "text-red-700",
  },
  {
    value: "pending",
    label: "Pending",
    pressedLabel: "Pending",
    Icon: Clock,
    idle: "bg-gray-900 text-gray-200 border-gray-400 hover:border-gray-400",
    pressed: "bg-gray-500 text-white border-gray-200 hover:border-gray-200",
    badge: "text-gray-600",
  },
] as const;

type Props = {
  value: Decision;
  onChange: (next: Decision) => void;
};

// Three equal-width columns and a single line of text: no state can change a button's size.
// Tapping the active Keep or Skip returns the song to Pending.
export const DecisionButtons = ({ value, onChange }: Props) => (
  <div role="group" aria-label="Your decision" className="grid w-full grid-cols-3 gap-2 sm:w-[360px]">
    {OPTIONS.map(({ value: option, label, pressedLabel, Icon, idle, pressed, badge }) => {
      const isPressed = value === option;
      return (
        <button
          key={option}
          type="button"
          aria-pressed={isPressed}
          onClick={() => onChange(isPressed ? "pending" : option)}
          className={`inline-flex h-11 min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 px-1 py-0 text-sm font-semibold transition-colors ${
            isPressed ? pressed : idle
          }`}
        >
          {/* Selected state adds a white badge behind the icon, so it does not rely on color alone */}
          <span aria-hidden="true" className={`rounded-full p-0.5 ${isPressed ? `bg-white ${badge}` : ""}`}>
            <Icon className="h-3 w-3" strokeWidth={3} />
          </span>
          {isPressed ? pressedLabel : label}
        </button>
      );
    })}
  </div>
);
