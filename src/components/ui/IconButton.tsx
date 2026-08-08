interface IconButtonProps {
  label: string;
  onClick: () => void;
  className?: string;
}

export function IconButton({ label, onClick, className = "" }: IconButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`text-text-secondary text-xs font-light px-3 py-2 rounded-lg transition-colors hover:text-text-primary focus:outline-none ${className}`}
      data-ui-interactive="true"
      aria-label={label}
    >
      {label}
    </button>
  );
}
