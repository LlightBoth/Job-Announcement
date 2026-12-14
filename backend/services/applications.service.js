const { randomUUID } = require('crypto');
const { query } = require('./db.service');
const { httpError,requireText } = require('./validate');

const SELECT = `SELECT id,job_id AS "jobId",company_id AS "companyId",fullname,email,phone,
 job_title AS "jobTitle",company_name AS "companyName",cover_letter AS "coverLetter",
 file_name AS "fileName",(cv_path IS NOT NULL) AS "hasCv",status,applied_date AS "appliedDate" FROM applications`;
async function getAllApplications() {
  const { rows }=await query(`${SELECT} ORDER BY created_at DESC`);
  return rows;
}
async function findJob({jobId,jobTitle,companyName}) {
  if(jobId!==undefined && jobId!==null && jobId!=='') {
    const { rows }=await query(
      `SELECT j.id,j.title,j.company_id,c.name AS company_name FROM jobs j JOIN companies c ON c.id=j.company_id WHERE j.id=$1`,
      [String(jobId)]
    );
    if(!rows[0]) throw httpError(400,`Job ${jobId} does not exist.`);
    return {job:rows[0],company:{id:rows[0].company_id,name:rows[0].company_name}};
  }
  if(!jobTitle) return {job:null,company:null};
  const { rows }=await query(
    `SELECT j.id,j.title,j.company_id,c.name AS company_name FROM jobs j JOIN companies c ON c.id=j.company_id
     WHERE LOWER(j.title)=LOWER($1) AND ($2::text IS NULL OR LOWER(c.name)=LOWER($2)) LIMIT 1`,
    [jobTitle,companyName || null]
  );
  return rows[0] ? {job:rows[0],company:{id:rows[0].company_id,name:rows[0].company_name}} : {job:null,company:null};
}
async function createApplication(p, cvPath) {
  const fullname=requireText(p.fullname,'fullname');
  const email=requireText(p.email,'email').toLowerCase();
  const {job,company}=await findJob(p);
  const jobTitle=job ? job.title : requireText(p.jobTitle,'jobTitle');
  const id='app_'+randomUUID();
  const { rows }=await query(
    `INSERT INTO applications (id,job_id,company_id,fullname,email,phone,job_title,company_name,cover_letter,file_name,cv_path,status,applied_date)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Pending',$12)
     RETURNING id,job_id AS "jobId",company_id AS "companyId",fullname,email,phone,job_title AS "jobTitle",
     company_name AS "companyName",cover_letter AS "coverLetter",file_name AS "fileName",(cv_path IS NOT NULL) AS "hasCv",status,applied_date AS "appliedDate"`,
    [id,job?job.id:null,company?company.id:null,fullname,email,p.phone || '',jobTitle,company?company.name:(p.companyName || ''),
     p.coverLetter || '',p.fileName || 'Resume.pdf',cvPath || null,p.appliedDate || new Date().toISOString().slice(0,10)]
  );
  return rows[0];
}
async function updateApplicationStatus(id,status) {
  const { rows }=await query(
    `UPDATE applications SET status=$2 WHERE id=$1 RETURNING id,job_id AS "jobId",company_id AS "companyId",fullname,email,phone,
     job_title AS "jobTitle",company_name AS "companyName",cover_letter AS "coverLetter",file_name AS "fileName",(cv_path IS NOT NULL) AS "hasCv",status,applied_date AS "appliedDate"`,
    [String(id),status]
  );
  return rows[0] || null;
}
async function getApplicationCv(id) {
  const { rows } = await query('SELECT cv_path AS "cvPath", file_name AS "fileName" FROM applications WHERE id=$1', [String(id)]);
  return rows[0] || null;
}
async function deleteApplication(id) {
  const { rowCount }=await query('DELETE FROM applications WHERE id=$1',[String(id)]);
  return rowCount>0;
}
module.exports={getAllApplications,createApplication,updateApplicationStatus,getApplicationCv,deleteApplication};
