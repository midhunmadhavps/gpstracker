const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const GENDERS = new Set(['Male', 'Female', 'Other']);
const EMPLOYMENT_TYPES = new Set(['Full-time', 'Part-time', 'Contract']);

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

function isValidDate(value) {
    if (!DATE_PATTERN.test(value)) {
        return false;
    }

    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
}

function readEmployeeFields(body = {}) {
    return {
        name: typeof body.name === 'string' ? body.name.trim() : '',
        email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
        phone: typeof body.phone === 'string' ? body.phone.trim() : '',
        address: typeof body.address === 'string' ? body.address.trim() : '',
        dob: typeof body.dob === 'string' ? body.dob.trim() : '',
        gender: typeof body.gender === 'string' ? body.gender.trim() : '',
        dateOfJoining: typeof body.dateOfJoining === 'string' ? body.dateOfJoining.trim() : '',
        employmentType: typeof body.employmentType === 'string' ? body.employmentType.trim() : '',
        departmentId: body.departmentId ? Number(body.departmentId) : null,
        designationId: body.designationId ? Number(body.designationId) : null,
    };
}

function validateCommonEmployeeFields(fields, { requireProfileFields = true } = {}) {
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

    if (!fields.departmentId) {
        errors.push('Department is required.');
    }

    if (!fields.designationId) {
        errors.push('Designation is required.');
    }

    if (!fields.gender) {
        if (requireProfileFields) {
            errors.push('Gender is required.');
        }
    } else if (!GENDERS.has(fields.gender)) {
        errors.push('Gender must be Male, Female, or Other.');
    }

    if (!fields.dateOfJoining) {
        if (requireProfileFields) {
            errors.push('Date of joining is required.');
        }
    } else if (!isValidDate(fields.dateOfJoining)) {
        errors.push('Enter a valid date of joining.');
    }

    if (!fields.employmentType) {
        if (requireProfileFields) {
            errors.push('Employment type is required.');
        }
    } else if (!EMPLOYMENT_TYPES.has(fields.employmentType)) {
        errors.push('Employment type must be Full-time, Part-time, or Contract.');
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
    const isActive = body.isActive === true || body.isActive === 'true'
        ? true
        : body.isActive === false || body.isActive === 'false'
            ? false
            : null;
    const errors = validateCommonEmployeeFields(fields, { requireProfileFields: false });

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
