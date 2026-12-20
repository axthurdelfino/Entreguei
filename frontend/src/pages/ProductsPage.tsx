import { useState } from "react";
import CrudPage from "../components/CrudPage";
import { productService, type ProductInput } from "../services/productService";
import { money } from "../utils/format";

const empty: ProductInput = { nome: "", descricao: "", preco: 0, estoque: 0 };

type StockFilter = "todos" | "ok" | "baixo";

function stockTag(qty: number) {
  if (qty <= 2) {
    return <span className="ent-soft-tag is-red">Repor agora</span>;
  }
  if (qty <= 5) {
    return <span className="ent-soft-tag is-amber">Estoque baixo</span>;
  }
  return <span className="ent-soft-tag is-green">Em estoque</span>;
}

export default function ProductsPage() {
  const [stockFilter, setStockFilter] = useState<StockFilter>("todos");

  return (
    <CrudPage
      title="Catálogo de produtos"
      subtitle="Preços unitários, saldo disponível e reposição"
      ctaLabel="+ Novo produto"
      empty={empty}
      service={productService}
      filterRows={(rows) => {
        if (stockFilter === "ok") return rows.filter((p) => p.estoque > 5);
        if (stockFilter === "baixo") return rows.filter((p) => p.estoque <= 5);
        return rows;
      }}
      headerControls={(allRows) => (
        <div className="ent-chip-group" role="tablist" aria-label="Filtrar produtos">
          {(
            [
              ["todos", `Todos (${allRows.length})`],
              ["ok", "Em estoque"],
              ["baixo", "Estoque baixo"],
            ] as Array<[StockFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={stockFilter === key}
              className={`ent-chip ${stockFilter === key ? "is-active" : ""}`}
              onClick={() => setStockFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      renderSummary={(rows) => {
        const inventoryValue = rows.reduce((sum, p) => sum + p.preco * p.estoque, 0);
        const lowCount = rows.filter((p) => p.estoque <= 5).length;
        return (
          <div className="ent-kpi-grid">
            <div className="ent-kpi is-hero">
              <span className="ent-kpi-label">Valor em estoque</span>
              <div className="ent-kpi-val">{money(inventoryValue)}</div>
              <div className="ent-kpi-sub">
                <span className="is-blue">
                  {rows.length} {rows.length === 1 ? "produto cadastrado" : "produtos cadastrados"}
                </span>
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Produtos ativos</span>
              <div className="ent-kpi-val">{rows.length}</div>
              <div className="ent-kpi-sub">Disponíveis na vitrine</div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Estoque baixo</span>
              <div className={`ent-kpi-val ${lowCount > 0 ? "is-danger" : "is-ok"}`}>
                {lowCount === 1 ? "1 produto" : `${lowCount} produtos`}
              </div>
              <div className={`ent-kpi-sub ${lowCount > 0 ? "is-red" : "is-green"}`}>
                {lowCount > 0 ? "Abaixo do mínimo configurado" : "Tudo abastecido"}
              </div>
            </div>
          </div>
        );
      }}
      fields={[
        { key: "nome", label: "Nome", minLength: 3, maxLength: 100 },
        { key: "descricao", label: "Descrição", minLength: 5, maxLength: 100 },
        {
          key: "preco",
          label: "Preço (R$)",
          type: "number",
          min: 0,
          max: 99999999.99,
          step: "0.01",
        },
        {
          key: "estoque",
          label: "Estoque",
          hint: "Alterações no estoque geram histórico automático.",
          type: "number",
          min: 0,
          max: 2147483647,
          step: "1",
        },
      ]}
      columns={[
        {
          label: "Produto",
          render: (p) => (
            <div>
              <div style={{ fontWeight: 500 }}>{p.nome}</div>
              <div style={{ fontSize: 12, color: "var(--ent-ink-subtle)" }}>
                {p.descricao}
              </div>
            </div>
          ),
        },
        { label: "Preço", numeric: true, render: (p) => money(p.preco) },
        {
          label: "Estoque",
          numeric: true,
          render: (p) => (
            <span
              style={{
                color:
                  p.estoque <= 2
                    ? "var(--ent-red)"
                    : p.estoque <= 5
                      ? "var(--ent-amber)"
                      : "var(--ent-green)",
                fontWeight: 500,
              }}
            >
              {p.estoque} un
            </span>
          ),
        },
        { label: "Status", render: (p) => stockTag(p.estoque) },
      ]}
      toInput={(p) => ({
        nome: p.nome,
        descricao: p.descricao,
        preco: p.preco,
        estoque: p.estoque,
      })}
    />
  );
}
