const privilegeService = require('./privilege.service');

function requireScreen(screenKey) {
    return async (req, res, next) => {
        try {
            const access = await privilegeService.getAccessForEmployee(req.employee.employeeId);
            req.access = access;

            if (
                access.isSuperAdmin
                || access.screenKeys.includes(screenKey)
                || access.actionCodes?.includes(screenKey)
            ) {
                return next();
            }

            return res.status(403).json({
                message: 'You do not have privilege to open this section.',
            });
        } catch (error) {
            return next(error);
        }
    };
}

module.exports = {
    requireScreen,
};
