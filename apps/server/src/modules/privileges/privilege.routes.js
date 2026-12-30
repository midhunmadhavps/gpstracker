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

router.get('/', privilegeController.listPrivilegeActions);
router.get('/groups', privilegeController.listGroupsForGrant);
router.get('/:actionId/groups', privilegeController.listAssignedGroups);
router.get('/:actionId/designations', privilegeController.listAssignedDesignations);
router.get('/:actionId/employees', privilegeController.listCustomEmployees);
router.get('/:actionId/assign-designations', privilegeController.listDesignationsForGrant);
router.get('/:actionId/assign-employees', privilegeController.listEmployeesForGrant);
router.get('/:actionId', privilegeController.getPrivilegeActionDetail);
router.post('/', privilegeController.createPrivilegeAction);
router.post('/:actionId/assign', privilegeController.assignPrivilegeToGroups);
router.post('/:actionId/designation-assign', privilegeController.assignPrivilegeToDesignations);
router.post('/:actionId/custom-assign', privilegeController.assignPrivilegeToEmployees);
router.delete('/:actionId/groups/:groupId', privilegeController.deletePrivilegeGroupGrant);
router.delete('/:actionId/designations/:designationId', privilegeController.deletePrivilegeDesignationGrant);
router.delete('/:actionId/employees/:employeeId', privilegeController.deletePrivilegeEmployeeGrant);
router.delete('/:actionId', privilegeController.deletePrivilegeAction);

module.exports = router;
