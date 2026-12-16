import { useState } from "react";
import { toast } from "sonner";
import type { Order } from "../types";
import { baixarInvoicePdf } from "../utils/invoice";

export default function InvoiceButton({ pedido }: { pedido: Order }) {
  const [busy, setBusy] = useState(false);

  function download() {
    setBusy(true);
    try {
      baixarInvoicePdf(pedido);
      toast.success("PDF do pedido baixado.");
    } catch {
      toast.error("Não foi possível gerar o PDF do pedido.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="ent-btn-secondary"
      style={{ height: 32, padding: "0 12px", fontSize: 12.5 }}
      disabled={busy}
      title="Gerar e baixar o recibo em PDF"
      aria-label={`Baixar PDF do pedido #${pedido.id}`}
      onClick={download}
    >
      {busy ? "Gerando…" : "PDF"}
    </button>
  );
}
