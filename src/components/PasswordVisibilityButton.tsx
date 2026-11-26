import { Eye, EyeOff } from "lucide-react";

interface PasswordVisibilityButtonProps {
  inputId: string;
  fieldLabel: string;
  visible: boolean;
  onToggle: () => void;
}

export function PasswordVisibilityButton({
  inputId,
  fieldLabel,
  visible,
  onToggle,
}: PasswordVisibilityButtonProps) {
  const Icon = visible ? EyeOff : Eye;
  const action = visible ? "Ocultar" : "Mostrar";

  return (
    <button
      type="button"
      aria-controls={inputId}
      aria-label={`${action} ${fieldLabel}`}
      onClick={onToggle}
      className="absolute inset-y-0 right-2 my-auto flex h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-emerald-600 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      <Icon aria-hidden="true" size={16} />
      {action}
    </button>
  );
}
