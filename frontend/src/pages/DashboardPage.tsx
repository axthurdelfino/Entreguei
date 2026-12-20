import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useReports } from "../hooks/useReports";
import { productService } from "../services/productService";
import { brazilDateKeys, money, paymentLabel, shortDateTime, today } from "../utils/format";
import type { OrderStatus, Product } from "../types";
import RetryMessage from "../components/RetryMessage";
import "../styles/dashboard.css";

const STATUS_META: Record<
  OrderStatus,
  { label: string; color: string; pillClass: string }
> = {
  ENVIADO: { label: "Entregues", color: "#15885a", pillClass: "is-enviado" },
  PAGO: { label: "Pagos", color: "#3b6ef5", pillClass: "is-pago" },
  PENDENTE: { label: "Pendentes", color: "#b4760a", pillClass: "is-pendente" },
  CANCELADO: { label: "Cancelados", color: "#cf3e3e", pillClass: "is-cancelado" },
};

const STATUS_ORDER: OrderStatus[] = ["ENVIADO", "PAGO", "PENDENTE", "CANCELADO"];

export default function DashboardPage() {
  const location = useLocation();
  const r = useReports();
  const [range, setRange] = useState<7 | 30>(30);
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    let active = true;
    productService
      .findAll()
      .then((list) => {
        if (active) setProducts(list);
      })
      .catch(() => {
        // Non-blocking: low-stock KPI falls back gracefully if products fail
      });
    return () => {
      active = false;
    };
  }, [r.orders.length]);

  const activeOrders = useMemo(
    () => r.orders.filter((o) => o.status !== "CANCELADO"),
    [r.orders],
  );

  const avgTicket = activeOrders.length > 0 ? r.paid / Math.max(1, r.orders.filter((o) => o.status === "PAGO" || o.status === "ENVIADO").length) : 0;

  const todayKey = today();
  const todayOrders = useMemo(
    () => r.orders.filter((o) => o.dataPedido.startsWith(todayKey)),
    [r.orders, todayKey],
  );
  const todayConfirmed = todayOrders.filter(
    (o) => o.status === "PAGO" || o.status === "ENVIADO",
  ).length;
  const todayPending = todayOrders.filter((o) => o.status === "PENDENTE").length;

  const lowStockCount = useMemo(
    () => products.filter((p) => p.estoque <= 5).length,
    [products],
  );

  const days = useMemo(() => brazilDateKeys(range), [range]);
  const dailySeries = useMemo(() => {
    return days.map((d) => {
      const dayOrders = r.orders.filter(
        (o) => o.dataPedido.startsWith(d) && o.status !== "CANCELADO",
      );
      const total = dayOrders.reduce((sum, o) => sum + o.valorTotal, 0);
      return { date: d, count: dayOrders.length, total };
    });
  }, [days, r.orders]);

  const maxBarValue = useMemo(
    () => Math.max(1, ...dailySeries.map((d) => d.total)),
    [dailySeries],
  );

  const statusBreakdown = useMemo(() => {
    return STATUS_ORDER.map((status) => {
      const list = r.orders.filter((o) => o.status === status);
      const total = list.reduce((sum, o) => sum + o.valorTotal, 0);
      return { status, count: list.length, total, ...STATUS_META[status] };
    });
  }, [r.orders]);

  const recentOrders = useMemo(
    () =>
      [...r.orders]
        .sort((a, b) => b.dataPedido.localeCompare(a.dataPedido))
        .slice(0, 5),
    [r.orders],
  );

  if (r.loading) {
    return <p className="ent-loading" role="status">Carregando painel…</p>;
  }

  return (
    <div className="ent-dash">
      {r.error && <RetryMessage message={r.error} onRetry={() => r.reload()} />}

      {/* KPI STRIP */}
      <div className="ent-kpi-grid">
        <div className="ent-kpi is-hero">
          <div className="ent-kpi-head">
            <span className="ent-kpi-label">Receita confirmada</span>
            <span className="ent-kpi-chip">{activeOrders.length} ativos</span>
          </div>
          <div className="ent-kpi-val">{money(r.paid)}</div>
          <div className="ent-kpi-sub">
            Ticket médio {money(avgTicket)} &nbsp;·&nbsp;{" "}
            <span className="is-blue">{r.orders.length} pedidos registrados</span>
          </div>
        </div>

        <div className="ent-kpi">
          <span className="ent-kpi-label">Pedidos hoje</span>
          <div className="ent-kpi-val">{todayOrders.length}</div>
          <div className="ent-kpi-sub is-green">
            {todayConfirmed} confirmados &nbsp;·&nbsp; {todayPending} pendentes
          </div>
        </div>

        <Link
          to="/produtos"
          className="ent-kpi"
          style={{ textDecoration: "none" }}
        >
          <span className="ent-kpi-label">Estoque crítico</span>
          <div className={`ent-kpi-val ${lowStockCount > 0 ? "is-danger" : "is-ok"}`}>
            {lowStockCount === 1 ? "1 item" : `${lowStockCount} itens`}
          </div>
          <div className={`ent-kpi-sub ${lowStockCount > 0 ? "is-red" : "is-green"}`}>
            {lowStockCount > 0
              ? "Abaixo do mínimo (≤ 5 un)"
              : "Todos os produtos abastecidos"}
          </div>
        </Link>
      </div>

      {/* ANALYTICS ROW: 30-day minimal bar chart + Status breakdown */}
      <div className="ent-analytics-row">
        <section className="ent-card" aria-label="Ritmo de vendas">
          <div className="ent-card-head">
            <div>
              <h2 className="ent-card-title">Ritmo de vendas</h2>
              <p className="ent-card-sub">
                Pedidos nos últimos {range} dias
              </p>
            </div>
            <div className="ent-segmented" role="tablist" aria-label="Período do gráfico">
              <div
                className="ent-segmented-thumb"
                style={{
                  width: "calc(50% - 3px)",
                  transform: `translateX(${range === 7 ? "0%" : "100%"})`,
                }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={range === 7}
                className={`ent-segmented-btn ${range === 7 ? "is-active" : ""}`}
                onClick={() => setRange(7)}
              >
                7 dias
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={range === 30}
                className={`ent-segmented-btn ${range === 30 ? "is-active" : ""}`}
                onClick={() => setRange(30)}
              >
                30 dias
              </button>
            </div>
          </div>

          <div className="ent-bars-wrap">
            <div className="ent-bars-stage">
              {dailySeries.map((day) => {
                const isZero = day.total <= 0;
                const heightPx = isZero
                  ? 3
                  : Math.max(12, Math.round((day.total / maxBarValue) * 146));
                return (
                  <div
                    key={day.date}
                    className={`ent-bar ${isZero ? "is-stub" : ""}`}
                    style={{ height: `${heightPx}px` }}
                    title={`${day.date} — ${day.count} pedido(s) · ${money(day.total)}`}
                  />
                );
              })}
            </div>
            <div className="ent-bars-axis">
              <span>{days[0]}</span>
              <span>{days[days.length - 1]}</span>
            </div>
          </div>
        </section>

        <section className="ent-card" aria-label="Resumo por status">
          <div className="ent-card-head">
            <div>
              <h2 className="ent-card-title">Resumo geral</h2>
              <p className="ent-card-sub">Distribuição por status</p>
            </div>
          </div>

          <div className="ent-status-bar">
            {statusBreakdown.map((item) =>
              item.count > 0 ? (
                <div
                  key={item.status}
                  className="ent-status-seg"
                  style={{ flex: item.count, background: item.color }}
                  title={`${item.label}: ${item.count}`}
                />
              ) : null,
            )}
          </div>

          <div className="ent-summary-list">
            {statusBreakdown.map((item) => (
              <div className="ent-summary-row" key={item.status}>
                <span className="ent-dot" style={{ background: item.color }} />
                <span className="ent-summary-name">{item.label}</span>
                <span className="ent-summary-count">
                  {item.count} {item.count === 1 ? "pedido" : "pedidos"}
                </span>
                <span className="ent-summary-val">{money(item.total)}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* RECENT ORDERS TABLE */}
      <section className="ent-card" aria-label="Últimos pedidos">
        <div className="ent-card-head" style={{ marginBottom: 14 }}>
          <div>
            <h2 className="ent-card-title">Últimos pedidos</h2>
            <p className="ent-card-sub">
              Pedidos mais recentes registrados no sistema
            </p>
          </div>
          <Link className="ent-link-all" to="/pedidos">
            Ver todos ↗
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="ent-empty">Nenhum pedido registrado ainda.</div>
        ) : (
          <div className="ent-table-scroll">
            <table className="ent-table">
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Data</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Pagamento</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link
                        className="ent-order-link"
                        to={`/pedidos/${order.id}`}
                        state={{ backgroundLocation: location }}
                      >
                        #{order.id}
                      </Link>
                    </td>
                    <td style={{ fontWeight: 500 }}>
                      {order.clienteNome || `Cliente #${order.clienteId}`}
                    </td>
                    <td style={{ color: "var(--ent-ink-muted)" }}>
                      {shortDateTime(order.dataPedido)}
                    </td>
                    <td className="ent-money">{money(order.valorTotal)}</td>
                    <td>
                      <span
                        className={`ent-pill ${STATUS_META[order.status].pillClass}`}
                      >
                        {order.status === "ENVIADO"
                          ? "Entregue"
                          : order.status === "PAGO"
                            ? "Pago"
                            : order.status === "PENDENTE"
                              ? "Pendente"
                              : "Cancelado"}
                      </span>
                    </td>
                    <td>
                      <span className="ent-pay-tag">
                        {paymentLabel(order.paymentMethod)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
