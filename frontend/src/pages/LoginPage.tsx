import { FormEvent, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { errorMessage } from "../hooks/useResource";
import Icon from "../components/Icon";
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
  const [mascotHovered, setMascotHovered] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(loginValue.trim(), senha, remember);
      navigate("/dashboard");
    } catch (e) {
      setError(errorMessage(e));
      setErrorTick((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ent-login-page">
      <section className="ent-login-left">
        <header className="ent-brand-bar">
          <div className="ent-brand-lockup">
            <ParcelBuddy variant="prep" size={32} />
            <span className="ent-brand-name">Entreguei</span>
          </div>
          <span className="ent-pill-badge">PAINEL OPERACIONAL</span>
        </header>

        <div className="ent-hero-wrap">
          <h1 className="ent-hero-title">
            Seu dia mais leve.
            <br />
            Seus pedidos
            <span>em movimento.</span>
          </h1>
          <p className="ent-hero-sub">
            Acompanhe vendas, clientes, estoque e relatórios em um painel
            rápido, claro e feito para a rotina da sua loja.
          </p>

          <div
            className="ent-mascot-card"
            onMouseEnter={() => setMascotHovered(true)}
            onMouseLeave={() => setMascotHovered(false)}
          >
            <div className="ent-mascot-stage">
              <span className="ent-mascot-sprite is-prep">
                <ParcelBuddy variant="prep" size={52} />
              </span>
              <span className="ent-mascot-sprite is-done">
                <ParcelBuddy variant="done" size={52} />
              </span>
            </div>
            <div className="ent-mascot-copy">
              <div className="ent-mascot-top">
                <span className="ent-mascot-status">
                  {mascotHovered
                    ? "• PEDIDO #1048 • ENTREGUE"
                    : "• PEDIDO #1048 • EM PREPARO"}
                </span>
                <span className="ent-mascot-hint">
                  {mascotHovered ? "Confirmado ✓" : "Passe o cursor"}
                </span>
              </div>
              <p className="ent-mascot-title">
                {mascotHovered
                  ? "Pedido entregue e confirmado!"
                  : "Tudo sob controle na sua loja"}
              </p>
              <p className="ent-mascot-sub">
                Pedidos, clientes e estoque sincronizados em tempo real
              </p>
            </div>
          </div>
        </div>

        <footer className="ent-login-footer">
          <span>© 2026 Entreguei</span>
          <div className="ent-login-footer-links">
            <span>Privacidade</span>
            <span>Termos de uso</span>
          </div>
        </footer>
      </section>

      <section className="ent-login-right">
        <PixelDitherSky />

        <form
          key={errorTick}
          className={`ent-login-card ${error ? "is-error" : ""}`}
          onSubmit={submit}
        >
          <div>
            <p className="ent-card-kicker">ACESSO À CONTA</p>
            <h2 className="ent-card-title">Acesse sua conta</h2>
            <p className="ent-card-sub">
              Entre com seu usuário e senha para gerenciar sua loja.
            </p>
          </div>

          <div className="ent-field">
            <label htmlFor="ent-login-user">Usuário</label>
            <input
              id="ent-login-user"
              value={loginValue}
              onChange={(e) => setLoginValue(e.target.value)}
              placeholder="Digite seu usuário"
              required
              autoComplete="username"
            />
          </div>

          <div className="ent-field">
            <div className="ent-field-head">
              <label htmlFor="ent-login-pass">Senha</label>
            </div>
            <div className="ent-password-wrap">
              <input
                id="ent-login-pass"
                type={showPassword ? "text" : "password"}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua senha"
                required
                autoComplete="current-password"
              />
              <button
                type="button"
                className="ent-eye-btn"
                aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((v) => !v)}
              >
                <Icon name="eye" />
              </button>
            </div>
          </div>

          <label className="ent-remember">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Manter conectado neste dispositivo
          </label>

          {error && (
            <div className="ent-form-error" role="alert">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="ent-submit-btn"
            disabled={loading}
          >
            {loading ? (
              <>
                <span className="ent-spinner" aria-hidden="true" />
                Entrando…
              </>
            ) : (
              <>Entrar no painel ↗</>
            )}
          </button>

          <p className="ent-card-foot">
            Problemas de acesso? <span>Contate o administrador</span>
          </p>
        </form>
      </section>
    </div>
  );
}
