export default function RetryMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void | Promise<void>;
}) {
  return (
    <div className="ent-retry-box" role="alert">
      <span>{message}</span>
      <button
        type="button"
        className="ent-btn-secondary"
        style={{ height: 32, padding: "0 12px", fontSize: 12.5 }}
        onClick={() => void onRetry()}
      >
        Tentar novamente
      </button>
    </div>
  );
}
