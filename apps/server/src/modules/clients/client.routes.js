const express = require('express');
const clientController = require('./client.controller');
const { authenticateToken } = require('../authentication/auth.middleware');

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

router.get('/dashboard', clientController.getDashboard);
router.get('/', clientController.listClients);
router.get('/:clientId', clientController.getClient);

module.exports = router;
