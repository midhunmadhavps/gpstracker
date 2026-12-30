const ACTION_CODE_PATTERN = /^[A-Za-z][A-Za-z0-9_]*$/;

function validatePrivilegePayload(body = {}) {
    const actionName = typeof body.actionName === 'string' ? body.actionName.trim() : '';
    const actionCode = typeof body.actionCode === 'string' ? body.actionCode.trim() : '';
    const errors = [];

    if (!actionName) {
        errors.push('Privilege name is required.');
    }

    if (!actionCode) {
        errors.push('Action code is required.');
    } else if (!ACTION_CODE_PATTERN.test(actionCode)) {
        errors.push('Action code must start with a letter and use only letters, numbers, or underscore.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            actionName,
            actionCode,
        },
    };
}

function validateAssignPrivilegePayload(body = {}) {
    const rawIds = Array.isArray(body.groupIds) ? body.groupIds : [];
    const groupIds = [...new Set(rawIds.map((value) => Number(value)).filter((value) => value > 0))];
    const errors = [];

    if (!groupIds.length) {
        errors.push('Select at least one group.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            groupIds,
        },
    };
}

function validateAssignDesignationPrivilegePayload(body = {}) {
    const rawIds = Array.isArray(body.designationIds) ? body.designationIds : [];
    const designationIds = [...new Set(rawIds.map((value) => Number(value)).filter((value) => value > 0))];
    const errors = [];

    if (!designationIds.length) {
        errors.push('Select at least one designation.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            designationIds,
        },
    };
}

function validateAssignCustomPrivilegePayload(body = {}) {
    const rawIds = Array.isArray(body.employeeIds) ? body.employeeIds : [];
    const employeeIds = [...new Set(rawIds.map((value) => Number(value)).filter((value) => value > 0))];
    const errors = [];

    if (!employeeIds.length) {
        errors.push('Select at least one employee.');
    }

    return {
        isValid: errors.length === 0,
        errors,
        value: {
            employeeIds,
        },
    };
}

module.exports = {
    validatePrivilegePayload,
    validateAssignPrivilegePayload,
    validateAssignDesignationPrivilegePayload,
    validateAssignCustomPrivilegePayload,
};
