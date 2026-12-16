import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

interface CommandItem {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onNewOrder: () => void;
}

export default function CommandPalette({
  open,
  onClose,
  onNewOrder,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo<CommandItem[]>(
    () => [
      {
        id: "painel",
        label: "Painel — Visão geral",
        hint: "Tela",
        keywords: "dashboard painel home inicio visao geral",
        run: () => navigate("/dashboard"),
      },
      {
        id: "pedidos",
        label: "Pedidos — Todos os registros",
        hint: "Tela",
        keywords: "pedidos orders vendas",
        run: () => navigate("/pedidos"),
      },
      {
        id: "novo-pedido",
        label: "+ Novo pedido",
        hint: "Ação",
        keywords: "novo pedido criar venda order",
        run: () => onNewOrder(),
      },
      {
        id: "clientes",
        label: "Clientes — Base cadastrada",
        hint: "Tela",
        keywords: "clientes clients pessoas",
        run: () => navigate("/clientes"),
      },
      {
        id: "produtos",
        label: "Produtos — Catálogo e preços",
        hint: "Tela",
        keywords: "produtos catalogo itens vitrine",
        run: () => navigate("/produtos"),
      },
      {
        id: "estoque",
        label: "Estoque — Movimentações",
        hint: "Tela",
        keywords: "estoque inventario movimentacoes entradas saidas",
        run: () => navigate("/movimentacoes-estoque"),
      },
      {
        id: "relatorios",
        label: "Relatórios — Inteligência financeira",
        hint: "Tela",
        keywords: "relatorios financeiro faturamento pdf receita",
        run: () => navigate("/relatorios"),
      },
    ],
    [navigate, onNewOrder, location.pathname],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) || item.keywords.includes(q),
    );
  }, [items, query]);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelectedIdx(0);
    // Focus immediately — zero open animation (Gate 1: keyboard-initiated, 100+/day)
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) =>
          filtered.length ? (i + 1) % filtered.length : 0,
        );
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) =>
          filtered.length ? (i - 1 + filtered.length) % filtered.length : 0,
        );
      } else if (e.key === "Enter" && filtered[selectedIdx]) {
        e.preventDefault();
        const target = filtered[selectedIdx];
        onClose();
        target.run();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, filtered, selectedIdx, onClose]);

  if (!open) return null;

  return (
    <div
      className="ent-cmdk-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Busca rápida"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ent-cmdk-box">
        <input
          ref={inputRef}
          className="ent-cmdk-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ir para tela ou executar ação… (Esc fecha)"
        />
        <div className="ent-cmdk-list">
          {filtered.length === 0 ? (
            <div className="ent-cmdk-empty">Nenhum resultado encontrado.</div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`ent-cmdk-item ${idx === selectedIdx ? "is-selected" : ""}`}
                onMouseEnter={() => setSelectedIdx(idx)}
                onClick={() => {
                  onClose();
                  item.run();
                }}
              >
                <span>{item.label}</span>
                <span className="ent-cmdk-hint">{item.hint}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
