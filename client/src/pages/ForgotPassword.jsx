import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ArrowLeft, Mail } from "lucide-react";
import { post } from "../services/api";
export default function ForgotPassword(){
 const [email,setEmail]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);const navigate=useNavigate();
 async function submit(e){e.preventDefault();setBusy(true);setError("");try{await post("/auth/forgot-password",{email});navigate("/verify-otp",{state:{email,purpose:"password_reset"}});}catch(err){setError(err.message);}finally{setBusy(false);}}
 return <div className="simple-page"><div className="simple-card"><Link to="/login" className="auth-brand dark"><span className="brand-mark"><Activity/></span> triage<span className="brand-x">x</span></Link><div className="otp-icon"><Mail/></div><div className="form-eyebrow">ACCOUNT RECOVERY</div><h1>Forgot password?</h1><p>No worries. Enter your registered email and we'll send you a secure reset code.</p><form onSubmit={submit}><label>Email address</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required/><button className="primary-button" disabled={busy}>{busy?"Sending…":"Send reset code"}</button></form>{error&&<div className="form-error">{error}</div>}<Link className="back-link" to="/login"><ArrowLeft size={14}/> Back to sign in</Link></div></div>;
}
