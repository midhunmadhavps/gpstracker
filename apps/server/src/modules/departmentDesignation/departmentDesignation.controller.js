const departmentDesignationService = require('./departmentDesignation.service');
const {
    validateDepartmentPayload,
    validateDesignationPayload,
} = require('./departmentDesignation.validation');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({
            message: error.message,
            employees: error.employees,
            designations: error.designations,
        });
    }
    return next(error);
}

function readId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : 0;
}

async function listDepartments(req, res, next) {
    try {
        const data = await departmentDesignationService.listDepartments({
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: typeof req.query.search === 'string' ? req.query.search.trim() : '',
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listDepartmentOptions(req, res, next) {
    try {
        const data = await departmentDesignationService.listDepartmentOptions();
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createDepartment(req, res, next) {
    try {
        const validation = validateDepartmentPayload(req.body || {});
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await departmentDesignationService.createDepartment(validation.value);
        return res.status(201).json({
            message: 'Department added.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateDepartment(req, res, next) {
    try {
        const departmentId = readId(req.params.departmentId);
        if (!departmentId) {
            return res.status(400).json({ message: 'Department ID is required.' });
        }

        const validation = validateDepartmentPayload(req.body || {});
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await departmentDesignationService.updateDepartment(departmentId, validation.value);
        return res.status(200).json({
            message: 'Department updated.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deleteDepartment(req, res, next) {
    try {
        const departmentId = readId(req.params.departmentId);
        if (!departmentId) {
            return res.status(400).json({ message: 'Department ID is required.' });
        }

        await departmentDesignationService.deleteDepartment(departmentId);
        return res.status(200).json({ message: 'Department deleted.' });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listDesignations(req, res, next) {
    try {
        const data = await departmentDesignationService.listDesignations({
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: typeof req.query.search === 'string' ? req.query.search.trim() : '',
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createDesignation(req, res, next) {
    try {
        const validation = validateDesignationPayload(req.body || {});
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await departmentDesignationService.createDesignation(validation.value);
        return res.status(201).json({
            message: 'Designation added.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateDesignation(req, res, next) {
    try {
        const designationId = readId(req.params.designationId);
        if (!designationId) {
            return res.status(400).json({ message: 'Designation ID is required.' });
        }

        const validation = validateDesignationPayload(req.body || {});
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await departmentDesignationService.updateDesignation(designationId, validation.value);
        return res.status(200).json({
            message: 'Designation updated.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deleteDesignation(req, res, next) {
    try {
        const designationId = readId(req.params.designationId);
        if (!designationId) {
            return res.status(400).json({ message: 'Designation ID is required.' });
        }

        await departmentDesignationService.deleteDesignation(designationId);
        return res.status(200).json({ message: 'Designation deleted.' });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    listDepartments,
    listDepartmentOptions,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    listDesignations,
    createDesignation,
    updateDesignation,
    deleteDesignation,
};
