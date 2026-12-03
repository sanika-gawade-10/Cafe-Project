require("dotenv").config();
const readline=require("readline");
const bcrypt=require("bcryptjs");
const db=require("../config/db");
const rl=readline.createInterface({input:process.stdin,output:process.stdout});
const ask=q=>new Promise(resolve=>rl.question(q,resolve));
(async()=>{
 try{
  const first=await ask("Admin first name: ");
  const last=await ask("Admin last name: ");
  const email=(await ask("Admin email: ")).trim().toLowerCase();
  const password=await ask("Admin password (hidden input is not available in this simple seed script; do not share it): ");
  if(!first||!last||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<8||!/[A-Z]/.test(password)||!/[a-z]/.test(password)||!/[0-9]/.test(password)||!/[^A-Za-z0-9]/.test(password))throw new Error("Provide names, a valid email and a strong password.");
  const existing=db.prepare("SELECT id FROM users WHERE email=? COLLATE NOCASE").get(email);
  if(existing)throw new Error("This email already exists. Use another email or manage the existing account.");
  db.prepare("INSERT INTO users(first_name,last_name,email,password_hash,role,email_verified,terms_accepted) VALUES(?,?,?,?, 'admin',1,1)")
   .run(first,last,email,await bcrypt.hash(password,12));
  console.log("Admin account created. Sign in using the shared login page.");
 }catch(e){console.error(e.message);process.exitCode=1;}
 finally{rl.close();db.close();}
})();
