import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { useLeaveGuard } from "../contexts/LeaveGuardContext";
import ParcelBuddy from "./ParcelBuddy";
import CommandPalette from "./CommandPalette";
import "../styles/shell.css";

const NAV_ITEMS = [
  { to: "/dashboard", label: "Painel", icon: "painel" },
  { to: "/pedidos", label: "Pedidos", icon: "pedidos" },
  { to: "/clientes", label: "Clientes", icon: "clientes" },
  { to: "/produtos", label: "Produtos", icon: "produtos" },
  { to: "/movimentacoes-estoque", label: "Estoque", icon: "estoque" },
  { to: "/relatorios", label: "Relatórios", icon: "relatorios" },
] as const;

type NavIconName = (typeof NAV_ITEMS)[number]["icon"];

function NavSvg({ name }: { name: NavIconName }) {
  switch (name) {
    case "painel":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
        </svg>
      );
    case "pedidos":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <line x1="3" y1="6" x2="21" y2="6" />
          <path d="M16 10a4 4 0 0 1-8 0" />
        </svg>
      );
    case "clientes":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "produtos":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        </svg>
      );
    case "estoque":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case "relatorios":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="20" x2="18" y2="10" />
          <line x1="12" y1="20" x2="12" y2="4" />
          <line x1="6" y1="20" x2="6" y2="14" />
        </svg>
      );
  }
}

function getRouteMeta(pathname: string) {
  const today = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
  })
    .format(new Date())
    .replace(".", "")
    .toUpperCase();

  if (pathname.startsWith("/pedidos")) {
    return {
      kicker: "OPERAÇÃO • GESTÃO DE VENDAS",
      title: "Pedidos",
      secondaryCta: { label: "Exportar", event: "entreguei:export-orders" },
      cta: { label: "+ Novo pedido", variant: "primary" as const, action: "order" as const },
    };
  }
  if (pathname.startsWith("/clientes")) {
    return {
      kicker: "RELACIONAMENTO • CRM DA LOJA",
      title: "Clientes",
      secondaryCta: null,
      cta: { label: "+ Novo cliente", variant: "primary" as const, action: "crud-new" as const },
    };
  }
  if (pathname.startsWith("/produtos")) {
    return {
      kicker: "CATÁLOGO DA LOJA • PREÇOS E VITRINE",
      title: "Produtos",
      secondaryCta: null,
      cta: { label: "+ Novo produto", variant: "primary" as const, action: "crud-new" as const },
    };
  }
  if (pathname.startsWith("/movimentacoes-estoque")) {
    return {
      kicker: "CONTROLE DE INVENTÁRIO",
      title: "Estoque",
      secondaryCta: null,
      cta: null,
    };
  }
  if (pathname.startsWith("/relatorios")) {
    return {
      kicker: "INTELIGÊNCIA FINANCEIRA",
      title: "Relatórios",
      secondaryCta: null,
      cta: { label: "Exportar PDF", variant: "navy" as const, action: "export-pdf" as const },
    };
  }
  return {
    kicker: `VISÃO GERAL • HOJE, ${today}`,
    title: "Tudo sob controle.",
    secondaryCta: null,
    cta: { label: "+ Novo pedido", variant: "primary" as const, action: "order" as const },
  };
}

