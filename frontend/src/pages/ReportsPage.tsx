import { jsPDF } from "jspdf";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import RetryMessage from "../components/RetryMessage";
import { useReports } from "../hooks/useReports";
import { useResource } from "../hooks/useResource";
import { orderService, ordersChanged } from "../services/orderService";
import "../styles/dashboard.css";
import "../styles/orders.css";
import "../styles/reports.css";
import { brazilDateKeys, money } from "../utils/format";

type PresetKey = "7D" | "30D" | "90D" | "Ano";
const PRESETS: Array<{ key: PresetKey; days: number }> = [
  { key: "7D", days: 7 },
  { key: "30D", days: 30 },
  { key: "90D", days: 90 },
  { key: "Ano", days: 365 },
];

function formatShortDate(iso: string) {
  const [, m, d] = iso.split("-");
  const months = [
    "JAN",
    "FEV",
    "MAR",
    "ABR",
    "MAI",
    "JUN",
    "JUL",
    "AGO",
    "SET",
    "OUT",
    "NOV",
    "DEZ",
  ];
  return `${d} ${months[Math.max(0, Number(m) - 1)] || m}`;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = Math.min(302, Math.max(8, p1.y + (p2.y - p0.y) / 6));
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = Math.min(302, Math.max(8, p2.y - (p3.y - p1.y) / 6));
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export default function ReportsPage() {
  const r = useReports();
  const [preset, setPreset] = useState<PresetKey>("30D");

  const reportFilters = { inicio: r.start, fim: r.end };
  const groupedLoader = useCallback(
    () => orderService.salesByProduct(reportFilters),
    [r.start, r.end],
  );
  const pivotLoader = useCallback(
    () => orderService.salesPivotByPayment(reportFilters),
    [r.start, r.end],
  );
  const grouped = useResource(groupedLoader, [], ordersChanged);
  const pivot = useResource(pivotLoader, [], ordersChanged);

  function applyPreset(key: PresetKey, days: number) {
    setPreset(key);
    const keys = brazilDateKeys(days);
    r.setStart(keys[0]);
    r.setEnd(keys[keys.length - 1]);
  }

  const exportCsv = useCallback(() => {
    const cell = (v: unknown) =>
      '"' +
      String(v)
        .replace(/^(\s*[=+@-]|[\t\r\n])/, "'$1")
        .replace(/"/g, '""') +
      '"';
    const rows = [
      ["Pedido", "Cliente", "Data", "Status", "Pagamento", "Total"],
      ...r.orders.map((o) => [
        o.id,
        o.clienteNome,
        o.dataPedido,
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
    a.download = "entreguei-relatorio-pedidos.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success("CSV exportado com sucesso.");
  }, [r.orders]);

  const exportPdf = useCallback(() => {
    try {
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text("Entreguei — Relatório Financeiro", 14, 20);
      doc.setFontSize(11);
      doc.text(
        `Período: ${r.start || "Início"} até ${r.end || "Hoje"}`,
        14,
        29,
      );
      doc.text(`Recebido (Pagos/Enviados): ${money(r.paid)}`, 14, 40);
      doc.text(`A receber (Pendentes): ${money(r.pending)}`, 14, 47);
      doc.text(`Cancelados: ${money(r.cancelled)}`, 14, 54);
      doc.text(`Pedidos no período: ${r.orders.length}`, 14, 61);
      doc.save("entreguei-relatorio.pdf");
      toast.success("Relatório PDF exportado com sucesso.");
    } catch {
      toast.error("Não foi possível gerar o PDF.");
    }
  }, [r.start, r.end, r.paid, r.pending, r.cancelled, r.orders.length]);

  // Wire Topbar Navy "Exportar PDF" CTA
  useEffect(() => {
    const handler = () => exportPdf();
    window.addEventListener("entreguei:export-pdf", handler);
    return () => window.removeEventListener("entreguei:export-pdf", handler);
  }, [exportPdf]);

  // Build daily revenue series for the smooth minimalist area-line chart
  const chartDays = useMemo(() => {
    const daysCount = PRESETS.find((p) => p.key === preset)?.days ?? 30;
    const capped = Math.min(daysCount, 45);
    return brazilDateKeys(capped);
  }, [preset]);

  const series = useMemo(() => {
    return chartDays.map((day) => {
      const total = r.orders
        .filter(
          (o) =>
            o.dataPedido.startsWith(day) &&
            (o.status === "PAGO" || o.status === "ENVIADO"),
        )
        .reduce((sum, o) => sum + o.valorTotal, 0);
      return { day, total };
    });
  }, [chartDays, r.orders]);

  const peakItem = useMemo(() => {
    let best = { idx: 0, total: 0 };
    series.forEach((s, idx) => {
      if (s.total > best.total) best = { idx, total: s.total };
    });
    return best;
  }, [series]);

  const maxVal = Math.max(100, Math.ceil((peakItem.total * 1.18) / 100) * 100);
  const svgW = 606;
  const svgH = 310;
  const padX = 12;
  const plotTop = 10;
  const plotBottom = 300;

  const svgPoints = useMemo(() => {
    const n = Math.max(1, series.length - 1);
    return series.map((item, idx) => ({
      x: padX + (idx / n) * (svgW - padX * 2),
      y: plotBottom - (item.total / maxVal) * (plotBottom - plotTop),
    }));
  }, [series, maxVal]);

  const linePath = useMemo(() => buildSmoothPath(svgPoints), [svgPoints]);
  const areaPath =
    linePath && svgPoints.length > 0
      ? `${linePath} L ${svgPoints[svgPoints.length - 1].x.toFixed(1)} ${plotBottom} L ${svgPoints[0].x.toFixed(1)} ${plotBottom} Z`
      : "";
  const peakPoint = svgPoints[peakItem.idx] || { x: padX, y: plotBottom };

  // Payment method distribution from confirmed orders
  const paymentBreakdown = useMemo(() => {
    const confirmed = r.orders.filter(
      (o) => o.status === "PAGO" || o.status === "ENVIADO",
    );
    const total = confirmed.reduce((s, o) => s + o.valorTotal, 0);
    const sumBy = (method: "PIX" | "CARTAO" | "DINHEIRO") =>
      confirmed
        .filter((o) => o.paymentMethod === method)
        .reduce((s, o) => s + o.valorTotal, 0);

    const pix = sumBy("PIX");
    const cartao = sumBy("CARTAO");
    const dinheiro = sumBy("DINHEIRO");
    const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);

    return [
      { name: "PIX", value: pix, pct: pct(pix), color: "#3b6ef5" },
      {
        name: "Cartão de crédito",
        value: cartao,
        pct: pct(cartao),
        color: "#0a1430",
      },
      {
        name: "Dinheiro",
        value: dinheiro,
        pct: pct(dinheiro),
        color: "#8aa9ff",
      },
    ];
  }, [r.orders]);

  const totalLiquid = r.paid + r.pending;
  const settledPct =
    totalLiquid > 0 ? Math.round((r.paid / totalLiquid) * 100) : 0;
  const pendingOrdersCount = r.orders.filter(
    (o) => o.status === "PENDENTE",
  ).length;
  const cancelledOrdersCount = r.orders.filter(
    (o) => o.status === "CANCELADO",
  ).length;
  const presetIdx = PRESETS.findIndex((p) => p.key === preset);

  return (
    <div className="ent-reports">
      {/* PERIOD BAR (#5 sliding Navy segmented pill) */}
      <div className="ent-period-bar">
        <label className="ent-date-wrap">
          <span>De:</span>
          <input
            type="date"
            aria-label="Data inicial"
            value={r.start}
            onChange={(e) => r.setStart(e.target.value)}
          />
        </label>
        <label className="ent-date-wrap">
          <span>Até:</span>
          <input
            type="date"
            aria-label="Data final"
            value={r.end}
            onChange={(e) => r.setEnd(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="ent-btn-secondary"
          disabled={r.loading || !!r.error || r.invalid}
          onClick={exportCsv}
        >
          Exportar CSV
        </button>

        <div style={{ flex: 1 }} />

        <div
          className="ent-segmented is-navy"
          role="tablist"
          aria-label="Atalhos de período"
        >
          <div
            className="ent-segmented-thumb"
            style={{
              width: "calc(25% - 1.5px)",
              transform: `translateX(${presetIdx * 100}%)`,
            }}
          />
          {PRESETS.map((p) => (
            <button
              key={p.key}
              type="button"
              role="tab"
              aria-selected={preset === p.key}
              className={`ent-segmented-btn ${preset === p.key ? "is-active" : ""}`}
              onClick={() => applyPreset(p.key, p.days)}
            >
              {p.key}
            </button>
          ))}
        </div>
      </div>

      {(r.error || r.invalid || grouped.error || pivot.error) &&
        (r.invalid ? (
          <p role="alert" className="ent-error-msg">
            O início deve ser anterior ao fim do período.
          </p>
        ) : (
          <RetryMessage
            message={
              r.error ||
              grouped.error ||
              pivot.error ||
              "Erro ao carregar relatórios."
            }
            onRetry={() => {
              if (r.error) void r.reload();
              if (grouped.error) void grouped.reload();
              if (pivot.error) void pivot.reload();
            }}
          />
        ))}

      {r.loading ? (
        <p className="ent-loading" role="status">
          Carregando relatórios…
        </p>
      ) : (
        <>
          {/* 4-KPI STRIP */}
          <div className="ent-kpi-grid-4">
            <div className="ent-kpi is-hero">
              <span className="ent-kpi-label">Faturamento líquido</span>
              <div className="ent-kpi-val">{money(totalLiquid)}</div>
              <div className="ent-kpi-sub">
                <span className="is-blue">
                  {r.orders.length} pedidos no período
                </span>
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Recebido</span>
              <div className="ent-kpi-val is-ok">{money(r.paid)}</div>
              <div className="ent-kpi-sub is-green">
                {settledPct}% liquidado
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">A receber</span>
              <div className="ent-kpi-val is-blue">{money(r.pending)}</div>
              <div className="ent-kpi-sub is-blue">
                {pendingOrdersCount}{" "}
                {pendingOrdersCount === 1
                  ? "pedido em aberto"
                  : "pedidos em aberto"}
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Cancelado</span>
              <div className="ent-kpi-val is-danger">{money(r.cancelled)}</div>
              <div className="ent-kpi-sub is-red">
                {cancelledOrdersCount}{" "}
                {cancelledOrdersCount === 1
                  ? "pedido estornado"
                  : "pedidos estornados"}
              </div>
            </div>
          </div>

          {/* CHARTS ROW: Minimalist Area-Line + Meios de pagamento */}
          <div className="ent-charts-row">
            <section className="ent-card" aria-label="Faturamento no período">
              <div className="ent-card-head">
                <div>
                  <h2 className="ent-card-title">Faturamento no período</h2>
                  <p className="ent-card-sub">
                    Evolução diária da receita confirmada
                  </p>
                </div>
                <span className="ent-pico-pill">
                  Pico: {money(peakItem.total)}
                </span>
              </div>

              <div className="ent-area-wrap">
                <div className="ent-area-plot-row">
                  <div className="ent-y-axis">
                    <span>{money(maxVal).replace(",00", "")}</span>
                    <span>{money(maxVal * 0.75).replace(",00", "")}</span>
                    <span>{money(maxVal * 0.5).replace(",00", "")}</span>
                    <span>{money(maxVal * 0.25).replace(",00", "")}</span>
                    <span>R$ 0</span>
                  </div>
                  <div className="ent-svg-box">
                    <svg
                      viewBox={`0 0 ${svgW} 310`}
                      preserveAspectRatio="none"
                      fill="none"
                      role="img"
                      aria-label="Evolução diária da receita confirmada"
                    >
                      <defs>
                        <linearGradient
                          id="entAreaGrad"
                          x1="0"
                          y1="10"
                          x2="0"
                          y2="300"
                          gradientUnits="userSpaceOnUse"
                        >
                          <stop
                            offset="0%"
                            stopColor="#3B6EF5"
                            stopOpacity="0.16"
                          />
                          <stop
                            offset="100%"
                            stopColor="#3B6EF5"
                            stopOpacity="0.02"
                          />
                        </linearGradient>
                      </defs>
                      {[10, 82.5, 155, 227.5].map((y) => (
                        <line
                          key={y}
                          x1="0"
                          y1={y}
                          x2={svgW}
                          y2={y}
                          stroke="#E8EDF5"
                          strokeWidth="1"
                        />
                      ))}
                      <line
                        x1="0"
                        y1="300"
                        x2={svgW}
                        y2="300"
                        stroke="#CBD5E1"
                        strokeWidth="1"
                      />
                      {areaPath && (
                        <path d={areaPath} fill="url(#entAreaGrad)" />
                      )}
                      {linePath && (
                        <path
                          d={linePath}
                          stroke="#3B6EF5"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      )}
                    </svg>
                    {peakItem.total > 0 && (
                      <span
                        className="ent-peak-dot"
                        style={{
                          left: `${(peakPoint.x / svgW) * 100}%`,
                          top: `${(peakPoint.y / svgH) * 100}%`,
                        }}
                        title={`Pico: ${money(peakItem.total)}`}
                      />
                    )}
                  </div>
                </div>
                <div className="ent-area-x-axis">
                  <span>{formatShortDate(chartDays[0])}</span>
                  <span>
                    {formatShortDate(
                      chartDays[Math.floor(chartDays.length / 2)],
                    )}
                  </span>
                  <span>
                    {formatShortDate(chartDays[chartDays.length - 1])}
                  </span>
                </div>
              </div>
            </section>

            <section
              className="ent-card ent-pay-card"
              aria-label="Meios de pagamento"
            >
              <div className="ent-card-head" style={{ marginBottom: 0 }}>
                <div>
                  <h2 className="ent-card-title">Meios de pagamento</h2>
                  <p className="ent-card-sub">
                    Distribuição da receita recebida
                  </p>
                </div>
              </div>

              {paymentBreakdown.map((item) => (
                <div className="ent-pay-row" key={item.name}>
                  <div className="ent-pay-head">
                    <strong>{item.name}</strong>
                    <span className="ent-money">
                      <span
                        style={{
                          color: "var(--ent-ink-subtle)",
                          marginRight: 8,
                        }}
                      >
                        {item.pct}%
                      </span>
                      {money(item.value)}
                    </span>
                  </div>
                  <div className="ent-pay-track">
                    <div
                      className="ent-pay-fill"
                      style={{ width: `${item.pct}%`, background: item.color }}
                    />
                  </div>
                </div>
              ))}

              <div className="ent-pay-note">
                Valores derivados de pedidos pagos e enviados no período
                selecionado.
              </div>
            </section>
          </div>

          {/* PRODUCT & PAYMENT PIVOT TABLES */}
          <div className="ent-tables-grid">
            <section className="ent-card">
              <div className="ent-card-head" style={{ marginBottom: 14 }}>
                <div>
                  <h2 className="ent-card-title">Vendas por produto</h2>
                  <p className="ent-card-sub">Ranking de itens mais vendidos</p>
                </div>
              </div>
              {grouped.loading ? (
                <p className="ent-loading">Calculando…</p>
              ) : grouped.data.length === 0 ? (
                <div className="ent-empty">Nenhuma venda paga encontrada.</div>
              ) : (
                <div className="ent-table-scroll">
                  <table className="ent-table">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>Qtd</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {grouped.data.map((item) => (
                        <tr key={item.produtoId}>
                          <td style={{ fontWeight: 500 }}>
                            {item.produtoNome}
                          </td>
                          <td className="ent-money">
                            {item.quantidadeVendida}
                          </td>
                          <td className="ent-money">
                            {money(item.valorTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="ent-card">
              <div className="ent-card-head" style={{ marginBottom: 14 }}>
                <div>
                  <h2 className="ent-card-title">Pivot por pagamento</h2>
                  <p className="ent-card-sub">
                    Receita por produto e modalidade
                  </p>
                </div>
              </div>
              {pivot.loading ? (
                <p className="ent-loading">Calculando…</p>
              ) : pivot.data.length === 0 ? (
                <div className="ent-empty">Nenhuma venda paga encontrada.</div>
              ) : (
                <div className="ent-table-scroll">
                  <table className="ent-table">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>PIX</th>
                        <th>Cartão</th>
                        <th>Dinheiro</th>
                        <th>Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pivot.data.map((item) => (
                        <tr key={item.produtoId}>
                          <td style={{ fontWeight: 500 }}>
                            {item.produtoNome}
                          </td>
                          <td className="ent-money">{money(item.pix)}</td>
                          <td className="ent-money">{money(item.cartao)}</td>
                          <td className="ent-money">{money(item.dinheiro)}</td>
                          <td className="ent-money" style={{ fontWeight: 600 }}>
                            {money(item.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
