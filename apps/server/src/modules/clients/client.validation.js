function parsePositiveInt(value) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        return null;
    }
    return parsed;
}

function validateClientId(clientId) {
    const parsed = parsePositiveInt(clientId);

    if (!parsed) {
        return {
            isValid: false,
            errors: { clientId: 'Client id must be a positive integer.' },
        };
    }

    return {
        isValid: true,
        value: parsed,
    };
}

function validateEmployeeId(employeeId) {
    const parsed = parsePositiveInt(employeeId);

    if (!parsed) {
        return {
            isValid: false,
            errors: { employeeId: 'Employee id must be a positive integer.' },
        };
    }

    return {
        isValid: true,
        value: parsed,
    };
}

function validateListQuery(query = {}) {
    const search = String(query.search || query.q || '').trim();
    const limit = query.limit === undefined ? 50 : Number(query.limit);
    const offset = query.offset === undefined ? 0 : Number(query.offset);
    const errors = {};

    if (search.length > 120) {
        errors.search = 'Search must be 120 characters or fewer.';
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        errors.limit = 'Limit must be an integer between 1 and 100.';
    }

    if (!Number.isInteger(offset) || offset < 0) {
        errors.offset = 'Offset must be an integer of 0 or more.';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        value: {
            search,
            limit: Number.isInteger(limit) ? limit : 50,
            offset: Number.isInteger(offset) ? offset : 0,
        },
    };
}

function parseCoordinate(value) {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function validateVisitId(visitId) {
    const parsed = parsePositiveInt(visitId);

    if (!parsed) {
        return {
            isValid: false,
            errors: { visitId: 'Visit id must be a positive integer.' },
        };
    }

    return {
        isValid: true,
        value: parsed,
    };
}

function validateLocationPoint(body = {}) {
    const location = validateVisitLocation(body);
    const accuracy = body.accuracy === undefined || body.accuracy === null || body.accuracy === ''
        ? null
        : Number(body.accuracy);

    if (accuracy !== null && (!Number.isFinite(accuracy) || accuracy < 0)) {
        return {
            isValid: false,
            errors: {
                ...location.errors,
                accuracy: 'Accuracy must be a number of 0 or more.',
            },
        };
    }

    return {
        isValid: location.isValid,
        errors: location.errors,
        value: {
            ...location.value,
            accuracy,
        },
    };
}

function validateVisitLocation(body = {}) {
    const latitude = parseCoordinate(body.latitude);
    const longitude = parseCoordinate(body.longitude);
    const errors = {};

    if (latitude === null || latitude < -90 || latitude > 90) {
        errors.latitude = 'Latitude is required to start a visit.';
    }

    if (longitude === null || longitude < -180 || longitude > 180) {
        errors.longitude = 'Longitude is required to start a visit.';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
        value: {
            latitude,
            longitude,
        },
    };
}

function validateVisitProof(file) {
    if (!file) {
        return {
            isValid: false,
            errors: { visitProof: 'Visit proof image is required to end a visit.' },
        };
    }

    return {
        isValid: true,
        value: file,
    };
}

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

function readClientFields(body = {}) {
    return {
        clientName: typeof body.clientName === 'string' ? body.clientName.trim() : '',
        email: typeof body.email === 'string' ? body.email.trim().toLowerCase() : '',
        phone: typeof body.phone === 'string' ? body.phone.trim() : '',
        companyName: typeof body.companyName === 'string' ? body.companyName.trim() : '',
        address: typeof body.address === 'string' ? body.address.trim() : '',
        locationLink: typeof body.locationLink === 'string' ? body.locationLink.trim() : '',
    };
}

function validateCommonClientFields(fields) {
    const errors = [];

    if (!fields.clientName) {
        errors.push('Client name is required.');
    }

    if (!fields.email) {
        errors.push('Mail ID is required.');
    } else if (!EMAIL_PATTERN.test(fields.email)) {
        errors.push('Enter a valid mail ID.');
    }

    if (fields.locationLink.length > 500) {
        errors.push('Location link must be 500 characters or fewer.');
    } else if (fields.locationLink && !/^https?:\/\/\S+$/i.test(fields.locationLink)) {
        errors.push('Location link must start with http:// or https://.');
    }

    return errors;
}

function validateClientPayload(body = {}) {
    const fields = readClientFields(body);
    const errors = validateCommonClientFields(fields);

    return {
        isValid: errors.length === 0,
        errors,
        value: fields,
    };
}

function validateClientUpdatePayload(body = {}) {
    const fields = readClientFields(body);
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : null;
    const errors = validateCommonClientFields(fields);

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
    validateClientId,
    validateEmployeeId,
    validateListQuery,
    validateVisitId,
    validateVisitLocation,
    validateLocationPoint,
    validateVisitProof,
    validateClientPayload,
    validateClientUpdatePayload,
};
