import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, Check, Eye, EyeOff } from "lucide-react";
import { post } from "../services/api";

const rules = [
  ["8 or more characters", value => value.length >= 8],
  ["Uppercase letter", value => /[A-Z]/.test(value)],
  ["Lowercase letter", value => /[a-z]/.test(value)],
  ["Number", value => /[0-9]/.test(value)],
  ["Special character", value => /[^A-Za-z0-9]/.test(value)]
];

export default function ResetPassword() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");

    if (!rules.every(rule => rule[1](password))) {
      setError("Password does not meet all requirements.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      await post("/auth/reset-password", {
        email: state.email,
        otp: state.otp,
        newPassword: password
      });
      navigate("/login", {
        state: { passwordReset: true }
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  if (!state?.email || !state?.otp) {
    return (
      <div className="simple-page">
        <div className="simple-card">
          <h2>Reset session expired</h2>
          <Link to="/forgot-password">Request another code</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="simple-page">
      <div className="simple-card">
        <Link to="/login" className="auth-brand dark">
          <span className="brand-mark"><Activity /></span>
          triage<span className="brand-x">x</span>
        </Link>

        <div className="form-eyebrow">CREATE A NEW PASSWORD</div>
        <h1>Reset password</h1>
        <p>Choose a strong password you haven't used in your last five passwords.</p>

        <form onSubmit={submit}>
          <label>New password</label>
          <div className="password-wrap">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={event => setPassword(event.target.value)}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(value => !value)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <div className="password-rules vertical">
            {rules.map(([label, test]) => (
              <span className={test(password) ? "rule-valid" : ""} key={label}>
                <Check size={13} />{label}
              </span>
            ))}
          </div>

          <label>Confirm new password</label>
          <div className="password-wrap">
            <input
              type={showConfirm ? "text" : "password"}
              value={confirm}
              onChange={event => setConfirm(event.target.value)}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              aria-label={showConfirm ? "Hide password" : "Show password"}
              onClick={() => setShowConfirm(value => !value)}
            >
              {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          <button className="primary-button" disabled={busy}>
            {busy ? "Updating…" : "Update password"}
          </button>
        </form>

        {error && <div className="form-error">{error}</div>}
      </div>
    </div>
  );
}
