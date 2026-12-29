const express = require('express');
const privilegeController = require('./privilege.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireScreen } = require('./privilege.middleware');

const router = express.Router();

function requireClientApp(req, res, next) {
    const clientApp = String(req.headers['x-client-app'] || '').toLowerCase();

    if (clientApp !== 'web' && clientApp !== 'mobile') {
        return res.status(400).json({
            message: 'X-Client-App header must be web or mobile.',
        });
    }

    req.clientApp = clientApp;
    return next();
}

router.use(requireClientApp);
router.use(authenticateToken);
router.use(requireScreen('privileges'));

router.get('/', privilegeController.getCatalog);
router.post('/roles', privilegeController.createRole);
router.patch('/roles/:roleId', privilegeController.updateRole);
router.put('/roles/:roleId/screens', privilegeController.saveRoleScreens);
router.post('/users', privilegeController.createUser);
router.patch('/users/:userId', privilegeController.updateUser);
router.post('/users/:userId/reset-password', privilegeController.resetPassword);

module.exports = router;
