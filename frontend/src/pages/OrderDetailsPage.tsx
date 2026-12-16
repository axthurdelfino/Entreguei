import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { orderService } from "../services/orderService";
import { errorMessage, useResource } from "../hooks/useResource";
import type { Order, OrderStatus } from "../types";
import { dateTime, money } from "../utils/format";
import StatusBadge from "../components/StatusBadge";
import HoldConfirmButton from "../components/HoldConfirmButton";
import { useFormGuard } from "../contexts/LeaveGuardContext";
import { useDialogClose } from "../components/Dialog";
import "../styles/orders.css";

const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDENTE: ["PAGO", "CANCELADO"],
  PAGO: ["ENVIADO"],
  ENVIADO: [],
  CANCELADO: [],
};

export default function OrderDetailsPage() {
  const { id } = useParams();
  const inDrawer = Boolean(useDialogClose());
  const loader = useCallback(() => orderService.findById(Number(id)), [id]);
  const {
    data: order,
    loading,
    error,
    reload,
  } = useResource<Order | null>(loader, null);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");
  useFormGuard({ dirty: false, busy });

  async function applyStatus(status: OrderStatus) {
    if (!order) return;
    setBusy(true);
    setFailure("");
    try {
      await orderService.updateStatus(order.id, status);
      await reload(true);
      toast.success(
        status === "CANCELADO"
          ? `Pedido #${order.id} cancelado e estornado.`
          : `Pedido #${order.id} atualizado para ${status}.`,
      );
    } catch (e) {
      setFailure(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ent-detail-stack">
      {!inDrawer && (
        <div className="ent-card-head" style={{ marginBottom: 0 }}>
          <div>
            <h2 className="ent-card-title" style={{ fontSize: 22 }}>
              Pedido #{id}
            </h2>
          </div>
          <Link className="ent-btn-secondary" to="/pedidos" style={{ textDecoration: "none" }}>
            ← Voltar aos pedidos
          </Link>
        </div>
      )}

      {(error || failure) && (
        <p role="alert" className="ent-error-msg">
          {error || failure}
        </p>
      )}

      {loading ? (
        <p className="ent-loading" role="status">Carregando pedido…</p>
      ) : (
        order && (
          <>
            <div className="ent-detail-card">
              <div className="ent-detail-head">
                <div>
                  <div style={{ fontSize: 17, fontWeight: 600, color: "var(--ent-ink)" }}>
                    {order.clienteNome || `Cliente #${order.clienteId}`}
                  </div>
                  <div style={{ fontSize: 13, color: "var(--ent-ink-muted)", marginTop: 3 }}>
                    Pedido #{order.id} · {dateTime(order.dataPedido)} ·{" "}
                    <span className="ent-pay-tag">{order.paymentMethod}</span>
                  </div>
                </div>
                <StatusBadge status={order.status} />
              </div>

              {transitions[order.status].length > 0 && (
                <div className="ent-detail-actions">
                  {transitions[order.status].map((nextStatus) =>
                    nextStatus === "CANCELADO" ? (
                      <HoldConfirmButton
                        key={nextStatus}
                        label="Segure p/ cancelar"
                        holdingLabel="Cancelando pedido…"
                        disabled={busy}
                        onConfirm={() => void applyStatus("CANCELADO")}
                      />
                    ) : (
                      <button
                        key={nextStatus}
                        type="button"
                        className="ent-cta-primary"
                        style={{ height: 36, fontSize: 13 }}
                        disabled={busy}
                        onClick={() => void applyStatus(nextStatus)}
                      >
                        {nextStatus === "PAGO"
                          ? "Marcar como pago"
                          : "Marcar como enviado"}
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>

            <div className="ent-table-scroll">
              <table className="ent-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Qtd</th>
                    <th>Unitário</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.produtoId}>
                      <td style={{ fontWeight: 500 }}>{item.produtoNome}</td>
                      <td className="ent-money">{item.quantidade}</td>
                      <td className="ent-money">{money(item.precoUnitario)}</td>
                      <td className="ent-money">{money(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ent-total-strip">
              <span>Total do pedido</span>
              <strong>{money(order.valorTotal)}</strong>
            </div>
          </>
        )
      )}
    </div>
  );
}
