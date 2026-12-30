const employeeService = require('./employee.service');
const { validateEmployeePayload, validateEmployeeUpdatePayload } = require('./employee.validation');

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

async function listCategories(req, res, next) {
    try {
        const data = await employeeService.listCategories(req.employee);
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

        const data = await employeeService.updateEmployee(employeeId, validation.value, req.employee);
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

        const data = await employeeService.createEmployee(validation.value, req.employee);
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
    listCategories,
    createEmployee,
    updateEmployee,
};
