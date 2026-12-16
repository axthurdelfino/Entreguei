import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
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
import { dateTime, money, today } from "../utils/format";
import "../styles/dashboard.css";
import "../styles/orders.css";

const STATUS_OPTIONS = [
  { value: "", label: "Todos" },
  { value: "PENDENTE", label: "Pendente" },
  { value: "PAGO", label: "Pago" },
  { value: "ENVIADO", label: "Enviado" },
  { value: "CANCELADO", label: "Cancelado" },
];

export default function OrdersPage() {
  const [filters, setFilters] = useState<OrderFilters>({});
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusOpen, setStatusOpen] = useState(false);
  const statusAnchorRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  const loader = useCallback(() => orderService.findAll(filters), [filters]);
  const {
    data: orders,
    error,
    loading,
    reload,
  } = useResource(loader, [], ordersChanged);

  useEffect(() => {
    if (!statusOpen) return;
    function onOutside(e: MouseEvent) {
      if (statusAnchorRef.current && !statusAnchorRef.current.contains(e.target as Node)) {
        setStatusOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setStatusOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [statusOpen]);

  const filtered = orders.filter((o) =>
    `${o.id} ${o.clienteNome}`.toLowerCase().includes(search.toLowerCase()),
  );
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / 10)));
  const pageSlice = filtered.slice((safePage - 1) * 10, safePage * 10);

  function filter(field: keyof OrderFilters, value: string) {
    setPage(1);
    setFilters((f) => ({ ...f, [field]: value }));
  }

  const currentStatusLabel =
    STATUS_OPTIONS.find((opt) => opt.value === (filters.status || ""))?.label ||
    "Todos";

  const totalAmount = filtered.reduce((sum, o) => sum + o.valorTotal, 0);
  const todayCount = filtered.filter((o) => o.dataPedido.startsWith(today())).length;
  const pendingCount = filtered.filter((o) => o.status === "PENDENTE").length;

  return (
    <div className="ent-orders">
      {/* KPI STRIP */}
      <div className="ent-kpi-grid-4">
        <div className="ent-kpi is-hero">
          <span className="ent-kpi-label">Valor em pedidos</span>
          <div className="ent-kpi-val">{money(totalAmount)}</div>
          <div className="ent-kpi-sub">
            <span className="is-blue">{filtered.length} no filtro atual</span>
          </div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Pedidos filtrados</span>
          <div className="ent-kpi-val">{filtered.length}</div>
          <div className="ent-kpi-sub">Total retornado pela API</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Hoje nos resultados</span>
          <div className="ent-kpi-val">{todayCount}</div>
          <div className="ent-kpi-sub is-green">Registrados hoje</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Pendentes</span>
          <div className="ent-kpi-val">{pendingCount}</div>
          <div className="ent-kpi-sub">Aguardando confirmação</div>
        </div>
      </div>

      {/* FILTER BAR (#4 origin-anchored Status Popover) */}
      <div className="ent-filter-bar">
        <input
          className="ent-filter-input is-search"
          aria-label="Buscar por nome ou pedido"
          placeholder="Buscar por cliente ou #pedido…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <div className="ent-filter-popover-anchor" ref={statusAnchorRef}>
          <button
            type="button"
            className="ent-btn-secondary"
            aria-expanded={statusOpen}
            onClick={() => setStatusOpen((v) => !v)}
          >
            <span>Status:</span>
            <strong>{currentStatusLabel}</strong>
            <span aria-hidden="true">▾</span>
          </button>
          <div className={`ent-filter-popover ${statusOpen ? "is-open" : ""}`} role="listbox">
            {STATUS_OPTIONS.map((opt) => {
              const selected = (filters.status || "") === opt.value;
              return (
                <button
                  key={opt.value || "all"}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`ent-filter-opt ${selected ? "is-selected" : ""}`}
                  onClick={() => {
                    filter("status", opt.value);
                    setStatusOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {selected && <span>✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <input
          className="ent-filter-input is-num"
          type="number"
          min="1"
          step="1"
          aria-label="ID do cliente"
          placeholder="ID cliente"
          value={filters.clienteId || ""}
          onChange={(e) => filter("clienteId", e.target.value)}
        />
        <input
          className="ent-filter-input is-num"
          type="number"
          min="0"
          step="0.01"
          aria-label="Valor mínimo"
          placeholder="Mín (R$)"
          value={filters.minPrice || ""}
          onChange={(e) => filter("minPrice", e.target.value)}
        />
        <input
          className="ent-filter-input is-num"
          type="number"
          min="0"
          step="0.01"
          aria-label="Valor máximo"
          placeholder="Máx (R$)"
          value={filters.maxPrice || ""}
          onChange={(e) => filter("maxPrice", e.target.value)}
        />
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
          <Link
            className="ent-cta-primary"
            to="/pedidos/novo"
            state={{ backgroundLocation: location }}
            style={{ textDecoration: "none" }}
          >
            + Novo pedido
          </Link>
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
                    <th>Total</th>
                    <th>Status</th>
                    <th>Pagamento</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map((o) => (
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
                        {dateTime(o.dataPedido)}
                      </td>
                      <td className="ent-money">{money(o.valorTotal)}</td>
                      <td>
                        <StatusBadge status={o.status} />
                      </td>
                      <td>
                        <span className="ent-pay-tag">{o.paymentMethod}</span>
                      </td>
                      <td>
                        <div className="ent-row-actions">
                          <Link
                            className="ent-btn-secondary"
                            style={{ height: 32, padding: "0 12px", fontSize: 12.5, textDecoration: "none" }}
                            state={{ backgroundLocation: location }}
                            to={`/pedidos/${o.id}`}
                          >
                            Detalhes
                          </Link>
                          <InvoiceButton pedido={o} />
                        </div>
                      </td>
                    </tr>
                  ))}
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
