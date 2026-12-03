import { useMemo, useState } from "react";
import Select from "react-select";
import { Country, City } from "country-state-city";
import { isValidPhoneNumber } from "libphonenumber-js";
import { Link, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, Check, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { post } from "../services/api";

const countries=Country.getAllCountries();
const passwordRules=[
  ["length", "At least 8 characters", v=>v.length>=8],
  ["upper", "One uppercase letter", v=>/[A-Z]/.test(v)],
  ["lower", "One lowercase letter", v=>/[a-z]/.test(v)],
  ["number", "One number", v=>/[0-9]/.test(v)],
  ["symbol", "One special character", v=>/[^A-Za-z0-9]/.test(v)]
];
const selectStyles={
  control:(base,state)=>({...base,minHeight:48,borderRadius:9,borderColor:state.isFocused?"#328c79":"#dce3e9",boxShadow:state.isFocused?"0 0 0 3px #328c7918":"none",fontSize:14}),
  menu:(base)=>({...base,zIndex:20,fontSize:14}),
  option:(base,state)=>({...base,background:state.isSelected?"#247d6b":state.isFocused?"#eef7f4":"white",color:state.isSelected?"white":"#253448"})
};

export default function Register(){
 const [form,setForm]=useState({firstName:"",middleName:"",lastName:"",country:"IN",city:"",phone:"",email:"",password:"",confirmPassword:"",terms:false});
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);const [show,setShow]=useState(false);const navigate=useNavigate();
 const selectedCountry=countries.find(c=>c.isoCode===form.country);
 const cities=useMemo(()=>form.country?City.getCitiesOfCountry(form.country)||[]:[],[form.country]);
 const countryOptions=countries.map(c=>({value:c.isoCode,label:`${c.flag}  ${c.name} (${c.phonecode.startsWith("+")?c.phonecode:"+"+c.phonecode})`}));
 const cityOptions=cities.map(c=>({value:c.name,label:c.name}));
 const rules=passwordRules.map(([key,label,test])=>({key,label,valid:test(form.password)}));
 const strong=rules.every(r=>r.valid);
 const phoneValid=selectedCountry && isValidPhoneNumber(`+${selectedCountry.phonecode.replace("+","")}${form.phone}`,form.country);
 function update(key,value){setForm(f=>({...f,[key]:value}));}
 async function submit(e){
  e.preventDefault();setError("");
  if(!strong)return setError("Please meet all password requirements.");
  if(form.password!==form.confirmPassword)return setError("Passwords do not match.");
  if(!form.terms)return setError("Please accept the Terms and Conditions.");
  if(!phoneValid)return setError("Enter a valid phone number for the selected country.");
  setBusy(true);
  try{
   await post("/auth/register",{...form,phone:`+${selectedCountry.phonecode.replace("+","")}${form.phone}`,country:selectedCountry.name});
   navigate("/verify-otp",{state:{email:form.email,purpose:"email_verification"}});
  }catch(err){setError(err.message);}finally{setBusy(false);}
 }
 return <div className="register-screen">
  <header className="register-header"><Link to="/login" className="auth-brand dark"><span className="brand-mark"><Activity/></span> triage<span className="brand-x">x</span></Link><span>Already have an account? <Link to="/login">Sign in</Link></span></header>
  <main className="register-main">
   <div className="register-heading"><div className="form-eyebrow">GET STARTED WITH TRIAGEX</div><h1>Create your account</h1><p>Set up your secure workspace and get support when you need it.</p></div>
   <form className="register-card" onSubmit={submit}>
    <div className="section-heading"><span>01</span><div><b>Personal information</b><small>Tell us a little about yourself.</small></div></div>
    <div className="form-grid three">
     <div><label>First name <i>*</i></label><input value={form.firstName} onChange={e=>update("firstName",e.target.value)} required placeholder="First name"/></div>
     <div><label>Middle name <small>(optional)</small></label><input value={form.middleName} onChange={e=>update("middleName",e.target.value)} placeholder="Middle name"/></div>
     <div><label>Last name <i>*</i></label><input value={form.lastName} onChange={e=>update("lastName",e.target.value)} required placeholder="Last name"/></div>
    </div>
    <div className="section-heading section-gap"><span>02</span><div><b>Location and contact</b><small>Choose your country to set the calling code.</small></div></div>
    <div className="form-grid two">
     <div><label>Country <i>*</i></label><Select options={countryOptions} styles={selectStyles} value={countryOptions.find(o=>o.value===form.country)} onChange={o=>{update("country",o?.value||"");update("city","");update("phone","");}} placeholder="Search country…" isSearchable/></div>
     <div><label>City <i>*</i></label><Select options={cityOptions} styles={selectStyles} value={cityOptions.find(o=>o.value===form.city)} onChange={o=>update("city",o?.value||"")} placeholder={form.country?"Search city…":"Select a country first"} isSearchable isDisabled={!form.country}/></div>
     <div className="full"><label>Phone number <i>*</i></label><div className="phone-input"><span>{selectedCountry?`+${selectedCountry.phonecode.replace("+","")}`:"+Code"}</span><input value={form.phone} onChange={e=>update("phone",e.target.value.replace(/\D/g,""))} placeholder="Enter phone number" inputMode="numeric" maxLength={15} required/></div><small className="field-hint">Enter your number without the country code. India requires exactly 10 digits.</small></div>
     <div className="full"><label>Email address <i>*</i></label><input type="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="you@example.com" autoComplete="email" required/><small className="field-hint">We'll send a verification code to this address.</small></div>
    </div>
    <div className="section-heading section-gap"><span>03</span><div><b>Secure your account</b><small>Create a strong password to protect your account.</small></div></div>
    <div className="form-grid two">
     <div><label>Password <i>*</i></label><div className="password-wrap"><input type={show?"text":"password"} value={form.password} onChange={e=>update("password",e.target.value)} placeholder="Create a password" required/><button type="button" onClick={()=>setShow(!show)}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></div>
     <div><label>Confirm password <i>*</i></label><input type="password" value={form.confirmPassword} onChange={e=>update("confirmPassword",e.target.value)} placeholder="Re-enter password" required/></div>
    </div>
    <div className="password-rules">{rules.map(r=><span className={r.valid?"rule-valid":""} key={r.key}><Check size={13}/>{r.label}</span>)}</div>
    <label className="terms-check"><input type="checkbox" checked={form.terms} onChange={e=>update("terms",e.target.checked)}/><span>I agree to the <a href="/terms" target="_blank" rel="noopener noreferrer">Terms and Conditions</a> and understand how my information is used.</span></label>
    {error&&<div className="form-error">{error}</div>}
    <button className="primary-button register-submit" disabled={busy}>{busy?"Creating account…":"Create account"} <ArrowRight size={17}/></button>
    <p className="privacy-note"><ShieldCheck size={14}/> Your information is encrypted and handled securely.</p>
   </form>
  </main>
 </div>;
}
