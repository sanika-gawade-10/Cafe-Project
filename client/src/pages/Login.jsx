 import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Coffee,
  Eye,
  EyeOff,
  Heart,
  Leaf,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const { signIn, user, checking } = useAuth();
  const navigate = useNavigate();

  if (checking) {
    return <div className="cafe-login-loading">Preparing your table…</div>;
  }

  if (user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/customer"} replace />;
  }

 async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const signedInUser = await signIn(email.trim(), password);
      navigate(signedInUser.role === "admin" ? "/admin" : "/customer", {
        replace: true
      });
    } catch (loginError) {
      setError(loginError.message || "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="cafe-login-page">
      <section className="cafe-login-visual">
        <a href="/#home" className="cafe-login-brand">
          <span className="cafe-login-brand-icon"><Coffee size={22} /></span>
          <span>brew <i>&</i> bloom<small>CAFÉ · KITCHEN</small></span>
        </a>

        <div className="cafe-login-photo" aria-hidden="true">
          <img
            src="https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1400&q=90"
            alt=""
          />
          <div className="cafe-login-photo-shade" />
        </div>

        <div className="cafe-login-welcome">
          <span className="cafe-login-eyebrow"><Sparkles size={14} /> A LITTLE PAUSE IN YOUR DAY</span>
          <h1>Good to have<br />you <em>back.</em></h1>
          <p>We're happy you're here. Sign in to keep up with your conversations and get the help you need.</p>
          <div className="cafe-login-promise">
            <span><Heart size={18} /></span>
            <div><b>Every conversation matters.</b><small>We're here to make your experience a little better.</small></div>
          </div>
        </div>

        <div className="cafe-login-visual-footer">
          <span>GOOD FOOD. GOOD COFFEE. GOOD COMPANY.</span>
          <span>BREWED WITH CARE <Heart size={12} /></span>
        </div>
      </section>

      <section className="cafe-login-panel">
        <div className="cafe-login-form-wrap">
          <a href="/#home" className="cafe-login-back">← Back to café</a>
          <div className="cafe-login-mobile-brand"><Coffee size={21} /> brew <i>&</i> bloom</div>

          <div className="cafe-login-form-heading">
            <span className="cafe-login-eyebrow">WELCOME BACK</span>
            <h2>Come on in.</h2>
            <p>Sign in to your Brew & Bloom account.</p>
          </div>

          <form onSubmit={submit} className="cafe-login-form">
            <div className="cafe-login-field">
              <label htmlFor="login-email">Email address</label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div className="cafe-login-field">
              <div className="cafe-login-label-row">
                <label htmlFor="login-password">Password</label>
                <Link to="/forgot-password">Forgot password?</Link>
              </div>
              <div className="cafe-login-password">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && <div className="cafe-login-error" role="alert">{error}</div>}

            <button className="cafe-login-submit" type="submit" disabled={busy}>
              {busy ? "Signing you in…" : "Sign in to your account"}
              <ArrowRight size={17} />
            </button>
          </form>

          <p className="cafe-login-register">New around here? <Link to="/register">Create an account</Link></p>

          <div className="cafe-login-secure"><ShieldCheck size={15} /> Your account and conversations are kept secure.</div>
          <div className="cafe-login-bottom-note"><Leaf size={15} /> Take a breath. You're in the right place.</div>
        </div>
      </section>
    </main>
  );
}
