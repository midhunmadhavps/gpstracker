const privilegeService = require('./privilege.service');
const {
    validatePrivilegePayload,
    validateAssignPrivilegePayload,
    validateAssignDesignationPrivilegePayload,
    validateAssignCustomPrivilegePayload,
} = require('./privilege.validation');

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

async function listDesignationsForGrant(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.listDesignationsForGrant(actionId);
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

function readActionId(req, res) {
    const actionId = Number(req.params.actionId);
    if (!actionId) {
        res.status(400).json({ message: 'Privilege ID is required.' });
        return null;
    }
    return actionId;
}

function readSearch(req) {
    return typeof req.query.search === 'string' ? req.query.search.trim() : '';
}

async function getPrivilegeActionDetail(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.getPrivilegeActionDetail(actionId);
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listAssignedGroups(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.listAssignedGroups(actionId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: readSearch(req),
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listAssignedDesignations(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.listAssignedDesignations(actionId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: readSearch(req),
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listCustomEmployees(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.listCustomEmployees(actionId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: readSearch(req),
        });
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listEmployeesForGrant(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const data = await privilegeService.listEmployeesForGrant(actionId, {
            page: req.query.page,
            pageSize: req.query.pageSize,
            search: readSearch(req),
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
            message: 'Group privilege assigned.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function assignPrivilegeToDesignations(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const validation = validateAssignDesignationPrivilegePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await privilegeService.assignPrivilegeToDesignations(actionId, validation.value.designationIds);
        return res.status(200).json({
            message: 'Designation privilege assigned.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function assignPrivilegeToEmployees(req, res, next) {
    try {
        const actionId = readActionId(req, res);
        if (!actionId) {
            return undefined;
        }

        const validation = validateAssignCustomPrivilegePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await privilegeService.assignPrivilegeToEmployees(actionId, validation.value.employeeIds);
        return res.status(200).json({
            message: 'Custom privilege assigned.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deletePrivilegeGroupGrant(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        const groupId = Number(req.params.groupId);
        if (!actionId || !groupId) {
            return res.status(400).json({ message: 'Privilege ID and group ID are required.' });
        }

        const data = await privilegeService.deletePrivilegeGroupGrant(actionId, groupId);
        return res.status(200).json({
            message: 'Privilege group entry deleted.',
            grant: data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function deletePrivilegeDesignationGrant(req, res, next) {
    try {
        const actionId = Number(req.params.actionId);
        const designationId = Number(req.params.designationId);
        if (!actionId || !designationId) {
            return res.status(400).json({ message: 'Privilege ID and designation ID are required.' });
        }

        const data = await privilegeService.deletePrivilegeDesignationGrant(actionId, designationId);
        return res.status(200).json({
            message: 'Designation privilege entry deleted.',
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
            message: 'Custom privilege entry deleted.',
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
    listDesignationsForGrant,
    createPrivilegeAction,
    getPrivilegeActionDetail,
    listAssignedGroups,
    listAssignedDesignations,
    listCustomEmployees,
    listEmployeesForGrant,
    assignPrivilegeToGroups,
    assignPrivilegeToDesignations,
    assignPrivilegeToEmployees,
    deletePrivilegeGroupGrant,
    deletePrivilegeDesignationGrant,
    deletePrivilegeEmployeeGrant,
    deletePrivilegeAction,
};
