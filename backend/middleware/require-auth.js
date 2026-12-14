const { verify } = require('../services/auth-token');
const usersService = require('../services/users.service');
module.exports = async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    const payload = verify(token);
    if (!payload) return res.status(401).json({ message: 'Please log in to continue.' });
    const user = await usersService.getUserByEmail(payload.email);
    if (!user || String(user.status).toLowerCase() !== 'active') return res.status(401).json({ message: 'Your session is no longer valid. Please log in again.' });
    req.user = usersService.sanitizeUser(user);
    next();
  } catch (error) { next(error); }
};
