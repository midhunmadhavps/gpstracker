const { sessionHasAction, sessionHasScreen } = require('./privilege.service');

function requireSessionScreen(screenKey) {
    return (req, res, next) => {
        const employee = req.employee;

        if (sessionHasScreen(employee, screenKey) || sessionHasAction(employee, screenKey)) {
            req.access = employee;
            return next();
        }

        return res.status(403).json({
            message: 'You do not have privilege to open this section.',
        });
    };
}

function requireSessionAction(actionCode) {
    return (req, res, next) => {
        if (sessionHasAction(req.employee, actionCode)) {
            req.access = req.employee;
            return next();
        }

        return res.status(403).json({
            message: 'You do not have privilege to open this section.',
        });
    };
}

function requireAnySessionAction(...actionCodes) {
    return (req, res, next) => {
        if (actionCodes.some((actionCode) => sessionHasAction(req.employee, actionCode))) {
            req.access = req.employee;
            return next();
        }

        return res.status(403).json({
            message: 'You do not have privilege to open this section.',
        });
    };
}

module.exports = {
    requireScreen: requireSessionScreen,
    requireSessionAction,
    requireAnySessionAction,
    requireSessionScreen,
};
