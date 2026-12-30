const express = require('express');
const clientBulkUploadController = require('./clientBulkUpload.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireSessionScreen, requireSessionAction } = require('../privileges/privilege.middleware');
const { uploadClientExcel } = require('./clientBulkUpload.upload');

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
router.use(requireSessionScreen('customers'));
router.use(requireSessionAction('bulk_upload_privilege'));

router.get('/template', clientBulkUploadController.downloadTemplate);
router.post('/preview', uploadClientExcel, clientBulkUploadController.previewClients);
router.post('/save', clientBulkUploadController.saveClients);

module.exports = router;
