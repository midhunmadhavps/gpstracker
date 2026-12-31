const express = require('express');
const employeeController = require('./employee.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireScreen, requireSessionAction, requireAnySessionAction } = require('../privileges/privilege.middleware');
const { uploadEmployeePhoto } = require('./employeePhoto.upload');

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
router.use(requireScreen('employees'));

router.get('/', employeeController.listEmployees);
router.get(
    '/departments',
    requireAnySessionAction('add_employee_privilege', 'edit_employee_privilege'),
    employeeController.listDepartments
);
router.get(
    '/next-code',
    requireSessionAction('add_employee_privilege'),
    employeeController.getNextEmployeeCode
);
router.post('/', requireSessionAction('add_employee_privilege'), uploadEmployeePhoto, employeeController.createEmployee);
router.get('/:employeeId/clients', requireSessionAction('assign_client'), employeeController.listAssignableClients);
router.post('/:employeeId/clients/:clientId', requireSessionAction('assign_client'), employeeController.assignClient);
router.delete('/:employeeId/clients/:clientId', requireSessionAction('assign_client'), employeeController.unassignClient);
router.get('/:employeeId', employeeController.getEmployee);
router.patch('/:employeeId', requireSessionAction('edit_employee_privilege'), uploadEmployeePhoto, employeeController.updateEmployee);

module.exports = router;
