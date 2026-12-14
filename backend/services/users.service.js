const { query } = require('./db.service');
const { httpError, requireText, requirePassword } = require('./validate');
const { hashPassword } = require('./password');

function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safe } = user;
  return safe;
}
function parseRole(value) {
  if (value === undefined) return 0;
  if (![0,1,'0','1'].includes(value)) throw httpError(400,'is_role must be 0 or 1.');
  return Number(value);
}
async function getAllUsers() {
  const { rows }=await query('SELECT * FROM users ORDER BY created_at DESC');
  return rows.map(sanitizeUser);
}
async function getUserByEmail(email) {
  const { rows }=await query('SELECT * FROM users WHERE email=$1',[String(email).trim().toLowerCase()]);
  return rows[0] || null;
}
async function createUser(p) {
  const email=requireText(p.email,'email').toLowerCase();
  const password=await hashPassword(requirePassword(p.password));
  try {
    const { rows }=await query(
      `INSERT INTO users (email,password,fullname,phone,status,address,is_role)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [email,password,p.fullname || '',p.phone || '',p.status || 'Active',p.address || '',parseRole(p.is_role)]
    );
    return sanitizeUser(rows[0]);
  } catch(error) {
    if(error.code==='23505') throw httpError(409,'An account with this email already exists.');
    throw error;
  }
}
async function updateUser(email,updates) {
  const allowed=['fullname','phone','status','address','is_role'];
  const changes=Object.fromEntries(allowed.filter(k=>updates[k]!==undefined).map(k=>[k,k==='is_role'?parseRole(updates[k]):updates[k]]));
  const keys=Object.keys(changes);
  if(!keys.length) {
    const user=await getUserByEmail(email);
    return sanitizeUser(user);
  }
  const values=keys.map(k=>changes[k]); values.push(String(email).trim().toLowerCase());
  const sets=keys.map((k,i)=>`${k}=$${i+1}`);
  const { rows }=await query(`UPDATE users SET ${sets.join(',')},updated_at=NOW() WHERE email=$${values.length} RETURNING *`,values);
  return sanitizeUser(rows[0] || null);
}
async function updateUserStatus(email,status) { return updateUser(email,{status}); }
module.exports={sanitizeUser,getAllUsers,getUserByEmail,createUser,updateUser,updateUserStatus};
