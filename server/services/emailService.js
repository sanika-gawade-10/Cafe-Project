const nodemailer=require("nodemailer");
function configured(){return Boolean(process.env.EMAIL_HOST&&process.env.EMAIL_USER&&process.env.EMAIL_PASS);}
async function sendOTPEmail(email,otp,purpose){
 if(!configured())throw new Error("Email service is not configured. Add SMTP credentials to server/.env.");
 const transporter=nodemailer.createTransport({
  host:process.env.EMAIL_HOST,port:Number(process.env.EMAIL_PORT||465),
  secure:String(process.env.EMAIL_SECURE||"true")==="true",
  auth:{user:process.env.EMAIL_USER,pass:process.env.EMAIL_PASS}
 });
 const reset=purpose==="password_reset";
 await transporter.sendMail({
  from:process.env.EMAIL_FROM||process.env.EMAIL_USER,to:email,
  subject:reset?"Your TriageX password reset code":"Verify your TriageX email",
  text:`Your TriageX verification code is ${otp}. It expires in 2 minutes. If you did not request this, ignore this email.`,
  html:`<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:28px;color:#203247"><h2 style="color:#207d69">TriageX</h2><h3>${reset?"Reset your password":"Verify your email address"}</h3><p>Use this one-time verification code:</p><div style="font-size:32px;letter-spacing:9px;font-weight:bold;padding:18px;background:#eef7f3;border-radius:10px;text-align:center">${otp}</div><p>This code expires in <b>2 minutes</b>. Do not share it with anyone.</p><small>If you did not request this, you can safely ignore this email.</small></div>`
 });
}
module.exports={sendOTPEmail};
