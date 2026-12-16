import { useEffect, useRef, useState } from "react";

interface HoldConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  onConfirm: () => void;
}

export default function HoldConfirmButton({
  label,
  holdingLabel = "Continue segurando…",
  durationMs = 1600,
  disabled = false,
  onConfirm,
}: HoldConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  function cancelHold() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
  }

  function startHold() {
    if (disabled || holding) return;
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setHolding(false);
      onConfirm();
    }, durationMs);
  }

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      className={`ent-hold-btn ${holding ? "is-holding" : ""}`}
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          cancelHold();
        }
      }}
    >
      <span className="ent-hold-fill" aria-hidden="true" />
      <span className="ent-hold-label">{holding ? holdingLabel : label}</span>
    </button>
  );
}
