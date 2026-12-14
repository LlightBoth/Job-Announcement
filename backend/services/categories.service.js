const { query } = require('./db.service');
const { httpError, requireText } = require('./validate');

const fields = `c.id,c.name,c.slug,c.icon,c.description,
  COALESCE((SELECT json_agg(j.id ORDER BY j.id) FROM jobs j WHERE j.category_id=c.id), '[]'::json) AS jobs_id`;
async function getAllCategories() {
  const { rows } = await query(`SELECT ${fields} FROM categories c ORDER BY c.id`);
  return rows;
}
async function getCategoryById(id) {
  const { rows } = await query(`SELECT ${fields} FROM categories c WHERE c.id=$1`, [String(id)]);
  return rows[0] || null;
}
async function createCategory(payload) {
  const name = requireText(payload.name, 'Category name');
  const slug = payload.slug || name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  try {
    const { rows } = await query(
      `INSERT INTO categories (id,name,slug,icon,description)
       VALUES ((SELECT COALESCE(MAX(CASE WHEN id ~ '^[0-9]+$' THEN id::bigint END),0)+1 FROM categories)::text,$1,$2,$3,$4)
       RETURNING *`,
      [name,slug,payload.icon || 'bi bi-briefcase',payload.description || '']
    );
    return { ...rows[0], jobs_id: [] };
  } catch (error) {
    if (error.code === '23505') throw httpError(409, 'A category with this name or slug already exists.');
    throw error;
  }
}
module.exports = { getAllCategories, getCategoryById, createCategory };
