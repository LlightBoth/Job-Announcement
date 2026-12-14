require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { pool } = require('../config/database');
const { hashPassword, isHashed } = require('../services/password');

const read = (name) => JSON.parse(fs.readFileSync(path.join(__dirname, '../seed-data', name), 'utf8'));

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const categories = read('categories.json').categories;
    const companies = read('companies.json').companies;
    const jobs = read('jobs.json').jobs;
    const users = read('users.json');
    const applications = read('applications.json');

    for (const c of categories) {
      await client.query(
        `INSERT INTO categories (id,name,slug,icon,description) VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,slug=EXCLUDED.slug,icon=EXCLUDED.icon,description=EXCLUDED.description`,
        [String(c.id),c.name,c.slug,c.icon || '',c.description || '']
      );
    }
    for (const c of companies) {
      await client.query(
        `INSERT INTO companies (id,name,logo,location,website,industry,employees,description,email,phone,founded,ceo,status,address)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,logo=EXCLUDED.logo,location=EXCLUDED.location,website=EXCLUDED.website,
         industry=EXCLUDED.industry,employees=EXCLUDED.employees,description=EXCLUDED.description,email=EXCLUDED.email,
         phone=EXCLUDED.phone,founded=EXCLUDED.founded,ceo=EXCLUDED.ceo,status=EXCLUDED.status,address=EXCLUDED.address`,
        [String(c.id),c.name,c.logo || '',c.location || '',c.website || '',c.industry || '',c.employees || '1-50',
         c.description || '',c.email || '',c.phone || '',c.founded || null,c.ceo || '',c.status || 'Active',c.address || '']
      );
    }
    for (const j of jobs) {
      await client.query(
        `INSERT INTO jobs (id,title,category_id,type,"badgeText",benefit,work_date,description,requirement,salary,company_id,"createdAt","imageURI")
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (id) DO UPDATE SET title=EXCLUDED.title,category_id=EXCLUDED.category_id,type=EXCLUDED.type,
         "badgeText"=EXCLUDED."badgeText",benefit=EXCLUDED.benefit,work_date=EXCLUDED.work_date,description=EXCLUDED.description,
         requirement=EXCLUDED.requirement,salary=EXCLUDED.salary,company_id=EXCLUDED.company_id,"createdAt"=EXCLUDED."createdAt","imageURI"=EXCLUDED."imageURI"`,
        [String(j.id),j.title,String(j.category_id),j.type || 'fulltime',j.badgeText || 'Full-Time',
         JSON.stringify(j.benefit || []),j.work_date || '',j.desc || '',j.requirement || '',j.salary || '',
         String(j.company_id),j.createdAt || new Date().toISOString().slice(0,10),j.imageURI || '']
      );
    }
    for (const u of users) {
      const password = isHashed(u.password) ? u.password : await hashPassword(u.password);
      await client.query(
        `INSERT INTO users (email,password,fullname,phone,status,address,is_role) VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (email) DO NOTHING`,
        [u.email.toLowerCase(),password,u.fullname || '',u.phone || '',u.status || 'Active',u.address || '',Number(u.is_role) || 0]
      );
    }
    for (const a of applications) {
      await client.query(
        `INSERT INTO applications (id,job_id,company_id,fullname,email,phone,job_title,company_name,cover_letter,file_name,status,applied_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (id) DO NOTHING`,
        [a.id,a.jobId == null ? null : String(a.jobId),a.companyId == null ? null : String(a.companyId),
         a.fullname,a.email,a.phone || '',a.jobTitle,a.companyName || '',a.coverLetter || '',
         a.fileName || 'Resume.pdf',a.status || 'Pending',a.appliedDate || new Date().toISOString().slice(0,10)]
      );
    }
    await client.query('COMMIT');
    console.log(`Seed complete: ${categories.length} categories, ${companies.length} companies, ${jobs.length} jobs, ${users.length} users, ${applications.length} applications.`);
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((error) => {
  console.error('Database seeding failed:', error.message);
  process.exit(1);
});
