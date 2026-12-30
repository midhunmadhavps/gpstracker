const privilegeService = require('./privilege.service');
const { validatePrivilegePayload, validateAssignPrivilegePayload } = require('./privilege.validation');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
}

async function listPrivilegeActions(req, res, next) {
    try {
        const data = await privilegeService.listPrivilegeActions({
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: typeof req.query.search === 'string' ? req.query.search.trim() : '',
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listGroupsForGrant(req, res, next) {
    try {
        const data = await privilegeService.listGroupsForGrant();
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createPrivilegeAction(req, res, next) {
    try {
        const validation = validatePrivilegePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await privilegeService.createPrivilegeAction(validation.value);
        return res.status(201).json({
            message: 'Privilege added.',
            action: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function getPrivilegeActionDetail(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        if (!actionId) {
            return res.status(400).json({ message: 'Privilege ID is required.' });
        }

        const data = await privilegeService.getPrivilegeActionDetail(actionId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function assignPrivilegeToGroups(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        if (!actionId) {
            return res.status(400).json({ message: 'Privilege ID is required.' });
        }

        const validation = validateAssignPrivilegePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await privilegeService.assignPrivilegeToGroups(actionId, validation.value.groupIds);
        return res.status(200).json({
            message: 'Privilege assigned.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deletePrivilegeEmployeeGrant(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        const employeeId = Number(req.params.employeeId);
        if (!actionId || !employeeId) {
            return res.status(400).json({ message: 'Privilege ID and employee ID are required.' });
        }

        const data = await privilegeService.deletePrivilegeEmployeeGrant(actionId, employeeId);
        return res.status(200).json({
            message: 'Privilege group entry deleted.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deletePrivilegeAction(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        if (!actionId) {
            return res.status(400).json({ message: 'Privilege ID is required.' });
        }

        const data = await privilegeService.deletePrivilegeAction(actionId);
        return res.status(200).json({
            message: 'Privilege deleted.',
            action: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    listPrivilegeActions,
    listGroupsForGrant,
    createPrivilegeAction,
    getPrivilegeActionDetail,
    assignPrivilegeToGroups,
    deletePrivilegeEmployeeGrant,
    deletePrivilegeAction,
};
