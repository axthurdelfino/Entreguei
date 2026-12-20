import { useEffect, useMemo, useState } from "react";
import CrudPage from "../components/CrudPage";
import { clientService, type ClientInput } from "../services/clientService";
import { orderService, ordersChanged } from "../services/orderService";
import type { Client, Order } from "../types";
import { money, shortDateTime } from "../utils/format";

const empty: ClientInput = {
  nome: "",
  cpf: "",
  telefone: "",
  email: "",
  endereco: "",
};

const AVATAR_TONES = [
  { bg: "#e7eeff", fg: "#243c7a" },
  { bg: "#0a1430", fg: "#ffffff" },
  { bg: "#fcf0d8", fg: "#b4760a" },
  { bg: "#dff4ea", fg: "#15885a" },
];

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

type Segment = "todos" | "recorrentes" | "novos";

export default function ClientsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [segment, setSegment] = useState<Segment>("todos");

  useEffect(() => {
    let active = true;
    const load = () => {
      orderService
        .findAll()
        .then((list) => {
          if (active) setOrders(list);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener(ordersChanged, load);
    return () => {
      active = false;
      window.removeEventListener(ordersChanged, load);
    };
  }, []);

  const statsByClient = useMemo(() => {
    const map = new Map<
      number,
      { count: number; total: number; lastDate: string | null }
    >();
    for (const o of orders) {
      if (o.status === "CANCELADO") continue;
      const cur = map.get(o.clienteId) || { count: 0, total: 0, lastDate: null };
      cur.count += 1;
      cur.total += o.valorTotal;
      if (!cur.lastDate || o.dataPedido > cur.lastDate) cur.lastDate = o.dataPedido;
      map.set(o.clienteId, cur);
    }
    return map;
  }, [orders]);

  function clientTier(c: Client) {
    const st = statsByClient.get(c.id);
    if (!st || st.count <= 1) return "novo";
    if (st.count >= 3 || st.total >= 1000) return "vip";
    return "recorrente";
  }

  return (
    <CrudPage
      title="Base de clientes"
      subtitle="Histórico de compras, contato e recorrência"
      ctaLabel="+ Novo cliente"
      empty={empty}
      service={clientService}
      filterRows={(rows) => {
        if (segment === "recorrentes") {
          return rows.filter((c) => (statsByClient.get(c.id)?.count || 0) >= 2);
        }
        if (segment === "novos") {
          return rows.filter((c) => (statsByClient.get(c.id)?.count || 0) <= 1);
        }
        return rows;
      }}
      headerControls={(allRows) => (
        <div className="ent-chip-group" role="tablist" aria-label="Filtrar clientes">
          {(
            [
              ["todos", `Todos (${allRows.length})`],
              ["recorrentes", "Recorrentes"],
              ["novos", "Novos"],
            ] as Array<[Segment, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={segment === key}
              className={`ent-chip ${segment === key ? "is-active" : ""}`}
              onClick={() => setSegment(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      renderSummary={(rows) => {
        const activeCount = rows.filter(
          (c) => (statsByClient.get(c.id)?.count || 0) > 0,
        ).length;
        const pctActive = rows.length > 0 ? Math.round((activeCount / rows.length) * 100) : 0;

        let bestClient: { name: string; total: number; count: number } | null = null;
        for (const c of rows) {
          const st = statsByClient.get(c.id);
          if (st && (!bestClient || st.total > bestClient.total)) {
            bestClient = { name: c.nome.split(" ").slice(0, 2).join(" "), total: st.total, count: st.count };
          }
        }

        return (
          <div className="ent-kpi-grid">
            <div className="ent-kpi is-hero">
              <span className="ent-kpi-label">Base cadastrada</span>
              <div className="ent-kpi-val">
                {rows.length} {rows.length === 1 ? "pessoa" : "pessoas"}
              </div>
              <div className="ent-kpi-sub">
                <span className="is-blue">
                  {activeCount} {activeCount === 1 ? "comprou" : "compraram"} no período
                </span>
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Clientes ativos</span>
              <div className="ent-kpi-val">
                {activeCount} / {rows.length}
              </div>
              <div className="ent-kpi-sub is-green">{pctActive}% de recorrência</div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Melhor cliente</span>
              <div className="ent-kpi-val" style={{ fontSize: 30 }}>
                {bestClient ? bestClient.name : "—"}
              </div>
              <div className="ent-kpi-sub is-blue">
                {bestClient
                  ? `${money(bestClient.total)} em ${bestClient.count} ${bestClient.count === 1 ? "pedido" : "pedidos"}`
                  : "Sem pedidos registrados"}
              </div>
            </div>
          </div>
        );
      }}
      fields={[
        { key: "nome", label: "Nome", minLength: 3, maxLength: 100 },
        {
          key: "cpf",
          label: "CPF (somente números)",
          pattern: "[0-9]{11}",
          maxLength: 11,
        },
        { key: "telefone", label: "Telefone", minLength: 8, maxLength: 20 },
        { key: "email", label: "E-mail", type: "email", maxLength: 100 },
        { key: "endereco", label: "Endereço", minLength: 10, maxLength: 255 },
      ]}
      columns={[
        {
          label: "Cliente",
          render: (c) => {
            const tone = AVATAR_TONES[c.id % AVATAR_TONES.length];
            return (
              <div className="ent-client-cell">
                <span
                  className="ent-client-avatar"
                  style={{ background: tone.bg, color: tone.fg }}
                  aria-hidden="true"
                >
                  {initials(c.nome)}
                </span>
                <div>
                  <div style={{ fontWeight: 500 }}>{c.nome}</div>
                  <div style={{ fontSize: 12, color: "var(--ent-ink-subtle)" }}>
                    {c.email}
                  </div>
                </div>
              </div>
            );
          },
        },
        { label: "Contato", numeric: true, render: (c) => c.telefone },
        {
          label: "Pedidos",
          render: (c) => {
            const n = statsByClient.get(c.id)?.count || 0;
            return `${n} ${n === 1 ? "pedido" : "pedidos"}`;
          },
        },
        {
          label: "Total gasto",
          numeric: true,
          render: (c) => money(statsByClient.get(c.id)?.total || 0),
        },
        {
          label: "Última compra",
          render: (c) => {
            const last = statsByClient.get(c.id)?.lastDate;
            return (
              <span style={{ color: "var(--ent-ink-muted)" }}>
                {last ? shortDateTime(last) : "—"}
              </span>
            );
          },
        },
        {
          label: "Status",
          render: (c) => {
            const tier = clientTier(c);
            if (tier === "vip") return <span className="ent-soft-tag is-green">VIP</span>;
            if (tier === "recorrente")
              return <span className="ent-soft-tag is-blue">Recorrente</span>;
            return <span className="ent-soft-tag is-neutral">Novo</span>;
          },
        },
      ]}
      toInput={(c) => ({
        nome: c.nome,
        cpf: c.cpf.replace(/\D/g, ""),
        telefone: c.telefone,
        email: c.email,
        endereco: c.endereco,
      })}
    />
  );
}
