import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { productService } from "../services/productService";
import {
  stockMovementService,
  stockMovementsChanged,
  type StockMovementFilters,
} from "../services/stockMovementService";
import { useResource } from "../hooks/useResource";
import Pagination from "../components/Pagination";
import { shortDateTime } from "../utils/format";
import RetryMessage from "../components/RetryMessage";
import "../styles/dashboard.css";
import "../styles/orders.css";

export default function StockMovementsPage() {
  const location = useLocation();
  const [filters, setFilters] = useState<StockMovementFilters>({});
  const [page, setPage] = useState(1);
  const [advOpen, setAdvOpen] = useState(false);
  const advAnchorRef = useRef<HTMLDivElement>(null);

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

  const stockByProduct = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of products.data) map.set(p.id, p.estoque);
    return map;
  }, [products.data]);

  const safePage = Math.min(
    page,
    Math.max(1, Math.ceil(movements.data.length / 10)),
  );
  const pageSlice = movements.data.slice((safePage - 1) * 10, safePage * 10);

  const entries = movements.data.filter((m) => m.tipo === "ENTRADA").length;
  const exits = movements.data.filter((m) => m.tipo === "SAIDA").length;
  const criticalCount = products.data.filter((p) => p.estoque <= 5).length;
  const advCount = [filters.produtoId, filters.inicio, filters.fim].filter(Boolean).length;

  function updateFilter(field: keyof StockMovementFilters, value: string) {
    setPage(1);
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <div className="ent-orders">
      {/* KPI STRIP — Exact Figma colors (SAÍDAS in Navy, CRÍTICOS in Red) */}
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
          <div className="ent-kpi-sub is-green">Reposições confirmadas</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Saídas</span>
          <div className="ent-kpi-val">-{exits}</div>
          <div className="ent-kpi-sub">Baixas automáticas de pedidos</div>
        </div>
        <div className="ent-kpi">
          <span className="ent-kpi-label">Críticos</span>
          <div className={`ent-kpi-val ${criticalCount > 0 ? "is-danger" : "is-ok"}`}>
            {criticalCount === 1 ? "1 item" : `${criticalCount} itens`}
          </div>
          <div className={`ent-kpi-sub ${criticalCount > 0 ? "is-red" : "is-green"}`}>
            {criticalCount > 0 ? "Abaixo do mínimo configurado" : "Tudo abastecido"}
          </div>
        </div>
      </div>

      {/* MOVEMENTS CARD — Figma header pills (Todas | Entradas | Saídas) + compact filter popover */}
      <section className="ent-card">
        <div className="ent-card-head" style={{ marginBottom: 16, alignItems: "center" }}>
          <div>
            <h2 className="ent-card-title">Movimentações recentes</h2>
            <p className="ent-card-sub">
              Entradas manuais e saídas automáticas por pedido
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div className="ent-chip-group" role="tablist" aria-label="Filtrar movimentações">
              {[
                { value: "", label: `Todas (${movements.data.length})` },
                { value: "ENTRADA", label: "Entradas" },
                { value: "SAIDA", label: "Saídas" },
              ].map((chip) => {
                const active = (filters.tipo || "") === chip.value;
                return (
                  <button
                    key={chip.value || "all"}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`ent-chip ${active ? "is-active" : ""}`}
                    onClick={() => updateFilter("tipo", chip.value)}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="ent-filter-popover-anchor" ref={advAnchorRef}>
              <button
                type="button"
                className="ent-btn-secondary"
                style={{ height: 32, fontSize: 12.5 }}
                aria-expanded={advOpen}
                onClick={() => setAdvOpen((v) => !v)}
              >
                <span>Filtros{advCount > 0 ? ` (${advCount})` : ""}</span>
                <span aria-hidden="true">▾</span>
              </button>
              <div className={`ent-filter-popover is-right ${advOpen ? "is-open" : ""}`}>
                <div className="ent-form-field">
                  <label htmlFor="stk-prod">Produto</label>
                  <select
                    id="stk-prod"
                    value={filters.produtoId || ""}
                    onChange={(e) => updateFilter("produtoId", e.target.value)}
                  >
                    <option value="">Todos os produtos</option>
                    {products.data.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.nome}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ent-form-field">
                  <label htmlFor="stk-from">De</label>
                  <input
                    id="stk-from"
                    type="date"
                    value={filters.inicio || ""}
                    onChange={(e) => updateFilter("inicio", e.target.value)}
                  />
                </div>
                <div className="ent-form-field">
                  <label htmlFor="stk-to">Até</label>
                  <input
                    id="stk-to"
                    type="date"
                    value={filters.fim || ""}
                    onChange={(e) => updateFilter("fim", e.target.value)}
                  />
                </div>
                {advCount > 0 && (
                  <button
                    type="button"
                    className="ent-btn-secondary"
                    style={{ width: "100%", justifyContent: "center", height: 32 }}
                    onClick={() => {
                      setFilters((f) => ({ tipo: f.tipo }));
                      setAdvOpen(false);
                    }}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </div>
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
                    <th>Origem</th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map((m) => {
                    const currentStock = stockByProduct.get(m.produtoId);
                    return (
                      <tr key={m.id}>
                        <td>
                          <div style={{ fontWeight: 500 }}>{m.produtoNome}</div>
                          {currentStock !== undefined && (
                            <div style={{ fontSize: 12, color: "var(--ent-ink-subtle)" }}>
                              Saldo atual: {currentStock} un
                            </div>
                          )}
                        </td>
                        <td>
                          <span
                            className={`ent-soft-tag ${
                              m.tipo === "ENTRADA" ? "is-green" : "is-red"
                            }`}
                          >
                            {m.tipo === "ENTRADA" ? "Entrada" : "Saída"}
                          </span>
                        </td>
                        <td
                          className="ent-money"
                          style={{
                            fontWeight: 500,
                            color:
                              m.tipo === "ENTRADA"
                                ? "var(--ent-green)"
                                : "var(--ent-red)",
                          }}
                        >
                          {m.tipo === "ENTRADA" ? `+${m.quantidade}` : `-${m.quantidade}`} un
                        </td>
                        <td style={{ color: "var(--ent-ink-muted)" }}>
                          {shortDateTime(m.dataMovimentacao)}
                        </td>
                        <td>
                          {m.pedidoId ? (
                            <Link
                              className="ent-order-link"
                              to={`/pedidos/${m.pedidoId}`}
                              state={{ backgroundLocation: location }}
                            >
                              {m.descricao || `Saída via pedido #${m.pedidoId}`}
                            </Link>
                          ) : (
                            m.descricao || "—"
                          )}
                        </td>
                      </tr>
                    );
                  })}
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
