const privilegeService = require('./privilege.service');
const { validateRolePayload, validateUserPayload } = require('./privilege.validation');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
}

async function getCatalog(req, res, next) {
    try {
        const data = await privilegeService.getCatalog();
        return res.status(200).json({
            ...data,
            access: req.access,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createRole(req, res, next) {
    try {
        const validation = validateRolePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ message: 'Validation failed.', errors: validation.errors });
        }
        const data = await privilegeService.createRole(validation.value, req.access);
        return res.status(201).json({ message: 'Role created.', ...data });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateRole(req, res, next) {
    try {
        const validation = validateRolePayload(req.body, { partial: true });
        await privilegeService.updateRole(Number(req.params.roleId), validation.value, req.access);
        return res.status(200).json({ message: 'Role updated.' });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function saveRoleScreens(req, res, next) {
    try {
        const actionIds = Array.isArray(req.body.actionIds)
            ? req.body.actionIds
            : req.body.screenIds;
        if (!Array.isArray(actionIds)) {
            return res.status(400).json({ message: 'actionIds must be an array.' });
        }
        await privilegeService.saveRoleScreens(
            Number(req.params.roleId),
            actionIds,
            req.access
        );
        return res.status(200).json({ message: 'Role privileges saved.' });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createUser(req, res, next) {
    try {
        const validation = validateUserPayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({ message: 'Validation failed.', errors: validation.errors });
        }
        const data = await privilegeService.createUser(validation.value, req.access);
        return res.status(201).json({
            message: 'User created. Share the generated password.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateUser(req, res, next) {
    try {
        const validation = validateUserPayload(req.body, { partial: true });
        await privilegeService.updateUser(Number(req.params.userId), validation.value, req.access);
        return res.status(200).json({ message: 'User updated.' });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function resetPassword(req, res, next) {
    try {
        const data = await privilegeService.resetPassword(Number(req.params.userId), req.access);
        return res.status(200).json({
            message: 'Password reset. Share the new password.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    getCatalog,
    createRole,
    updateRole,
    saveRoleScreens,
    createUser,
    updateUser,
    resetPassword,
};
