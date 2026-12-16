import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { productService } from "../services/productService";
import {
  stockMovementService,
  stockMovementsChanged,
  type StockMovementFilters,
} from "../services/stockMovementService";
import { useResource } from "../hooks/useResource";
import Pagination from "../components/Pagination";
import { dateTime } from "../utils/format";
import RetryMessage from "../components/RetryMessage";
import "../styles/dashboard.css";
import "../styles/orders.css";

const TYPE_OPTIONS = [
  { value: "", label: "Todos os tipos" },
  { value: "ENTRADA", label: "Entradas" },
  { value: "SAIDA", label: "Saídas" },
];

export default function StockMovementsPage() {
  const location = useLocation();
  const [filters, setFilters] = useState<StockMovementFilters>({});
  const [page, setPage] = useState(1);
  const [typeOpen, setTypeOpen] = useState(false);
  const typeAnchorRef = useRef<HTMLDivElement>(null);

  const movementsLoader = useCallback(
    () => stockMovementService.findAll(filters),
    [filters],
  );
  const movements = useResource(movementsLoader, [], stockMovementsChanged);
  const products = useResource(
    useCallback(() => productService.findAll(), []),
    [],
    stockMovementsChanged,
  );

  useEffect(() => {
    if (!typeOpen) return;
    function onOutside(e: MouseEvent) {
      if (typeAnchorRef.current && !typeAnchorRef.current.contains(e.target as Node)) {
        setTypeOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setTypeOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [typeOpen]);

  const safePage = Math.min(
    page,
    Math.max(1, Math.ceil(movements.data.length / 10)),
  );
  const pageSlice = movements.data.slice((safePage - 1) * 10, safePage * 10);

  const entries = movements.data.filter((m) => m.tipo === "ENTRADA").length;
  const exits = movements.data.filter((m) => m.tipo === "SAIDA").length;
  const criticalCount = products.data.filter((p) => p.estoque <= 5).length;

  function updateFilter(field: keyof StockMovementFilters, value: string) {
    setPage(1);
    setFilters((current) => ({ ...current, [field]: value }));
  }

  const currentTypeLabel =
    TYPE_OPTIONS.find((opt) => opt.value === (filters.tipo || ""))?.label ||
    "Todos os tipos";

  return (
    <div className="ent-orders">
      {/* KPI STRIP (4 cards matching Figma 06 — Estoque) */}
      <div className="ent-kpi-grid-4">
        <div className="ent-kpi is-hero">
          <span className="ent-kpi-label">Movimentações</span>
          <div className="ent-kpi-val">{movements.data.length}</div>
          <div className="ent-kpi-sub">
            <span className="is-blue">Total no período</span>
          </div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Entradas</span>
          <div className="ent-kpi-val is-ok">+{entries}</div>
          <div className="ent-kpi-sub is-green">Reposições e estornos</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Saídas</span>
          <div className="ent-kpi-val is-danger">-{exits}</div>
          <div className="ent-kpi-sub is-red">Baixas automáticas de pedidos</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Críticos</span>
          <div className={`ent-kpi-val ${criticalCount > 0 ? "is-danger" : "is-ok"}`}>
            {criticalCount === 1 ? "1 item" : `${criticalCount} itens`}
          </div>
          <div className={`ent-kpi-sub ${criticalCount > 0 ? "is-red" : "is-green"}`}>
            {criticalCount > 0 ? "Abaixo do mínimo (≤ 5 un)" : "Tudo abastecido"}
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="ent-filter-bar">
        <select
          className="ent-filter-select"
          aria-label="Filtrar por produto"
          value={filters.produtoId || ""}
          onChange={(e) => updateFilter("produtoId", e.target.value)}
        >
          <option value="">Todos os produtos</option>
          {products.data.map((product) => (
            <option key={product.id} value={product.id}>
              {product.nome}
            </option>
          ))}
        </select>

        <div className="ent-filter-popover-anchor" ref={typeAnchorRef}>
          <button
            type="button"
            className="ent-btn-secondary"
            aria-expanded={typeOpen}
            onClick={() => setTypeOpen((v) => !v)}
          >
            <span>Tipo:</span>
            <strong>{currentTypeLabel}</strong>
            <span aria-hidden="true">▾</span>
          </button>
          <div className={`ent-filter-popover ${typeOpen ? "is-open" : ""}`} role="listbox">
            {TYPE_OPTIONS.map((opt) => {
              const selected = (filters.tipo || "") === opt.value;
              return (
                <button
                  key={opt.value || "all"}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`ent-filter-opt ${selected ? "is-selected" : ""}`}
                  onClick={() => {
                    updateFilter("tipo", opt.value);
                    setTypeOpen(false);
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
          className="ent-filter-input"
          type="date"
          aria-label="Data inicial"
          value={filters.inicio || ""}
          onChange={(e) => updateFilter("inicio", e.target.value)}
        />
        <input
          className="ent-filter-input"
          type="date"
          aria-label="Data final"
          value={filters.fim || ""}
          onChange={(e) => updateFilter("fim", e.target.value)}
        />

        {Object.values(filters).some(Boolean) && (
          <button
            type="button"
            className="ent-btn-secondary"
            onClick={() => {
              setFilters({});
              setPage(1);
            }}
          >
            Limpar filtros
          </button>
        )}
      </div>

      {/* MOVEMENTS TABLE */}
      <section className="ent-card">
        <div className="ent-card-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="ent-card-title">Movimentações recentes</h2>
            <p className="ent-card-sub">
              Entradas manuais e saídas automáticas por pedido
            </p>
          </div>
        </div>

        {(movements.error || products.error) && (
          <RetryMessage
            message={movements.error || products.error}
            onRetry={() => {
              if (movements.error) void movements.reload();
              if (products.error) void products.reload();
            }}
          />
        )}

        {movements.loading ? (
          <p className="ent-loading" role="status">Carregando movimentações…</p>
        ) : movements.data.length === 0 ? (
          <div className="ent-empty">Nenhuma movimentação encontrada.</div>
        ) : (
          <>
            <div className="ent-table-scroll">
              <table className="ent-table">
                <thead>
                  <tr>
                    <th>Produto</th>
                    <th>Tipo</th>
                    <th>Quantidade</th>
                    <th>Data</th>
                    <th>Observação</th>
                    <th>Pedido</th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map((m) => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 500 }}>{m.produtoNome}</td>
                      <td>
                        <span
                          className={`ent-status-pill ${
                            m.tipo === "ENTRADA" ? "status-enviado" : "status-cancelado"
                          }`}
                        >
                          {m.tipo === "ENTRADA" ? "Entrada" : "Saída"}
                        </span>
                      </td>
                      <td
                        className="ent-money"
                        style={{
                          fontWeight: 600,
                          color: m.tipo === "ENTRADA" ? "#15803d" : "#dc2626",
                        }}
                      >
                        {m.tipo === "ENTRADA" ? `+${m.quantidade}` : `-${m.quantidade}`} un
                      </td>
                      <td style={{ color: "var(--ent-ink-muted)" }}>
                        {dateTime(m.dataMovimentacao)}
                      </td>
                      <td>{m.descricao || "—"}</td>
                      <td>
                        {m.pedidoId ? (
                          <Link
                            className="ent-order-link"
                            to={`/pedidos/${m.pedidoId}`}
                            state={{ backgroundLocation: location }}
                          >
                            #{m.pedidoId}
                          </Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safePage}
              total={movements.data.length}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