function getInitials(login?: string) {
  if (!login) return "EN";
  const parts = login.trim().split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return login.slice(0, 2).toUpperCase();
}

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { requestLeave } = useLeaveGuard();

  const [menuOpen, setMenuOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const notifAnchorRef = useRef<HTMLDivElement>(null);

  const meta = useMemo(() => getRouteMeta(location.pathname), [location.pathname]);
  const roleLabel = user?.roles?.some((r) => /admin/i.test(r))
    ? "Administrador"
    : "Operador";

  function closeMenu() {
    const restoreFocus = menuOpen;
    setMenuOpen(false);
    if (restoreFocus) menuButtonRef.current?.focus();
  }

  function openNewOrder() {
    navigate("/pedidos/novo", { state: { backgroundLocation: location } });
  }

  // Global ⌘K / Ctrl+K shortcut (Zero animation)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setNotifOpen(false);
        setCmdkOpen((v) => !v);
      } else if (e.key === "Escape" && notifOpen) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [notifOpen]);

  // Close notification popover on outside click
  useEffect(() => {
    if (!notifOpen) return;
    function onMouseDown(e: MouseEvent) {
      if (notifAnchorRef.current && !notifAnchorRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, [notifOpen]);

  // Mobile drawer focus trap + Escape
  useEffect(() => {
    if (!menuOpen) return;
    const focusable = () =>
      [
        menuButtonRef.current,
        ...Array.from(sidebarRef.current?.querySelectorAll<HTMLElement>("a, button") || []),
      ].filter((el): el is HTMLElement => el !== null);

    sidebarRef.current?.querySelector<HTMLElement>("a")?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        return;
      }
      if (event.key !== "Tab") return;
      const elements = focusable();
      if (!elements.length) return;
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function signOut() {
    requestLeave(() => {
      logout();
      navigate("/login");
    });
  }

  return (
    <div className={`ent-shell ${menuOpen ? "is-menu-open" : ""}`}>
      {menuOpen && (
        <button
          className="ent-mobile-backdrop"
          type="button"
          tabIndex={-1}
          aria-label="Fechar menu"
          onClick={closeMenu}
        />
      )}

      <aside
        ref={sidebarRef}
        className="ent-sidebar"
        id="main-navigation"
        aria-label="Menu principal"
      >
        <div className="ent-sidebar-brand">
          <ParcelBuddy variant="prep" size={32} />
          <span className="ent-sidebar-brand-name">Entreguei</span>
        </div>

        <div className="ent-sidebar-kicker">Menu</div>
        <nav className="ent-sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={closeMenu}
              className={({ isActive }) =>
                isActive ? "ent-nav-link is-active" : "ent-nav-link"
              }
            >
              <NavSvg name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="ent-sidebar-spacer" />

        <div className="ent-sidebar-user">
          <div className="ent-user-avatar" aria-hidden="true">
            {getInitials(user?.login)}
          </div>
          <div className="ent-user-meta">
            <div className="ent-user-name">{user?.login || "Usuário"}</div>
            <div className="ent-user-role">{roleLabel}</div>
          </div>
          <button
            type="button"
            className="ent-logout-btn"
            onClick={signOut}
            title="Sair"
            aria-label="Sair da conta"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </aside>

      <main className="ent-main">
        <header className="ent-topbar">
          <button
            ref={menuButtonRef}
            className="ent-mobile-menu-btn"
            type="button"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={menuOpen}
            aria-controls="main-navigation"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="ent-page-heading">
            <p className="ent-page-kicker">{meta.kicker}</p>
            <h1 className="ent-page-title">{meta.title}</h1>
          </div>

          <div className="ent-topbar-right">
            <button
              type="button"
              className="ent-search-trigger"
              onClick={() => setCmdkOpen(true)}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <span>Buscar pedido, cliente…</span>
              <span className="ent-kbd">⌘K</span>
            </button>

            <div className="ent-popover-anchor" ref={notifAnchorRef}>
              <button
                type="button"
                className="ent-icon-circle"
                aria-label="Notificações"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((v) => !v)}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                {hasUnread && <span className="ent-notif-dot" />}
              </button>

              <div className={`ent-popover ${notifOpen ? "is-open" : ""}`} role="region" aria-label="Central de notificações">
                <div className="ent-popover-head">
                  <span>Notificações</span>
                  {hasUnread && (
                    <button
                      type="button"
                      className="ent-popover-action"
                      onClick={() => {
                        setHasUnread(false);
                        setNotifOpen(false);
                        toast.success("Notificações marcadas como lidas");
                      }}
                    >
                      Marcar lidas
                    </button>
                  )}
                </div>
                <div className={`ent-notif-item ${hasUnread ? "is-unread" : ""}`}>
                  <strong>Sessão sincronizada</strong>
                  <span className="ent-notif-sub">Pedidos e estoque conectados ao servidor.</span>
                  <span className="ent-notif-time">agora</span>
                </div>
              </div>
            </div>

            {meta.secondaryCta && (
              <button
                type="button"
                className="ent-btn-secondary"
                style={{ height: 40, padding: "0 16px" }}
                onClick={() =>
                  window.dispatchEvent(new Event(meta.secondaryCta!.event))
                }
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>{meta.secondaryCta.label}</span>
              </button>
            )}

            {meta.cta && (
              <button
                type="button"
                className={
                  meta.cta.variant === "navy"
                    ? "ent-cta-navy"
                    : "ent-cta-primary"
                }
                onClick={() => {
                  if (meta.cta?.action === "order") {
                    openNewOrder();
                  } else if (meta.cta?.action === "crud-new") {
                    window.dispatchEvent(new Event("entreguei:crud-new"));
                  } else if (meta.cta?.action === "export-pdf") {
                    window.dispatchEvent(new Event("entreguei:export-pdf"));
                  }
                }}
              >
                <span>{meta.cta.label}</span>
              </button>
            )}
          </div>
        </header>

        <section className="ent-page-outlet">
          <Outlet />
        </section>
      </main>

      <CommandPalette
        open={cmdkOpen}
        onClose={() => setCmdkOpen(false)}
        onNewOrder={openNewOrder}
      />
    </div>
  );
}
