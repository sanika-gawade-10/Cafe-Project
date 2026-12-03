const router=require("express").Router();
const bcrypt=require("bcryptjs");
const crypto=require("crypto");
const jwt=require("jsonwebtoken");
const db=require("../config/db");
const {sendOTPEmail}=require("../services/emailService");

const emailOK=v=>typeof v==="string"&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const passwordOK=v=>typeof v==="string"&&v.length>=8&&/[A-Z]/.test(v)&&/[a-z]/.test(v)&&/[0-9]/.test(v)&&/[^A-Za-z0-9]/.test(v);
const hash=v=>crypto.createHash("sha256").update(v).digest("hex");
const makeOTP=()=>crypto.randomInt(100000,1000000).toString();

async function issueOTP(user,purpose){
 const otp=makeOTP(),now=Date.now();
 db.prepare("UPDATE otp_verifications SET used_at=? WHERE user_id=? AND purpose=? AND used_at IS NULL").run(new Date().toISOString(),user.id,purpose);
 db.prepare("INSERT INTO otp_verifications(user_id,otp_hash,purpose,expires_at,resend_after) VALUES(?,?,?,?,?)")
 .run(user.id,hash(otp),purpose,new Date(now+120000).toISOString(),new Date(now+30000).toISOString());
 try{await sendOTPEmail(user.email,otp,purpose);}
 catch(e){db.prepare("UPDATE otp_verifications SET used_at=? WHERE user_id=? AND purpose=? AND used_at IS NULL").run(new Date().toISOString(),user.id,purpose);throw e;}
}
function latestOTP(userId,purpose){return db.prepare("SELECT * FROM otp_verifications WHERE user_id=? AND purpose=? AND used_at IS NULL ORDER BY id DESC LIMIT 1").get(userId,purpose);}
function verifyOTP(record,otp){
 if(!record)return"Code not found. Request a new code.";
 if(new Date(record.expires_at)<new Date())return"Code expired. Request a new code.";
 if(record.attempts>=5)return"Too many attempts. Request a new code.";
 if(record.otp_hash!==hash(otp)){db.prepare("UPDATE otp_verifications SET attempts=attempts+1 WHERE id=?").run(record.id);return"Incorrect verification code.";}
 db.prepare("UPDATE otp_verifications SET used_at=? WHERE id=?").run(new Date().toISOString(),record.id);
 return null;
}

router.post("/register",async(req,res)=>{
 try{
  const {firstName,middleName,lastName,country,city,phone,email,password,confirmPassword,terms}=req.body;
  if(!firstName?.trim()||!lastName?.trim()||!country||!city||!phone||!emailOK(email)||!passwordOK(password)||password!==confirmPassword||terms!==true)
   return res.status(400).json({message:"Please complete all required fields and password requirements."});
  if(!/^\+\d{8,15}$/.test(phone))return res.status(400).json({message:"Enter a valid international phone number."});
  if(country==="India"&&!/^\+91\d{10}$/.test(phone))return res.status(400).json({message:"Indian phone numbers must contain exactly 10 digits after +91."});
  if(db.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").get(email.trim()))return res.status(409).json({message:"An account with this email already exists."});
  if(db.prepare("SELECT id FROM users WHERE phone=?").get(phone))return res.status(409).json({message:"This phone number is already registered."});
  const result=db.prepare(`INSERT INTO users(first_name,middle_name,last_name,country,city,phone,email,password_hash,role,email_verified,terms_accepted)
   VALUES(?,?,?,?,?,?,?,?, 'customer',0,1)`).run(firstName.trim(),middleName?.trim()||null,lastName.trim(),country,city,phone,email.trim().toLowerCase(),await bcrypt.hash(password,12));
  const user={id:result.lastInsertRowid,email:email.trim().toLowerCase()};
  try{await issueOTP(user,"email_verification");}
  catch(e){db.prepare("DELETE FROM users WHERE id=?").run(user.id);return res.status(503).json({message:e.message});}
  res.status(201).json({message:"Account created. A verification code has been sent to your email."});
 }catch(e){console.error("Registration error:",e.message);res.status(500).json({message:"Unable to create account."});}
});

router.post("/verify-email",async(req,res)=>{
 const {email,otp}=req.body;if(!emailOK(email)||!/^\d{6}$/.test(otp||""))return res.status(400).json({message:"Enter your email and six-digit code."});
 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());
 if(!user)return res.status(400).json({message:"Invalid verification details."});
 if(user.email_verified)return res.json({message:"Email is already verified."});
 const error=verifyOTP(latestOTP(user.id,"email_verification"),otp);
 if(error)return res.status(400).json({message:error});
 db.prepare("UPDATE users SET email_verified=1 WHERE id=?").run(user.id);
 res.json({message:"Email verified successfully. You can now sign in."});
});

