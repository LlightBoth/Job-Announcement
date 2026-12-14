const { query } = require('./db.service');
const { httpError, requireText } = require('./validate');

async function getAllCompanies() {
  const { rows } = await query('SELECT * FROM companies ORDER BY name');
  return rows;
}
async function getCompanyById(id) {
  const { rows } = await query('SELECT * FROM companies WHERE id=$1', [String(id)]);
  return rows[0] || null;
}
async function createCompany(p) {
  const name = requireText(p.name, 'Company name');
  try {
    const { rows } = await query(
      `INSERT INTO companies (id,name,logo,location,website,industry,employees,description,email,phone,founded,ceo,status,address)
       VALUES ((SELECT COALESCE(MAX(CASE WHEN id ~ '^[0-9]+$' THEN id::bigint END),0)+1 FROM companies)::text,
       $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *`,
      [name,p.logo || '../../../Assets/images/default.png',p.location || '',p.website || '#',p.industry || '',
       p.employees || '1-50',p.description || '',p.email || '',p.phone || '',p.founded || new Date().getFullYear(),
       p.ceo || '',p.status || 'Active',p.address || '']
    );
    return rows[0];
  } catch (error) {
    if (error.code === '23505') throw httpError(409, 'A company with this name already exists.');
    throw error;
  }
}
async function updateCompanyStatus(id,status) {
  const { rows } = await query('UPDATE companies SET status=$2 WHERE id=$1 RETURNING *',[String(id),status]);
  return rows[0] || null;
}
module.exports = { getAllCompanies,getCompanyById,createCompany,updateCompanyStatus };
