const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function validateLoginPayload(body = {}) {
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rememberMe = Boolean(body.rememberMe);
    const errors = [];

    if (!email) {
        errors.push('Email is required.');
    } else if (!EMAIL_PATTERN.test(email)) {
        errors.push('Enter a valid email address.');
    }

    if (!password) {
        errors.push('Password is required.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            email,
            password,
            rememberMe,
        },
    };
}

module.exports = {
    validateLoginPayload,
};
