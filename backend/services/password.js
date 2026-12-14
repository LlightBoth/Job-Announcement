const crypto = require('crypto');
const { promisify } = require('util');

const scrypt = promisify(crypto.scrypt);
const PREFIX = 'scrypt$';

async function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await scrypt(password, salt, 64);
    return `${PREFIX}${salt}$${hash.toString('hex')}`;
}

function isHashed(stored) {
    return typeof stored === 'string' && stored.startsWith(PREFIX);
}

/** Also accepts old plain-text entries, which are hashed on the next login. */
async function verifyPassword(password, stored) {
    if (!isHashed(stored)) return stored === password;
    const [, salt, hex] = stored.split('$');
    const expected = Buffer.from(hex, 'hex');
    const actual = await scrypt(password, salt, expected.length);
    return crypto.timingSafeEqual(actual, expected);
}

module.exports = { hashPassword, verifyPassword, isHashed };
