import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { useFormGuard } from "../contexts/LeaveGuardContext";
import { useCrud } from "../hooks/useCrud";
import "../styles/dashboard.css";
import "../styles/orders.css";
import Dialog, { DialogCancel } from "./Dialog";
import HoldConfirmButton from "./HoldConfirmButton";
import Pagination from "./Pagination";
import RetryMessage from "./RetryMessage";

type Input = Record<string, string | number>;

export type Field = {
  key: string;
  label: string;
  type?: string;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  step?: string;
  hint?: string;
};

export default function CrudPage<T extends { id: number }, I extends Input>({
  title,
  subtitle = "Gerencie os registros cadastrados",
  ctaLabel = "+ Novo registro",
  empty,
  fields,
  service,
  columns,
  toInput,
  renderSummary,
}: {
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  empty: I;
  fields: Field[];
  service: {
    findAll: (name?: string) => Promise<T[]>;
    create: (input: I) => Promise<T>;
    update: (id: number, input: I) => Promise<T>;
    remove: (id: number) => Promise<void>;
  };
  columns: {
    label: string;
    render: (row: T) => ReactNode;
    numeric?: boolean;
  }[];
  toInput: (row: T) => I;
  renderSummary?: (rows: T[]) => ReactNode;
}) {
  const crud = useCrud(service);
  const [form, setForm] = useState<I>(empty);
  const [original, setOriginal] = useState<I>(empty);
  const [id, setId] = useState<number>();
  const [formOpen, setFormOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [justCreatedId, setJustCreatedId] = useState<number | null>(null);

  useFormGuard({
    dirty: formOpen && JSON.stringify(form) !== JSON.stringify(original),
    busy: formOpen && crud.busy,
  });

  const safePage = Math.min(
    page,
    Math.max(1, Math.ceil(crud.data.length / 10)),
  );
  const pageSlice = crud.data.slice((safePage - 1) * 10, safePage * 10);

  function reset() {
    setId(undefined);
    setForm(empty);
    setOriginal(empty);
    setFormOpen(false);
  }

  useEffect(() => {
    function openNew() {
      setId(undefined);
      setForm(empty);
      setOriginal(empty);
      crud.clearFailure();
      setFormOpen(true);
    }
    window.addEventListener("entreguei:crud-new", openNew);
    return () => window.removeEventListener("entreguei:crud-new", openNew);
  }, [empty, crud]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const isEdit = Boolean(id);
    const prevIds = new Set(crud.data.map((r) => r.id));
    if (await crud.save(form, id)) {
      setFormOpen(false);
      toast.success(
        isEdit
          ? "Registro atualizado com sucesso."
          : "Registro cadastrado com sucesso.",
      );
      if (!isEdit) {
        setTimeout(() => {
          const newest = crud.data.find((r) => !prevIds.has(r.id));
          if (newest) setJustCreatedId(newest.id);
        }, 120);
      }
    }
  }

  return (
    <div className="ent-orders">
      {renderSummary && renderSummary(crud.data)}

      {crud.error && !formOpen && (
        <RetryMessage message={crud.error} onRetry={() => crud.reload()} />
      )}

      <Dialog
        title={
          id
            ? `Editar ${title.toLowerCase().replace(/s$/, "")}`
            : ctaLabel.replace(/^\+\s*/, "")
        }
        open={formOpen}
        variant="drawer"
        onClose={() => setFormOpen(false)}
        onClosed={reset}
      >
        <form className="ent-detail-stack" onSubmit={submit}>
          {crud.error && (
            <p className="ent-error-msg" role="alert">
              {crud.error}
            </p>
          )}
          <fieldset
            disabled={crud.busy}
            style={{
              border: 0,
              padding: 0,
              margin: 0,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            {fields.map((f) => (
              <div className="ent-form-field" key={f.key}>
                <label htmlFor={`crud-${f.key}`}>{f.label}</label>
                <input
                  id={`crud-${f.key}`}
                  required
                  type={f.type || "text"}
                  min={f.min}
                  max={f.max}
                  minLength={f.minLength}
                  maxLength={f.maxLength}
                  pattern={f.pattern}
                  step={f.step}
                  value={form[f.key]}
                  onFocus={(e) => {
                    if (f.type === "number" && e.currentTarget.value === "0") {
                      setForm((current) => ({ ...current, [f.key]: "" }) as I);
                    }
                  }}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      [f.key]:
                        f.type === "number"
                          ? Number(e.target.value)
                          : e.target.value,
                    })
                  }
                />
                {f.hint && <span className="ent-field-hint">{f.hint}</span>}
              </div>
            ))}
          </fieldset>

          <div className="ent-form-foot">
            <DialogCancel />
            <button
              type="submit"
              className="ent-cta-primary"
              disabled={crud.busy}
            >
              {crud.busy ? "Salvando…" : id ? "Salvar alterações" : "Cadastrar"}
            </button>
          </div>
        </form>
      </Dialog>

      {}
      <section className="ent-card">
        <div className="ent-card-head" style={{ marginBottom: 16 }}>
          <div>
            <h2 className="ent-card-title">{title}</h2>
            <p className="ent-card-sub">{subtitle}</p>
          </div>
          <input
            className="ent-filter-input"
            style={{ width: 240 }}
            aria-label="Buscar por nome"
            placeholder="Buscar por nome…"
            value={crud.search}
            onChange={(e) => {
              crud.setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {crud.loading ? (
          <p className="ent-loading" role="status">
            Carregando…
          </p>
        ) : crud.data.length === 0 ? (
          <div className="ent-empty">Nenhum registro encontrado.</div>
        ) : (
          <>
            <div className="ent-table-scroll">
              <table className="ent-table">
                <thead>
                  <tr>
                    {columns.map((c) => (
                      <th key={c.label}>{c.label}</th>
                    ))}
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {pageSlice.map((row) => (
                    <tr
                      key={row.id}
                      className={
                        row.id === justCreatedId ? "ent-row-new" : undefined
                      }
                    >
                      {columns.map((c) => (
                        <td
                          key={c.label}
                          className={c.numeric ? "ent-money" : undefined}
                        >
                          {c.render(row)}
                        </td>
                      ))}
                      <td>
                        <div className="ent-row-actions">
                          <button
                            type="button"
                            disabled={crud.busy}
                            className="ent-btn-secondary"
                            style={{
                              height: 32,
                              padding: "0 12px",
                              fontSize: 12.5,
                            }}
                            onClick={() => {
                              setId(row.id);
                              setForm(toInput(row));
                              setOriginal(toInput(row));
                              crud.clearFailure();
                              setFormOpen(true);
                            }}
                          >
                            Editar
                          </button>
                          <HoldConfirmButton
                            label="Segure p/ excluir"
                            holdingLabel="Excluindo…"
                            disabled={crud.busy}
                            onConfirm={() => void crud.remove(row.id)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={safePage}
              total={crud.data.length}
              onChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
