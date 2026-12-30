const express = require('express');
const departmentDesignationController = require('./departmentDesignation.controller');
const { authenticateToken } = require('../authentication/auth.middleware');
const { requireSessionAction } = require('../privileges/privilege.middleware');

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
router.use(requireSessionAction('department_designation_view_privilege'));

router.get('/departments', departmentDesignationController.listDepartments);
router.get('/department-options', departmentDesignationController.listDepartmentOptions);
router.post(
    '/departments',
    requireSessionAction('department_designation_add_privilege'),
    departmentDesignationController.createDepartment
);
router.patch(
    '/departments/:departmentId',
    requireSessionAction('department_designation_edit_privilege'),
    departmentDesignationController.updateDepartment
);
router.delete(
    '/departments/:departmentId',
    requireSessionAction('department_designation_edit_privilege'),
    departmentDesignationController.deleteDepartment
);

router.get('/designations', departmentDesignationController.listDesignations);
router.post(
    '/designations',
    requireSessionAction('department_designation_add_privilege'),
    departmentDesignationController.createDesignation
);
router.patch(
    '/designations/:designationId',
    requireSessionAction('department_designation_edit_privilege'),
    departmentDesignationController.updateDesignation
);
router.delete(
    '/designations/:designationId',
    requireSessionAction('department_designation_edit_privilege'),
    departmentDesignationController.deleteDesignation
);

module.exports = router;
