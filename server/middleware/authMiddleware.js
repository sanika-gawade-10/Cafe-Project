const jwt = require("jsonwebtoken");
const db = require("../config/db");

function authenticate(req,res,next){
 const token=(req.headers.authorization||"").replace(/^Bearer\s+/i,"");
 if(!token)return res.status(401).json({message:"Please sign in to continue."});
 try{
  const decoded=jwt.verify(token,process.env.JWT_SECRET);
  const user=db.prepare("SELECT id,first_name,middle_name,last_name,email,role,email_verified FROM users WHERE id=?").get(decoded.id);
  if(!user)return res.status(401).json({message:"Account no longer exists."});
  req.user=user;next();
 }catch{return res.status(401).json({message:"Your session is invalid or expired. Please sign in again."});}
}
function requireRole(role){return(req,res,next)=>req.user?.role===role?next():res.status(403).json({message:"You do not have permission to access this resource."});}
module.exports={authenticate,requireRole};
