const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_REQUEST_BYTES = MAX_FILE_BYTES + 256 * 1024;
const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads', 'cvs'));

function parseDisposition(value) {
  const result = {};
  for (const part of value.split(';').slice(1)) {
    const match = part.trim().match(/^([^=]+)="?(.*?)"?$/);
    if (match) result[match[1].toLowerCase()] = match[2];
  }
  return result;
}

function readMultipart(req) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    if (!/^multipart\/form-data/i.test(contentType) || !boundaryMatch) {
      const error = new Error('Expected a multipart/form-data CV upload.');
      error.status = 400;
      return reject(error);
    }
    const boundary = Buffer.from(`--${boundaryMatch[1] || boundaryMatch[2]}`);
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', chunk => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_REQUEST_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', reject);
    req.on('end', () => {
      if (tooLarge) {
        const error = new Error('Upload is too large. Maximum CV size is 10MB.');
        error.status = 413;
        reject(error);
        return;
      }
      try {
        const buffer = Buffer.concat(chunks);
        const fields = {};
        let file = null;
        let cursor = 0;
        while (cursor < buffer.length) {
          const start = buffer.indexOf(boundary, cursor);
          if (start < 0) break;
          let partStart = start + boundary.length;
          if (buffer.slice(partStart, partStart + 2).toString() === '--') break;
          if (buffer.slice(partStart, partStart + 2).toString() === '\r\n') partStart += 2;
          const headerEnd = buffer.indexOf(Buffer.from('\r\n\r\n'), partStart);
          if (headerEnd < 0) break;
          const headers = buffer.slice(partStart, headerEnd).toString('utf8');
          const nextBoundary = buffer.indexOf(boundary, headerEnd + 4);
          if (nextBoundary < 0) break;
          let dataEnd = nextBoundary;
          if (buffer.slice(dataEnd - 2, dataEnd).toString() === '\r\n') dataEnd -= 2;
          const data = buffer.slice(headerEnd + 4, dataEnd);
          const disposition = headers.match(/content-disposition:\s*form-data;[^\r\n]*/i);
          if (disposition) {
            const meta = parseDisposition(disposition[0]);
            if (meta.filename !== undefined) {
              if (meta.name !== 'cvFile') {
                const error = new Error('Unexpected file field. Use cvFile.');
                error.status = 400;
                throw error;
              }
              if (file) {
                const error = new Error('Only one CV file may be uploaded.');
                error.status = 400;
                throw error;
              }
              const typeMatch = headers.match(/content-type:\s*([^\r\n]+)/i);
              file = { originalname: path.basename(meta.filename), mimetype: typeMatch ? typeMatch[1].trim().toLowerCase() : '', buffer: data };
            } else if (meta.name) {
              fields[meta.name] = data.toString('utf8');
            }
          }
          cursor = nextBoundary;
        }
        resolve({ fields, file });
      } catch (error) { reject(error); }
    });
  });
}

function validateFile(file) {
  if (!file || !file.buffer || file.buffer.length === 0) {
    const error = new Error('Please attach your CV/Resume file.');
    error.status = 400;
    throw error;
  }
  if (file.buffer.length > MAX_FILE_BYTES) {
    const error = new Error('CV file must be 10MB or smaller.');
    error.status = 413;
    throw error;
  }
  const ext = path.extname(file.originalname).toLowerCase();
  const allowed = {
    '.pdf': ['application/pdf'],
    '.doc': ['application/msword', 'application/octet-stream', 'application/x-ole-storage'],
    '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/octet-stream']
  };
  if (!allowed[ext] || !allowed[ext].includes(file.mimetype)) {
    const error = new Error('CV must be a PDF, DOC, or DOCX file.');
    error.status = 400;
    throw error;
  }
  const head = file.buffer.subarray(0, 8);
  const isPdf = ext === '.pdf' && head.subarray(0, 5).toString() === '%PDF-';
  const isDoc = ext === '.doc' && head.subarray(0, 8).equals(Buffer.from('D0CF11E0A1B11AE1', 'hex'));
  const isDocx = ext === '.docx' && head.subarray(0, 4).equals(Buffer.from('504B0304', 'hex'));
  if (!(isPdf || isDoc || isDocx)) {
    const error = new Error('The uploaded file does not appear to be a valid PDF, DOC, or DOCX document.');
    error.status = 400;
    throw error;
  }
  return ext;
}

async function saveCv(file) {
  const ext = validateFile(file);
  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  const storedName = `${randomUUID()}${ext}`;
  const absolutePath = path.join(UPLOAD_DIR, storedName);
  await fs.promises.writeFile(absolutePath, file.buffer, { flag: 'wx', mode: 0o640 });
  return { storedName, absolutePath };
}

module.exports = { readMultipart, validateFile, saveCv, UPLOAD_DIR };
