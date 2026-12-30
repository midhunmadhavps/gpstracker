const express = require('express');
const emailConfigurationController = require('./emailConfiguration.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireSessionScreen } = require('../privileges/privilege.middleware');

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
router.use(requireSessionScreen('configurations'));

router.get('/', emailConfigurationController.getEmailConfiguration);
router.put('/', emailConfigurationController.saveEmailConfiguration);

module.exports = router;
