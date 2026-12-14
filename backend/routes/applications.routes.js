const express = require('express');
const fs = require('fs');
const path = require('path');
const applicationsService = require('../services/applications.service');
const { readMultipart, saveCv, UPLOAD_DIR } = require('../services/multipart-upload');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const applications = await applicationsService.getAllApplications();
    res.json({ applications });
  } catch (err) { next(err); }
});

// CV bytes are streamed from disk; the absolute storage path is never exposed to clients.
router.get('/:id/cv', async (req, res, next) => {
  try {
    const cv = await applicationsService.getApplicationCv(req.params.id);
    if (!cv || !cv.cvPath) return res.status(404).json({ message: 'CV file is not available for this application.' });
    const safePath = path.resolve(UPLOAD_DIR, path.basename(cv.cvPath));
    if (!safePath.startsWith(`${UPLOAD_DIR}${path.sep}`)) {
      return res.status(400).json({ message: 'Invalid CV file reference.' });
    }
    await fs.promises.access(safePath, fs.constants.R_OK);
    res.download(safePath, path.basename(cv.fileName || safePath));
  } catch (err) {
    if (err.code === 'ENOENT') return res.status(404).json({ message: 'CV file was not found in storage.' });
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  let savedFile;
  try {
    const { fields, file } = await readMultipart(req);
    if (!fields.fullname || !fields.email || !(fields.jobTitle || fields.jobId)) {
      return res.status(400).json({ message: 'fullname, email, and a valid job are required.' });
    }
    savedFile = await saveCv(file);
    const application = await applicationsService.createApplication({
      ...fields,
      fileName: file.originalname
    }, savedFile.storedName);
    res.status(201).json({ application });
  } catch (err) {
    if (savedFile) await fs.promises.unlink(savedFile.absolutePath).catch(() => {});
    next(err);
  }
});

router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowed = ['Pending', 'Interviewing', 'Hired', 'Rejected'];
    if (!allowed.includes(status)) return res.status(400).json({ message: `status must be one of: ${allowed.join(', ')}.` });
    const application = await applicationsService.updateApplicationStatus(req.params.id, status);
    if (!application) return res.status(404).json({ message: 'Application not found' });
    res.json({ application });
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const cv = await applicationsService.getApplicationCv(req.params.id);
    const deleted = await applicationsService.deleteApplication(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Application not found' });
    if (cv && cv.cvPath) await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(cv.cvPath))).catch(() => {});
    res.json({ message: 'Application deleted successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
