const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function validateRolePayload(body = {}, { partial = false } = {}) {
    const roleName = typeof body.roleName === 'string' ? body.roleName.trim() : '';
    const roleKey = typeof body.roleKey === 'string'
        ? body.roleKey.trim().toUpperCase().replace(/\s+/g, '_')
        : '';
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const errors = [];

    if (!partial && !roleName) {
        errors.push('Role name is required.');
    }

    if (!partial && !roleKey) {
        errors.push('Role key is required.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            roleName,
            roleKey,
            description,
            isActive: typeof body.isActive === 'boolean' ? body.isActive : null,
        },
    };
}

function validateUserPayload(body = {}, { partial = false } = {}) {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const roleId = body.roleId ? Number(body.roleId) : null;
    const errors = [];

    if (!partial && !name) {
        errors.push('Name is required.');
    }

    if (!partial && !email) {
        errors.push('Email is required.');
    } else if (email && !EMAIL_PATTERN.test(email)) {
        errors.push('Enter a valid email address.');
    }

    if (!partial && !roleId) {
        errors.push('Role is required.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            name,
            email,
            roleId,
            isActive: typeof body.isActive === 'boolean' ? body.isActive : null,
        },
    };
}

module.exports = {
    validateRolePayload,
    validateUserPayload,
};