router.post("/resend-otp",async(req,res)=>{
 const {email,purpose="email_verification"}=req.body;
 if(!emailOK(email)||!["email_verification","password_reset"].includes(purpose))return res.status(400).json({message:"Invalid request."});

 const genericMessage="If the account is eligible, a new verification code will be sent.";
 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());

 if(user && !(purpose==="email_verification" && user.email_verified)){
  const previous=db.prepare("SELECT * FROM otp_verifications WHERE user_id=? AND purpose=? ORDER BY id DESC LIMIT 1").get(user.id,purpose);
  const cooldownActive=previous&&new Date(previous.resend_after)>new Date();

  if(!cooldownActive){
   try{await issueOTP(user,purpose);}
   catch(error){console.error("OTP resend email could not be sent:",error.message);}
  }
 }

 // Keep the public response identical for unknown, verified and cooldown cases.
 res.json({message:genericMessage});
});

router.post("/login",async(req,res)=>{
 const {email,password}=req.body;
 if(!emailOK(email)||typeof password!=="string")return res.status(400).json({message:"Enter a valid email and password."});
 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());
 if(!user||!await bcrypt.compare(password,user.password_hash))return res.status(401).json({message:"Invalid email or password."});
 if(user.role==="customer"&&!user.email_verified)return res.status(403).json({message:"Please verify your email before signing in."});
 if(!process.env.JWT_SECRET)return res.status(500).json({message:"Authentication is not configured."});
 const token=jwt.sign({id:user.id,role:user.role},process.env.JWT_SECRET,{expiresIn:"12h"});
 res.json({token,user:{id:user.id,firstName:user.first_name,lastName:user.last_name,email:user.email,role:user.role}});
});

router.post("/forgot-password",async(req,res)=>{
 const {email}=req.body;
 if(!emailOK(email))return res.status(400).json({message:"Enter a valid email address."});

 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());

 if(user){
  const previous=db.prepare("SELECT * FROM otp_verifications WHERE user_id=? AND purpose='password_reset' ORDER BY id DESC LIMIT 1").get(user.id);
  const cooldownActive=previous&&new Date(previous.resend_after)>new Date();

  if(!cooldownActive){
   try{
    await issueOTP(user,"password_reset");
   }catch(error){
    // Keep the public response identical to avoid revealing account existence.
    console.error("Password reset email could not be sent:",error.message);
   }
  }
 }

 res.json({message:"If an account exists, a password reset code has been sent."});
});

router.post("/reset-password-verify",(req,res)=>{
 const {email,otp}=req.body;if(!emailOK(email)||!/^\d{6}$/.test(otp||""))return res.status(400).json({message:"Enter valid reset details."});
 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());
 if(!user)return res.status(400).json({message:"Invalid or expired code."});
 const record=latestOTP(user.id,"password_reset");if(!record)return res.status(400).json({message:"Invalid or expired code."});
 if(new Date(record.expires_at)<new Date()||record.attempts>=5)return res.status(400).json({message:"Code expired or maximum attempts reached."});
 if(record.otp_hash!==hash(otp)){db.prepare("UPDATE otp_verifications SET attempts=attempts+1 WHERE id=?").run(record.id);return res.status(400).json({message:"Incorrect code."});}
 res.json({message:"Code verified. Continue to set a new password."});
});

router.post("/reset-password",async(req,res)=>{
 const {email,otp,newPassword}=req.body;
 if(!emailOK(email)||!/^\d{6}$/.test(otp||"")||!passwordOK(newPassword))return res.status(400).json({message:"Enter a valid code and a strong new password."});
 const user=db.prepare("SELECT * FROM users WHERE email=? COLLATE NOCASE").get(email.trim());
 if(!user)return res.status(400).json({message:"Invalid or expired code."});
 const record=latestOTP(user.id,"password_reset");
 if(!record||new Date(record.expires_at)<new Date()||record.attempts>=5)return res.status(400).json({message:"Code expired. Request a new one."});
 if(record.otp_hash!==hash(otp)){db.prepare("UPDATE otp_verifications SET attempts=attempts+1 WHERE id=?").run(record.id);return res.status(400).json({message:"Incorrect code."});}

 // Check the current password plus the four most recently replaced passwords.
 const previousHashes = [
  user.password_hash,
  ...db.prepare("SELECT password_hash FROM password_history WHERE user_id=? ORDER BY id DESC LIMIT 4").all(user.id).map(row=>row.password_hash)
 ];
 for(const oldHash of previousHashes){
  if(await bcrypt.compare(newPassword,oldHash)){
   return res.status(400).json({message:"You cannot reuse any of your last 5 passwords. Please choose a different password."});
  }
 }

 const newHash = await bcrypt.hash(newPassword,12);
 const updatePassword = db.transaction(()=>{
  db.prepare("INSERT INTO password_history(user_id,password_hash) VALUES(?,?)").run(user.id,user.password_hash);
  db.prepare("DELETE FROM password_history WHERE user_id=? AND id NOT IN (SELECT id FROM password_history WHERE user_id=? ORDER BY id DESC LIMIT 4)").run(user.id,user.id);
  db.prepare("UPDATE users SET password_hash=? WHERE id=?").run(newHash,user.id);
  db.prepare("UPDATE otp_verifications SET used_at=? WHERE id=?").run(new Date().toISOString(),record.id);
 });
 updatePassword();
 res.json({message:"Password updated successfully."});
});

const {authenticate}=require("../middleware/authMiddleware");
router.get("/me",authenticate,(req,res)=>res.json({user:{id:req.user.id,firstName:req.user.first_name,lastName:req.user.last_name,email:req.user.email,role:req.user.role}}));
module.exports=router;
