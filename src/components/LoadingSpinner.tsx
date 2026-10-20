type LoadingSpinnerProps = {
  size?: "sm" | "md" | "lg";
  tone?: "primary" | "light";
  label?: string;
  className?: string;
};

const sizeClasses = {
  sm: "h-4 w-4 border-2",
  md: "h-8 w-8 border-[3px]",
  lg: "h-10 w-10 border-4",
};

const toneClasses = {
  primary:
    "border-green-200 border-t-green-700 dark:border-green-900 dark:border-t-green-400",
  light: "border-white/40 border-t-white",
};

export function LoadingSpinner({
  size = "lg",
  tone = "primary",
  label = "Carregando",
  className = "",
}: LoadingSpinnerProps) {
  return (
    <span
      role="status"
      aria-label={label}
      className={`inline-block shrink-0 animate-spin rounded-full ${sizeClasses[size]} ${toneClasses[tone]} ${className}`}
    />
  );
}
