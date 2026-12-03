import { createContext, useContext, useEffect, useState } from "react";
import { api, post } from "../services/api";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("triagex_user")); } catch { return null; }
  });
  const [checking, setChecking] = useState(Boolean(localStorage.getItem("triagex_token")));

  useEffect(() => {
    if (!localStorage.getItem("triagex_token")) { setChecking(false); return; }
    api("/auth/me").then(data => setUser(data.user))
      .catch(() => { localStorage.removeItem("triagex_token"); localStorage.removeItem("triagex_user"); setUser(null); })
      .finally(() => setChecking(false));
  }, []);

  async function signIn(email, password) {
    const data = await post("/auth/login", { email, password });
    localStorage.setItem("triagex_token", data.token);
    localStorage.setItem("triagex_user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }
  function signOut() {
    localStorage.removeItem("triagex_token");
    localStorage.removeItem("triagex_user");
    setUser(null);
  }
  return <AuthContext.Provider value={{ user, checking, signIn, signOut }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
