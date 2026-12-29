const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isValidDob(dob) {
    if (!DATE_PATTERN.test(dob)) {
        return false;
    }

    const [year, month, day] = dob.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year
        || date.getUTCMonth() !== month - 1
        || date.getUTCDate() !== day
    ) {
        return false;
    }

    const today = new Date();
    const todayUtc = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
    return date.getTime() <= todayUtc;
}

function buildEmployeePassword(name, dob) {
    const firstName = String(name || '').trim().split(/\s+/)[0] || '';
    const normalizedName = firstName
        ? firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
        : '';
    const [year, month, day] = String(dob || '').split('-');
    return `${normalizedName}${day || ''}${month || ''}${year || ''}`;
}

function readEmployeeFields(body = {}) {
    return {
        name: typeof body.name === 'string' ? body.name.trim() : '',
        email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
        phone: typeof body.phone === 'string' ? body.phone.trim() : '',
        address: typeof body.address === 'string' ? body.address.trim() : '',
        dob: typeof body.dob === 'string' ? body.dob.trim() : '',
        categoryId: body.categoryId ? Number(body.categoryId) : null,
    };
}

function validateCommonEmployeeFields(fields) {
    const errors = [];

    if (!fields.name) {
        errors.push('Name is required.');
    }

    if (!fields.email) {
        errors.push('Mail ID is required.');
    } else if (!EMAIL_PATTERN.test(fields.email)) {
        errors.push('Enter a valid mail ID.');
    }

    if (!fields.dob) {
        errors.push('Date of birth is required.');
    } else if (!isValidDob(fields.dob)) {
        errors.push('Enter a valid date of birth.');
    }

    if (!fields.categoryId) {
        errors.push('Category is required.');
    }

    return errors;
}

function validateEmployeePayload(body = {}) {
    const fields = readEmployeeFields(body);
    const errors = validateCommonEmployeeFields(fields);
    const password = buildEmployeePassword(fields.name, fields.dob);

    if (fields.name && fields.dob && password.length < 6) {
        errors.push('Password could not be created from first name and date of birth.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            ...fields,
            password,
        },
    };
}

function validateEmployeeUpdatePayload(body = {}) {
    const fields = readEmployeeFields(body);
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : null;
    const errors = validateCommonEmployeeFields(fields);

    if (isActive === null) {
        errors.push('Active status is required.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            ...fields,
            isActive,
        },
    };
}

module.exports = {
    buildEmployeePassword,
    validateEmployeePayload,
    validateEmployeeUpdatePayload,
};
