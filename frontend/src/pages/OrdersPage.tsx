import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import {
  orderService,
  ordersChanged,
  type OrderFilters,
} from "../services/orderService";
import { useResource } from "../hooks/useResource";
import Pagination from "../components/Pagination";
import RetryMessage from "../components/RetryMessage";
import StatusBadge from "../components/StatusBadge";
import InvoiceButton from "../components/InvoiceButton";
import { money, paymentLabel, shortDateTime } from "../utils/format";
import "../styles/dashboard.css";
import "../styles/orders.css";

const STATUS_CHIPS = [
  { value: "", label: "Todos" },
  { value: "PAGO", label: "Pago" },
  { value: "PENDENTE", label: "Pendente" },
  { value: "ENVIADO", label: "Entregue" },
  { value: "CANCELADO", label: "Cancelado" },
];

export default function OrdersPage() {
  const [filters, setFilters] = useState<OrderFilters>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [advOpen, setAdvOpen] = useState(false);
  const advAnchorRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const loader = useCallback(() => orderService.findAll(filters), [filters]);
  const {
    data: orders,
    error,
    loading,
    reload,
  } = useResource(loader, [], ordersChanged);

  useEffect(() => {
    if (!advOpen) return;
    function onOutside(e: MouseEvent) {
      if (advAnchorRef.current && !advAnchorRef.current.contains(e.target as Node)) {
        setAdvOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setAdvOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [advOpen]);

  const filtered = orders.filter((o) =>
    `${o.id} ${o.clienteNome}`.toLowerCase().includes(search.toLowerCase()),
  );
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / 10)));
  const pageSlice = filtered.slice((safePage - 1) * 10, safePage * 10);

  function filter(field: keyof OrderFilters, value: string) {
    setPage(1);
    setFilters((f) => ({ ...f, [field]: value }));
  }

  // Export CSV triggered from Topbar "Exportar" button (matching Figma 03 — Pedidos)
  const exportCsv = useCallback(() => {
    const cell = (v: unknown) =>
      '"' +
      String(v)
        .replace(/^(\s*[=+@-]|[\t\r\n])/, "'$1")
        .replace(/"/g, '""') +
      '"';
    const rows = [
      ["Pedido", "Cliente", "Data", "Itens", "Status", "Pagamento", "Total"],
      ...filtered.map((o) => [
        o.id,
        o.clienteNome,
        o.dataPedido,
        o.items.reduce((s, i) => s + i.quantidade, 0),
        o.status,
        o.paymentMethod,
        o.valorTotal.toFixed(2),
      ]),
    ];
    const url = URL.createObjectURL(
      new Blob(
        ["\uFEFF" + rows.map((row) => row.map(cell).join(";")).join("\r\n")],
        { type: "text/csv;charset=utf-8" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "entreguei-pedidos.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("Pedidos exportados em CSV.");
  }, [filtered]);

  useEffect(() => {
    window.addEventListener("entreguei:export-orders", exportCsv);
    return () => window.removeEventListener("entreguei:export-orders", exportCsv);
  }, [exportCsv]);

  const totalAmount = filtered.reduce((sum, o) => sum + o.valorTotal, 0);
  const paidCount = filtered.filter((o) => o.status === "PAGO").length;
  const pendingCount = filtered.filter((o) => o.status === "PENDENTE").length;
  const deliveredCount = filtered.filter((o) => o.status === "ENVIADO").length;
  const activeAdvCount = [filters.clienteId, filters.minPrice, filters.maxPrice].filter(Boolean).length;

  return (
    <div className="ent-orders">
      {/* KPI STRIP — Exact Figma color hierarchy */}
      <div className="ent-kpi-grid-4">
        <div className="ent-kpi is-hero">
          <span className="ent-kpi-label">Valor em pedidos</span>
          <div className="ent-kpi-val">{money(totalAmount)}</div>
          <div className="ent-kpi-sub">
            <span className="is-blue">
              {filtered.length} {filtered.length === 1 ? "pedido no período" : "pedidos no período"}
            </span>
          </div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Pagos</span>
          <div className="ent-kpi-val is-blue">{paidCount}</div>
          <div className="ent-kpi-sub is-blue">Prontos para envio</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Pendentes</span>
          <div className="ent-kpi-val is-amber">{pendingCount}</div>
          <div className="ent-kpi-sub is-amber">Aguardando pagamento</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Entregues</span>
          <div className="ent-kpi-val is-ok">{deliveredCount}</div>
          <div className="ent-kpi-sub is-green">Concluídos no período</div>
        </div>
      </div>

      {/* FILTER BAR — Sleek Figma pill chips + compact advanced filter popover */}
      <div className="ent-filter-bar">
        <input
          className="ent-filter-input is-search"
          aria-label="Filtrar por # ou cliente"
          placeholder="Filtrar por # ou cliente…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <div className="ent-chip-group" role="tablist" aria-label="Filtrar por status">
          {STATUS_CHIPS.map((chip) => {
            const active = (filters.status || "") === chip.value;
            return (
              <button
                key={chip.value || "all"}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ent-chip ${active ? "is-active" : ""}`}
                onClick={() => filter("status", chip.value)}
              >
                {chip.value === "" ? `${chip.label} (${orders.length})` : chip.label}
              </button>
            );
          })}
        </div>

        <div className="ent-filter-popover-anchor" ref={advAnchorRef}>
          <button
            type="button"
            className="ent-btn-secondary"
            style={{ height: 34, fontSize: 12.5 }}
            aria-expanded={advOpen}
            onClick={() => setAdvOpen((v) => !v)}
          >
            <span>Filtros{activeAdvCount > 0 ? ` (${activeAdvCount})` : ""}</span>
            <span aria-hidden="true">▾</span>
          </button>
          <div className={`ent-filter-popover is-right ${advOpen ? "is-open" : ""}`}>
            <div className="ent-form-field">
              <label htmlFor="ord-filter-client">ID do cliente</label>
              <input
                id="ord-filter-client"
                type="number"
                min="1"
                step="1"
                placeholder="Ex: 1"
                value={filters.clienteId || ""}
                onChange={(e) => filter("clienteId", e.target.value)}
              />
            </div>
            <div className="ent-form-grid-2">
              <div className="ent-form-field">
                <label htmlFor="ord-filter-min">Mín (R$)</label>
                <input
                  id="ord-filter-min"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  value={filters.minPrice || ""}
                  onChange={(e) => filter("minPrice", e.target.value)}
                />
              </div>
              <div className="ent-form-field">
                <label htmlFor="ord-filter-max">Máx (R$)</label>
                <input
                  id="ord-filter-max"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="9999"
                  value={filters.maxPrice || ""}
                  onChange={(e) => filter("maxPrice", e.target.value)}
                />
              </div>
            </div>
            {activeAdvCount > 0 && (
              <button
                type="button"
                className="ent-btn-secondary"
                style={{ width: "100%", justifyContent: "center", height: 32 }}
                onClick={() => {
                  setFilters((f) => ({ status: f.status }));
                  setAdvOpen(false);
                }}
              >
                Limpar filtros avançados
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ORDERS TABLE CARD */}
      <section className="ent-card">
        <div className="ent-card-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="ent-card-title">Todos os pedidos</h2>
            <p className="ent-card-sub">
              Mostrando {pageSlice.length} de {filtered.length} pedidos registrados
            </p>
          </div>
          <span className="ent-soft-tag is-blue">Atualizado agora</span>
        </div>

        {error && <RetryMessage message={error} onRetry={() => reload()} />}
        {loading ? (
          <p className="ent-loading" role="status">Carregando pedidos…</p>
        ) : filtered.length === 0 ? (
          <div className="ent-empty">Nenhum pedido encontrado para os filtros aplicados.</div>
        ) : (
          <>
            <div className="ent-table-scroll">
              <table className="ent-table">
                <thead>
                  <tr>
                    <th>Pedido</th>
                    <th>Cliente</th>
                    <th>Data</th>
                    <th>Itens</th>
                    <th>Valor</th>
                    <th>Status</th>
                    <th>Pagamento</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map((o) => {
                    const qty = o.items.reduce((s, i) => s + i.quantidade, 0);
                    return (
                      <tr key={o.id}>
                        <td>
                          <Link
                            className="ent-order-link"
                            state={{ backgroundLocation: location }}
                            to={`/pedidos/${o.id}`}
                          >
                            #{o.id}
                          </Link>
                        </td>
                        <td style={{ fontWeight: 500 }}>
                          {o.clienteNome || `Cliente #${o.clienteId}`}
                        </td>
                        <td style={{ color: "var(--ent-ink-muted)" }}>
                          {shortDateTime(o.dataPedido)}
                        </td>
                        <td className="ent-money" style={{ color: "var(--ent-ink-muted)" }}>
                          {qty} un
                        </td>
                        <td className="ent-money">{money(o.valorTotal)}</td>
                        <td>
                          <StatusBadge status={o.status} />
                        </td>
                        <td>
                          <span className="ent-pay-tag">
                            {paymentLabel(o.paymentMethod)}
                          </span>
                        </td>
                        <td>
                          <div className="ent-row-actions">
                            <Link
                              className="ent-btn-secondary"
                              style={{ height: 30, padding: "0 11px", fontSize: 12, textDecoration: "none" }}
                              state={{ backgroundLocation: location }}
                              to={`/pedidos/${o.id}`}
                            >
                              Detalhes
                            </Link>
                            <InvoiceButton pedido={o} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safePage}
              total={filtered.length}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
