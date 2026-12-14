const { query } = require('./db.service');
const { httpError, requireText } = require('./validate');

const TYPE_LABELS = { fulltime:'Full-Time',parttime:'Part-Time',remote:'Remote',freelance:'Freelance',contract:'Contract' };
const SELECT = `SELECT id,title,category_id,type,"badgeText",benefit,work_date,description AS desc,
  requirement,salary,company_id,"createdAt", "imageURI" FROM jobs`;
const EDITABLE = ['title','category_id','type','badgeText','benefit','work_date','desc','requirement','salary','company_id','imageURI'];

async function getAllJobs(filters = {}) {
  const where = [];
  const values = [];
  const add = (condition, value) => {
    values.push(value);
    where.push(condition.replace('?', `$${values.length}`));
  };
  if (filters.type && filters.type !== 'general') add('type = ?', filters.type);
  if (filters.category_id) add('category_id = ?', String(filters.category_id));
  if (filters.company_id) add('company_id = ?', String(filters.company_id));
  if (filters.q) {
    values.push(`%${String(filters.q).trim()}%`);
    const first = values.length;
    values.push(`%${String(filters.q).trim()}%`);
    where.push(`(title ILIKE $${first} OR description ILIKE $${values.length})`);
  }
  const sql = `${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY "createdAt" DESC`;
  const { rows } = await query(sql, values);
  return rows;
}
async function getJobById(id) {
  const { rows } = await query(`${SELECT} WHERE id=$1`,[String(id)]);
  return rows[0] || null;
}
async function createJob(p) {
  const title = requireText(p.title,'title');
  const category = await query('SELECT id FROM categories WHERE id=$1',[String(p.category_id)]);
  if (!category.rowCount) throw httpError(400,`Category ${p.category_id} does not exist.`);
  const company = await query('SELECT id FROM companies WHERE id=$1',[String(p.company_id)]);
  if (!company.rowCount) throw httpError(400,`Company ${p.company_id} does not exist.`);
  const type = p.type || 'fulltime';
  const { rows } = await query(
    `INSERT INTO jobs (id,title,category_id,type,"badgeText",benefit,work_date,description,requirement,salary,company_id,"createdAt","imageURI")
     VALUES ((SELECT COALESCE(MAX(CASE WHEN id ~ '^[0-9]+$' THEN id::bigint END),0)+1 FROM jobs)::text,
     $1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12) RETURNING id,title,category_id,type,"badgeText",benefit,work_date,description AS desc,requirement,salary,company_id,"createdAt","imageURI"`,
    [title,String(p.category_id),type,p.badgeText || TYPE_LABELS[type] || 'Full-Time',JSON.stringify(Array.isArray(p.benefit)?p.benefit:[]),
     p.work_date || '',p.desc || '',p.requirement || '',p.salary || '',String(p.company_id),p.createdAt || new Date().toISOString().slice(0,10),
     p.imageURI || '../../../Assets/images/default.png']
  );
  return rows[0];
}
async function updateJob(id,updates) {
  const changes = Object.fromEntries(EDITABLE.filter(k => updates[k] !== undefined).map(k => [k,updates[k]]));
  if (!Object.keys(changes).length) return getJobById(id);
  if (changes.title !== undefined) changes.title = requireText(changes.title,'title');
  if (changes.category_id !== undefined) {
    const r=await query('SELECT id FROM categories WHERE id=$1',[String(changes.category_id)]);
    if (!r.rowCount) throw httpError(400,`Category ${changes.category_id} does not exist.`);
    changes.category_id=String(changes.category_id);
  }
  if (changes.company_id !== undefined) {
    const r=await query('SELECT id FROM companies WHERE id=$1',[String(changes.company_id)]);
    if (!r.rowCount) throw httpError(400,`Company ${changes.company_id} does not exist.`);
    changes.company_id=String(changes.company_id);
  }
  if (changes.benefit !== undefined && !Array.isArray(changes.benefit)) throw httpError(400,'benefit must be a list.');
  const current=await getJobById(id);
  if (!current) return null;
  if (changes.type && changes.type !== current.type && !changes.badgeText && TYPE_LABELS[changes.type]) changes.badgeText=TYPE_LABELS[changes.type];
  const map={desc:'description'};
  const sets=[], values=[];
  for (const [key,value] of Object.entries(changes)) {
    values.push(key==='benefit'?JSON.stringify(value):value);
    const col=map[key] || key;
    sets.push(`${col==='badgeText'||col==='createdAt'||col==='imageURI'?`"${col}"`:col}=$${values.length}${key==='benefit'?'::jsonb':''}`);
  }
  values.push(String(id));
  const { rows }=await query(`UPDATE jobs SET ${sets.join(',')} WHERE id=$${values.length} RETURNING id,title,category_id,type,"badgeText",benefit,work_date,description AS desc,requirement,salary,company_id,"createdAt","imageURI"`,values);
  return rows[0] || null;
}
async function deleteJob(id) {
  const { rowCount }=await query('DELETE FROM jobs WHERE id=$1',[String(id)]);
  return rowCount>0;
}
module.exports={getAllJobs,getJobById,createJob,updateJob,deleteJob};
