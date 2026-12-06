export function ErrorState({
  title,
  message,
  onRetry,
  retryLabel = "Try again",
  inline = false,
}: {
  title: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  inline?: boolean;
}) {
  return (
    <section className={inline ? "room-panel inline-error-state glass-card" : "feedback-state glass-card error-state"} role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1>{title}</h1>
      <p className="error-state-message">{message}</p>
      {onRetry && <button className="primary-button full-button" type="button" onClick={onRetry}>{retryLabel}</button>}
    </section>
  );
}
