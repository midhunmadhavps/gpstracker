const employeeService = require('./employee.service');
const { validateEmployeePayload, validateEmployeeUpdatePayload } = require('./employee.validation');
const { toEmployeePhotoPath } = require('./employeePhoto.upload');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
}

async function listEmployees(req, res, next) {
    try {
        const data = await employeeService.listEmployees({
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: typeof req.query.search === 'string' ? req.query.search.trim() : '',
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function getEmployee(req, res, next) {
    try {
        const employeeId = Number(req.params.employeeId);
        if (!employeeId) {
            return res.status(400).json({ message: 'Employee ID is required.' });
        }

        const data = await employeeService.getEmployee(employeeId);
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

function readEmployeeAndClientIds(req, res) {
    const employeeId = Number(req.params.employeeId);
    const clientId = Number(req.params.clientId);
    if (!employeeId) {
        res.status(400).json({ message: 'Employee ID is required.' });
        return null;
    }
    if (req.params.clientId !== undefined && !clientId) {
        res.status(400).json({ message: 'Client ID is required.' });
        return null;
    }
    return { employeeId, clientId };
}

async function listAssignableClients(req, res, next) {
    try {
        const ids = readEmployeeAndClientIds(req, res);
        if (!ids) {
            return undefined;
        }

        const data = await employeeService.listAssignableClients(ids.employeeId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function assignClient(req, res, next) {
    try {
        const ids = readEmployeeAndClientIds(req, res);
        if (!ids) {
            return undefined;
        }

        const data = await employeeService.assignClient(ids.employeeId, ids.clientId);
        return res.status(200).json({
            message: 'Client assigned.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function unassignClient(req, res, next) {
    try {
        const ids = readEmployeeAndClientIds(req, res);
        if (!ids) {
            return undefined;
        }

        const data = await employeeService.unassignClient(ids.employeeId, ids.clientId);
        return res.status(200).json({
            message: 'Client unassigned.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function getNextEmployeeCode(req, res, next) {
    try {
        const data = await employeeService.getNextEmployeeCode();
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listDepartments(req, res, next) {
    try {
        const data = await employeeService.listDepartments();
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateEmployee(req, res, next) {
    try {
        const employeeId = Number(req.params.employeeId);
        if (!employeeId) {
            return res.status(400).json({ message: 'Employee ID is required.' });
        }

        const validation = validateEmployeeUpdatePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await employeeService.updateEmployee(employeeId, {
            ...validation.value,
            photo: req.file ? toEmployeePhotoPath(req.file) : null,
        }, req.employee);
        return res.status(200).json({
            message: 'Employee updated.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createEmployee(req, res, next) {
    try {
        const validation = validateEmployeePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await employeeService.createEmployee({
            ...validation.value,
            photo: req.file ? toEmployeePhotoPath(req.file) : null,
        }, req.employee);
        return res.status(201).json({
            message: 'Employee created.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    listEmployees,
    getEmployee,
    listAssignableClients,
    assignClient,
    unassignClient,
    listDepartments,
    getNextEmployeeCode,
    createEmployee,
    updateEmployee,
};
