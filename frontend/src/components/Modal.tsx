import { useEffect, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Dialog from "./Dialog";
import { useLeaveGuard } from "../contexts/LeaveGuardContext";
import "../styles/orders.css";

export default function Modal({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { complete } = useLeaveGuard();

  // Trigger open on next animation frame so the right-edge drawer glides in smoothly
  useEffect(() => {
    const id = window.requestAnimationFrame(() => setOpen(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <Dialog
      title={title}
      open={open}
      variant="drawer"
      onClose={() => setOpen(false)}
      onClosed={() => complete(() => navigate(-1))}
    >
      {children}
    </Dialog>
  );
}
