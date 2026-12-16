import CrudPage from "../components/CrudPage";
import { clientService, type ClientInput } from "../services/clientService";

const empty: ClientInput = {
  nome: "",
  cpf: "",
  telefone: "",
  email: "",
  endereco: "",
};

export default function ClientsPage() {
  return (
    <CrudPage
      title="Base de clientes"
      subtitle="Cadastros, contatos e endereços ativos"
      ctaLabel="+ Novo cliente"
      empty={empty}
      service={clientService}
      renderSummary={(rows) => {
        const withEmail = rows.filter((c) => Boolean(c.email?.trim())).length;
        const withPhone = rows.filter((c) => Boolean(c.telefone?.trim())).length;
        return (
          <div className="ent-kpi-grid">
            <div className="ent-kpi is-hero">
              <span className="ent-kpi-label">Total de clientes</span>
              <div className="ent-kpi-val">{rows.length}</div>
              <div className="ent-kpi-sub">
                <span className="is-blue">Base ativa cadastrada</span>
              </div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Com e-mail</span>
              <div className="ent-kpi-val">{withEmail}</div>
              <div className="ent-kpi-sub is-green">Prontos para notificações</div>
            </div>
            <div className="ent-kpi">
              <span className="ent-kpi-label">Com telefone</span>
              <div className="ent-kpi-val">{withPhone}</div>
              <div className="ent-kpi-sub">Contato direto disponível</div>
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
          render: (c) => (
            <div>
              <div style={{ fontWeight: 500 }}>{c.nome}</div>
              <div style={{ fontSize: 12, color: "var(--ent-ink-subtle)" }}>{c.email}</div>
            </div>
          ),
        },
        { label: "CPF", numeric: true, render: (c) => c.cpf },
        { label: "Telefone", numeric: true, render: (c) => c.telefone },
        { label: "Endereço", render: (c) => c.endereco },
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
