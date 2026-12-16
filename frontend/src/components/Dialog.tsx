import { Dialog as Primitive } from "@base-ui/react/dialog";
import { createContext, useContext, type ReactNode } from "react";
import { useLeaveGuard } from "../contexts/LeaveGuardContext";
import "../styles/orders.css";

const CloseContext = createContext<(() => void) | null>(null);
export const useDialogClose = () => useContext(CloseContext);

export default function Dialog({
  title,
  children,
  open,
  onClose,
  onClosed,
  variant = "drawer",
}: {
  title: string;
  children: ReactNode;
  open: boolean;
  onClose: () => void;
  onClosed?: () => void;
  variant?: "modal" | "drawer";
}) {
  const { requestLeave } = useLeaveGuard();
  const close = () => requestLeave(onClose);
  const isDrawer = variant === "drawer";

  return (
    <CloseContext.Provider value={close}>
      <Primitive.Root
        open={open}
        onOpenChange={(next, details) => {
          if (!next) {
            details.cancel();
            close();
          }
        }}
        onOpenChangeComplete={(next) => {
          if (!next) onClosed?.();
        }}
      >
        <Primitive.Portal>
          <Primitive.Backdrop
            className={isDrawer ? "ent-drawer-scrim" : "ent-confirm-scrim"}
          />
          <Primitive.Viewport
            className={isDrawer ? "ent-drawer-viewport" : "ent-confirm-viewport"}
          >
            <Primitive.Popup
              className={isDrawer ? "ent-drawer-popup" : "ent-confirm-card"}
              aria-describedby={undefined}
            >
              <header className="ent-drawer-header">
                <Primitive.Title>{title}</Primitive.Title>
                <Primitive.Close className="ent-drawer-close" aria-label="Fechar">
                  ×
                </Primitive.Close>
              </header>
              <div className="ent-drawer-body">{children}</div>
            </Primitive.Popup>
          </Primitive.Viewport>
        </Primitive.Portal>
      </Primitive.Root>
    </CloseContext.Provider>
  );
}

export function DialogCancel() {
  const close = useDialogClose();
  return (
    <button type="button" className="ent-btn-secondary" onClick={() => close?.()}>
      Cancelar
    </button>
  );
}
