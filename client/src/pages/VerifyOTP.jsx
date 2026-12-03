import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowLeft, MailCheck } from "lucide-react";
import { post } from "../services/api";

export default function VerifyOTP(){
 const location=useLocation();const navigate=useNavigate();
 const email=location.state?.email||"";const purpose=location.state?.purpose||"email_verification";
 const [otp,setOtp]=useState("");const [message,setMessage]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 async function verify(e){e.preventDefault();setBusy(true);setError("");try{await post(purpose==="password_reset"?"/auth/reset-password-verify":"/auth/verify-email",{email,otp});if(purpose==="password_reset")navigate("/reset-password",{state:{email,otp}});else navigate("/login",{state:{verified:true}});}catch(err){setError(err.message);}finally{setBusy(false);}}
 async function resend(){setError("");setMessage("");try{const d=await post("/auth/resend-otp",{email,purpose});setMessage(d.message);}catch(err){setError(err.message);}}
 if(!email)return <div className="simple-page"><div className="simple-card"><h2>Verification link expired</h2><Link to="/register">Return to registration</Link></div></div>;
 return <div className="simple-page"><div className="simple-card">
  <Link to="/login" className="auth-brand dark"><span className="brand-mark"><Activity/></span> triage<span className="brand-x">x</span></Link>
  <div className="otp-icon"><MailCheck size={27}/></div><div className="form-eyebrow">EMAIL VERIFICATION</div><h1>Check your inbox</h1>
  <p>We sent a 6-digit verification code to <b>{email}</b>. Enter it below to continue.</p>
  <form onSubmit={verify}><label>Verification code</label><input className="otp-input" value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} inputMode="numeric" maxLength={6} placeholder="000000" required/><button className="primary-button" disabled={busy||otp.length!==6}>{busy?"Verifying…":"Verify email"}</button></form>
  {error&&<div className="form-error">{error}</div>}{message&&<div className="success-message">{message}</div>}
  <button className="text-button" onClick={resend}>Resend code</button><Link className="back-link" to="/register"><ArrowLeft size={14}/> Back to registration</Link>
 </div></div>;
}
