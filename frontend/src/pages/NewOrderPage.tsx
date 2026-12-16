import { type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import type { PaymentMethod } from "../types";
import { useNewOrder } from "../hooks/useNewOrder";
import { money } from "../utils/format";
import { useFormGuard, useLeaveGuard } from "../contexts/LeaveGuardContext";
import { useDialogClose } from "../components/Dialog";
import "../styles/orders.css";

export default function NewOrderPage() {
  const navigate = useNavigate();
  const {
    clients,
    products,
    clienteId,
    setClienteId,
    paymentMethod,
    setPaymentMethod,
    lines,
    productId,
    setProductId,
    quantity,
    setQuantity,
    error,
    total,
    addProduct,
    removeProduct,
    saving,
    loading,
    save,
  } = useNewOrder();
  const { complete } = useLeaveGuard();
  const close = useDialogClose();

  useFormGuard({
    dirty: Boolean(
      clienteId ||
        productId ||
        lines.length ||
        quantity !== 1 ||
        paymentMethod !== "PIX",
    ),
    busy: saving,
  });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const order = await save();
    if (order) {
      toast.success(`Pedido #${order.id} criado com sucesso.`);
      complete(() => navigate("/pedidos/" + order.id));
    }
  }

  return (
    <form className="ent-detail-stack" onSubmit={submit}>
      {error && (
        <div className="ent-error-msg" role="alert">
          {error}
        </div>
      )}
      {loading && (
        <p className="ent-loading" role="status" style={{ padding: "12px 0" }}>
          Carregando clientes e produtos…
        </p>
      )}

      <fieldset
        disabled={saving}
        style={{ border: 0, padding: 0, margin: 0, minWidth: 0, display: "flex", flexDirection: "column", gap: 16 }}
      >
        <div className="ent-detail-card">
          <div className="ent-form-grid-2">
            <div className="ent-form-field">
              <label htmlFor="new-order-client">Cliente</label>
              <select
                id="new-order-client"
                aria-label="Cliente"
                value={clienteId}
                onChange={(e) => setClienteId(e.target.value)}
              >
                <option value="">Selecione um cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.nome}
                  </option>
                ))}
              </select>
            </div>
            <div className="ent-form-field">
              <label htmlFor="new-order-pay">Forma de pagamento</label>
              <select
                id="new-order-pay"
                aria-label="Forma de pagamento"
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as PaymentMethod)
                }
              >
                <option value="PIX">PIX</option>
                <option value="CARTAO">Cartão</option>
                <option value="DINHEIRO">Dinheiro</option>
              </select>
            </div>
          </div>
        </div>

        <div className="ent-detail-card">
          <div style={{ fontSize: 14, fontWeight: 600, color: "var(--ent-ink)" }}>
            Itens do pedido
          </div>
          <div className="ent-add-row">
            <div className="ent-form-field">
              <select
                aria-label="Produto"
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
              >
                <option value="">Adicionar produto</option>
                {products.map((product) => (
                  <option
                    key={product.id}
                    value={product.id}
                    disabled={product.estoque < 1}
                  >
                    {product.nome} — {money(product.preco)}
                    {product.estoque < 1
                      ? " · sem estoque"
                      : ` · est: ${product.estoque}`}
                  </option>
                ))}
              </select>
            </div>
            <div className="ent-form-field">
              <input
                aria-label="Quantidade"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={quantity}
                onFocus={(e) => {
                  if (e.currentTarget.value === "0") setQuantity("");
                }}
                onChange={(e) =>
                  setQuantity(e.target.value === "" ? "" : Number(e.target.value))
                }
              />
            </div>
            <button
              type="button"
              className="ent-btn-secondary"
              style={{ height: 40 }}
              onClick={addProduct}
            >
              + Adicionar
            </button>
          </div>

          {lines.length === 0 ? (
            <div className="ent-empty" style={{ padding: "18px 8px" }}>
              Nenhum item adicionado. Selecione um produto acima.
            </div>
          ) : (
            <div className="ent-table-scroll">
              <table className="ent-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Qtd</th>
                    <th>Total</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => {
                    const product = products.find((p) => p.id === line.produtoId);
                    return (
                      <tr key={line.produtoId}>
                        <td style={{ fontWeight: 500 }}>{product?.nome}</td>
                        <td className="ent-money">{line.quantidade}</td>
                        <td className="ent-money">
                          {money((product?.preco || 0) * line.quantidade)}
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <button
                            type="button"
                            className="ent-icon-del"
                            aria-label={`Remover ${product?.nome}`}
                            onClick={() => removeProduct(line.produtoId)}
                          >
                            ×
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="ent-total-strip">
          <span>Total do pedido</span>
          <strong>{money(total)}</strong>
        </div>
      </fieldset>

      <div className="ent-form-foot">
        <button
          type="button"
          className="ent-btn-secondary"
          onClick={() => (close ? close() : navigate("/pedidos"))}
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="ent-cta-primary"
          disabled={saving || loading}
        >
          {saving ? "Salvando…" : "Criar pedido"}
        </button>
      </div>
    </form>
  );
}
