function asTrimmed(value) {
    return String(value ?? '').trim();
}

function asStatus(value, fallback = 1) {
    if (value === undefined || value === null || value === '') {
        return fallback;
    }
    if (value === true || value === 1 || value === '1' || value === 'enable' || value === 'true') {
        return 1;
    }
    if (value === false || value === 0 || value === '0' || value === 'disable' || value === 'false') {
        return 0;
    }
    return fallback;
}

function validateDepartmentPayload(payload) {
    const errors = [];
    const departmentName = asTrimmed(payload.departmentName);
    const departmentCode = asTrimmed(payload.departmentCode).toUpperCase();
    const status = asStatus(payload.status, 1);

    if (!departmentName) {
        errors.push('Department name is required.');
    }
    if (!departmentCode) {
        errors.push('Department code is required.');
    } else if (!/^[A-Z0-9_-]{1,20}$/.test(departmentCode)) {
        errors.push('Department code must be 1-20 letters, numbers, hyphen, or underscore.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            departmentName,
            departmentCode,
            status,
        },
    };
}

function validateDesignationPayload(payload) {
    const errors = [];
    const departmentId = Number(payload.departmentId);
    const designationName = asTrimmed(payload.designationName);
    const designationCode = asTrimmed(payload.designationCode).toUpperCase();
    const status = asStatus(payload.status, 1);

    if (!departmentId) {
        errors.push('Department is required.');
    }
    if (!designationName) {
        errors.push('Designation name is required.');
    }
    if (!designationCode) {
        errors.push('Designation code is required.');
    } else if (!/^[A-Z0-9_-]{1,20}$/.test(designationCode)) {
        errors.push('Designation code must be 1-20 letters, numbers, hyphen, or underscore.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            departmentId,
            designationName,
            designationCode,
            status,
        },
    };
}

module.exports = {
    validateDepartmentPayload,
    validateDesignationPayload,
};
