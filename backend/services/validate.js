function httpError(status, message) {
    const err = new Error(message);
    err.status = status;
    return err;
}

/** Returns a trimmed, non-empty string or throws a 400. */
function requireText(value, field) {
    if (typeof value !== 'string' || !value.trim()) {
        throw httpError(400, `${field} is required.`);
    }
    return value.trim();
}

function requirePassword(value) {
    if (typeof value !== 'string' || value.length < 8) {
        throw httpError(400, 'Password must be at least 8 characters long.');
    }
    return value;
}

module.exports = { httpError, requireText, requirePassword };
