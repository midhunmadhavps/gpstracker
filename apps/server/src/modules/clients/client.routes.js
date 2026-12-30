const express = require('express');
const clientController = require('./client.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireSessionScreen, requireSessionAction } = require('../privileges/privilege.middleware');
const { uploadVisitProof } = require('./visitProof.upload');

function requireWebClientsScreen(req, res, next) {
    if (req.clientApp !== 'web') {
        return next();
    }
    return requireSessionScreen('customers')(req, res, next);
}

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
router.get('/', requireWebClientsScreen, clientController.listClients);
router.post('/', requireSessionScreen('customers'), requireSessionAction('client_add_privilage'), clientController.createClient);
router.get('/visits/open', clientController.listOpenVisits);
router.get('/visits/live', requireSessionScreen('tracking'), clientController.listLiveLocations);
router.get('/visits/:visitId/locations', requireSessionScreen('tracking'), clientController.listVisitTrail);
router.post('/visits/:visitId/locations', clientController.recordVisitLocation);
router.post('/:clientId/visits/start', clientController.startVisit);
router.post('/:clientId/visits/end', uploadVisitProof, clientController.endVisit);
router.patch('/:clientId', requireSessionScreen('customers'), requireSessionAction('client_edit_privilage'), clientController.updateClient);
router.get('/:clientId', requireWebClientsScreen, clientController.getClient);

module.exports = router;
