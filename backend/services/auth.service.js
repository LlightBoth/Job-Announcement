const { query } = require('./db.service');
const { sanitizeUser,createUser,getUserByEmail } = require('./users.service');
const { httpError,requirePassword,requireText } = require('./validate');
const { hashPassword,verifyPassword } = require('./password');

async function login(email,password) {
  const normalized=requireText(email,'email').toLowerCase();
  const user=await getUserByEmail(normalized);
  if(!user) throw httpError(401,'No account found with that email address.');
  if(typeof password!=='string' || !(await verifyPassword(password,user.password))) throw httpError(401,'Incorrect password. Please try again.');
  return sanitizeUser(user);
}
async function register({fullname,email,phone,password}) {
  return createUser({fullname,email,phone,password,status:'Active',is_role:0});
}
async function resetPassword(email,newPassword) {
  const hash=await hashPassword(requirePassword(newPassword));
  const { rowCount }=await query('UPDATE users SET password=$1,updated_at=NOW() WHERE email=$2',[hash,String(email).trim().toLowerCase()]);
  if(!rowCount) throw httpError(404,'No account found with that email address.');
  return {message:'Password updated successfully.'};
}
module.exports={login,register,resetPassword};
