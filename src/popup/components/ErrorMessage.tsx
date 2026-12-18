interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
}

export default function ErrorMessage({ message, onRetry }: ErrorMessageProps) {
  return (
    <div className="mx-4 my-3 p-3 bg-danger-soft border border-danger-border rounded">
      <p className="text-sm text-danger-fg">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-2 text-xs text-danger-fg hover:text-fg font-medium underline"
        >
          Try again
        </button>
      )}
    </div>
  );
}
