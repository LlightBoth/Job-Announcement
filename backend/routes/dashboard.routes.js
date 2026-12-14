const express=require('express');const {query}=require('../services/db.service');const router=express.Router();
router.get('/stats',async(req,res,next)=>{try{const [jobs,applications,interviews,users,companies]=await Promise.all([
 query('SELECT COUNT(*)::int AS total FROM jobs'),query('SELECT COUNT(*)::int AS total FROM applications'),query("SELECT COUNT(*)::int AS total FROM applications WHERE LOWER(status)='interviewing'"),query('SELECT COUNT(*)::int AS total FROM users'),query('SELECT COUNT(*)::int AS total FROM companies')]);
 res.json({stats:{jobs:jobs.rows[0].total,applications:applications.rows[0].total,interviews:interviews.rows[0].total,users:users.rows[0].total,companies:companies.rows[0].total}});
}catch(e){next(e);}});module.exports=router;