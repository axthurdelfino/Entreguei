import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { errorMessage } from "../hooks/useResource";
import ParcelBuddy from "../components/ParcelBuddy";
import PixelDitherSky from "../components/PixelDitherSky";
import "../styles/login.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, login } = useAuth();
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loginValue, setLoginValue] = useState("");
  const [senha, setSenha] = useState("");
  const [error, setError] = useState("");
  const [errorTick, setErrorTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [mascotDone, setMascotDone] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(loginValue.trim(), senha, remember);
      setMascotDone(true);
      navigate("/dashboard");
    } catch (e) {
      setError(errorMessage(e));
      setErrorTick((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="ent-login-shell">
      {/* LEFT NAVY HERO PANEL */}
      <section className="ent-hero-panel" aria-label="Apresentação Entreguei">
        <header className="ent-brand-bar">
          <div className="ent-brand-lockup">
            <ParcelBuddy variant="prep" size={32} />
            <span className="ent-brand-name">Entreguei</span>
          </div>
          <span className="ent-env-pill">Painel operacional</span>
        </header>

        <div className="ent-hero-copy">
          <h1>
            Seu dia mais leve.
            <br />
            Seus pedidos
            <span className="ent-accent">em movimento.</span>
          </h1>
          <p>
            Acompanhe vendas, clientes, estoque e relatórios em um painel
            rápido, claro e feito para a rotina da sua loja.
          </p>
        </div>

        {/* INTERACTIVE PARCEL BUDDY CARD */}
        <div
          className="ent-mascot-card"
          data-testid="mascot-card"
          data-state={mascotDone ? "entregue" : "em-preparo"}
          role="button"
          tabIndex={0}
          aria-label="Status do pedido com mascote Parcel Buddy"
          onMouseEnter={() => setMascotDone(true)}
          onMouseLeave={() => setMascotDone(false)}
          onFocus={() => setMascotDone(true)}
          onBlur={() => setMascotDone(false)}
        >
          <div className="ent-mascot-stage">
            <div className="ent-mascot-svg-wrap">
              <ParcelBuddy variant={mascotDone ? "done" : "prep"} size={60} />
            </div>
          </div>
          <div className="ent-mascot-copy">
            <div className="ent-mascot-meta">
              <span className="ent-status-dot" />
              <span className="ent-status-mono" data-testid="mascot-status-tag">
                {mascotDone
                  ? "PEDIDO #1048 • ENTREGUE"
                  : "PEDIDO #1048 • EM PREPARO"}
              </span>
              <span className="ent-status-pill" data-testid="mascot-status-pill">
                {mascotDone ? "Confirmado ✓" : "Passe o cursor"}
              </span>
            </div>
            <div className="ent-mascot-title" data-testid="mascot-title">
              {mascotDone
                ? "Pedido entregue e confirmado!"
                : "Tudo sob controle na sua loja"}
            </div>
            <div className="ent-mascot-sub" data-testid="mascot-sub">
              {mascotDone
                ? "Estoque atualizado automaticamente em tempo real"
                : "Pedidos, clientes e estoque sincronizados em tempo real"}
            </div>
          </div>
        </div>

        <footer className="ent-hero-footer">
          <span>© 2026 Entreguei</span>
          <nav aria-label="Links legais">
            <a href="#privacidade" onClick={(e) => e.preventDefault()}>
              Privacidade
            </a>
            <a href="#termos" onClick={(e) => e.preventDefault()}>
              Termos de uso
            </a>
          </nav>
        </footer>
      </section>

      {/* RIGHT SEAMLESS PIXELATED SKY + FORM CARD */}
      <section className="ent-form-panel" aria-label="Formulário de login">
        <PixelDitherSky />

        <div key={errorTick} className={`ent-form-card ${error ? "is-error" : ""}`}>
          <div className="ent-form-head">
            <span className="ent-eyebrow">Acesso à conta</span>
            <h2>Acesse sua conta</h2>
            <p>Entre com seu usuário e senha para gerenciar sua loja.</p>
          </div>

          <form className="ent-form" onSubmit={submit}>
            <div className="ent-field">
              <label htmlFor="ent-login-user">Usuário</label>
              <div className="ent-input-wrap">
                <input
                  id="ent-login-user"
                  name="login"
                  type="text"
                  autoComplete="username"
                  placeholder="Digite seu usuário"
                  value={loginValue}
                  onChange={(e) => setLoginValue(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="ent-field">
              <div className="ent-field-top">
                <label htmlFor="ent-login-pass">Senha</label>
              </div>
              <div className="ent-input-wrap">
                <input
                  id="ent-login-pass"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="ent-icon-btn"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
            </div>

            <label className="ent-remember-row">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />
              <span>Manter conectado neste dispositivo</span>
            </label>

            {error && (
              <div className="ent-error-msg" role="alert">
                {error}
              </div>
            )}

            <button type="submit" className="ent-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="ent-spinner" aria-hidden="true" />
                  <span>Entrando…</span>
                </>
              ) : (
                <>
                  <span>Entrar no painel</span>
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#6690FF"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M7 17 17 7M8 7h9v9" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="ent-form-footer">
            Problemas de acesso?{" "}
            <span className="ent-link-inline">Contate o administrador</span>
          </div>
        </div>
      </section>
    </main>
  );
}
