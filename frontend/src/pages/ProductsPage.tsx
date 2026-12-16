import CrudPage from "../components/CrudPage";
import { productService, type ProductInput } from "../services/productService";
import { money } from "../utils/format";

const empty: ProductInput = { nome: "", descricao: "", preco: 0, estoque: 0 };

function stockBadge(qty: number) {
  if (qty <= 2) {
    return <span className="ent-status-pill status-cancelado">Repor agora</span>;
  }
  if (qty <= 5) {
    return <span className="ent-status-pill status-pendente">Estoque baixo</span>;
  }
  return <span className="ent-status-pill status-enviado">Em estoque</span>;
}

export default function ProductsPage() {
  return (
    <CrudPage
      title="Catálogo de produtos"
      subtitle="Preços unitários, saldo disponível e status de reposição"
      ctaLabel="+ Novo produto"
      empty={empty}
      service={productService}
      renderSummary={(rows) => {
        const inventoryValue = rows.reduce((sum, p) => sum + p.preco * p.estoque, 0);
        const lowCount = rows.filter((p) => p.estoque <= 5).length;
        return (
          <div className="ent-kpi-grid">
            <div className="ent-kpi is-hero">
              <span className="ent-kpi-label">Valor em estoque</span>
              <div className="ent-kpi-val">{money(inventoryValue)}</div>
              <div className="ent-kpi-sub">
                <span className="is-blue">{rows.length} produtos cadastrados</span>
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Produtos ativos</span>
              <div className="ent-kpi-val">{rows.length}</div>
              <div className="ent-kpi-sub">Disponíveis no catálogo</div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Estoque baixo</span>
              <div className={`ent-kpi-val ${lowCount > 0 ? "is-danger" : "is-ok"}`}>
                {lowCount === 1 ? "1 produto" : `${lowCount} produtos`}
              </div>
              <div className={`ent-kpi-sub ${lowCount > 0 ? "is-red" : "is-green"}`}>
                {lowCount > 0 ? "Abaixo do mínimo (≤ 5 un)" : "Tudo abastecido"}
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
              <div style={{ fontSize: 12, color: "var(--ent-ink-subtle)" }}>{p.descricao}</div>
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
                color: p.estoque <= 2 ? "#dc2626" : p.estoque <= 5 ? "#b45309" : "#15803d",
                fontWeight: 600,
              }}
            >
              {p.estoque} un
            </span>
          ),
        },
        { label: "Status", render: (p) => stockBadge(p.estoque) },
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
