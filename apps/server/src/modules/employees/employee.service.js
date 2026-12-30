const bcrypt = require('bcryptjs');
const employeeModel = require('./employee.model');
const { buildEmployeePassword } = require('./employee.validation');

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicEmployee(row) {
    return {
        employeeId: Number(row.employee_id),
        employeeCode: row.employee_code || '',
        idNumber: row.employee_code || String(row.employee_id),
        name: row.name || '',
        dob: row.dob || '',
        email: row.email,
        phone: row.phone || '',
        address: row.address || '',
        photo: row.photo || '',
        gender: row.gender || '',
        dateOfJoining: row.date_of_joining || '',
        employmentType: row.employment_type || '',
        departmentId: row.department_id ? Number(row.department_id) : null,
        departmentName: row.department_name || '',
        designationId: row.designation_id ? Number(row.designation_id) : null,
        designationName: row.designation_name || '',
        designationCode: row.designation_code || '',
        categoryName: row.department_name || '',
        canAssignClients: isFieldDesignation(row.designation_code),
        isSuperAdmin: Boolean(row.is_super_admin),
        isActive: Boolean(row.is_active),
    };
}

const FIELD_DESIGNATION_CODES = new Set(['SD', 'HRE', 'SE', 'ACC', 'SPE']);

function isFieldDesignation(designationCode) {
    return FIELD_DESIGNATION_CODES.has(String(designationCode || ''));
}

function nextEmployeeCode(latestCode) {
    const currentNumber = latestCode ? Number(String(latestCode).slice(4)) : 99;
    const nextNumber = Number.isFinite(currentNumber) ? Math.max(100, currentNumber + 1) : 100;
    return `EMP-${nextNumber}`;
}

async function getNextEmployeeCode() {
    return {
        employeeCode: nextEmployeeCode(await employeeModel.findLatestEmployeeCode()),
    };
}

function toPublicAssignedClient(row) {
    return {
        clientId: Number(row.client_id),
        clientName: row.client_name || '',
        email: row.email || '',
        phone: row.phone || '',
        companyName: row.company_name || '',
        address: row.address || '',
        isActive: Boolean(row.is_active),
    };
}

async function listEmployees({ page = 1, pageSize = 5, search = '' } = {}) {
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const total = await employeeModel.countEmployees(search);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = await employeeModel.listEmployees({
        search,
        limit: safePageSize,
        offset: (safePage - 1) * safePageSize,
    });

    return {
        employees: rows.map(toPublicEmployee),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function getEmployee(employeeId) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }

    const publicEmployee = toPublicEmployee(employee);
    const assignedClients = publicEmployee.canAssignClients
        ? (await employeeModel.listAssignedClients(employeeId)).map(toPublicAssignedClient)
        : [];

    return {
        employee: publicEmployee,
        assignedClients,
    };
}

function toPublicAssignableClient(row, employeeId) {
    const assignedEmployeeId = row.employee_id ? Number(row.employee_id) : null;
    const assignedDesignationCode = row.assigned_designation_code || '';
    const assignedToCurrent = assignedEmployeeId === Number(employeeId);
    const assignedToFieldEmployee = Boolean(assignedEmployeeId) && isFieldDesignation(assignedDesignationCode);

    return {
        clientId: Number(row.client_id),
        clientName: row.client_name || '',
        assignedEmployeeId,
        assignedEmployeeName: row.assigned_employee_name || '',
        assignedDesignationCode,
        canAssign: !assignedToCurrent && !assignedToFieldEmployee,
    };
}

async function requireEmployeeRole(employeeId) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }
    if (!isFieldDesignation(employee.designation_code)) {
        throw httpError('Clients can only be assigned to a field designation.', 400);
    }
    return employee;
}

async function listAssignableClients(employeeId, { page = 1, pageSize = 5 } = {}) {
    await requireEmployeeRole(employeeId);

    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const total = await employeeModel.countClientsForAssignment();
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = await employeeModel.listClientsForAssignment({
        limit: safePageSize,
        offset: (safePage - 1) * safePageSize,
    });

    return {
        clients: rows.map((row) => toPublicAssignableClient(row, employeeId)),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function assignClient(employeeId, clientId) {
    await requireEmployeeRole(employeeId);

    const client = await employeeModel.findClientAssignment(clientId);
    if (!client) {
        throw httpError('Client not found.', 404);
    }

    const assignedEmployeeId = client.employee_id ? Number(client.employee_id) : null;
    if (assignedEmployeeId === Number(employeeId)) {
        throw httpError('This client is already assigned to this employee.', 400);
    }
    if (assignedEmployeeId && isFieldDesignation(client.assigned_designation_code)) {
        throw httpError('This client is already assigned to an employee.', 400);
    }

    await employeeModel.assignClient(clientId, employeeId);
    return getEmployee(employeeId);
}

async function unassignClient(employeeId, clientId) {
    await requireEmployeeRole(employeeId);

    const client = await employeeModel.findClientAssignment(clientId);
    if (!client) {
        throw httpError('Client not found.', 404);
    }
    if (Number(client.employee_id) !== Number(employeeId)) {
        throw httpError('This client is not assigned to this employee.', 400);
    }

    await employeeModel.unassignClient(clientId, employeeId);
    return getEmployee(employeeId);
}

async function listDepartments() {
    const [departments, designations] = await Promise.all([
        employeeModel.listDepartments(),
        employeeModel.listDesignations(),
    ]);

    return {
        departments: departments.map((row) => ({
            departmentId: Number(row.id),
            departmentName: row.department_name,
            departmentCode: row.department_code || '',
        })),
        designations: designations.map((row) => ({
            designationId: Number(row.id),
            departmentId: Number(row.department_id),
            designationName: row.designation_name,
            designationCode: row.designation_code || '',
        })),
    };
}

async function requireDepartmentAndDesignation(departmentId, designationId) {
    const department = await employeeModel.findDepartmentById(departmentId);
    if (!department || Number(department.status) !== 1) {
        throw httpError('Select an active department.', 400);
    }

    const designation = await employeeModel.findDesignationById(designationId);
    if (!designation || Number(designation.status) !== 1) {
        throw httpError('Select an active designation.', 400);
    }
    if (Number(designation.department_id) !== Number(departmentId)) {
        throw httpError('Select a designation that belongs to the selected department.', 400);
    }

    return { department, designation };
}

async function updateEmployee(employeeId, payload, actor) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }

    await requireDepartmentAndDesignation(payload.departmentId, payload.designationId);

    if (employee.is_super_admin && !actor?.isSuperAdmin) {
        throw httpError('Only Super Admin can edit a Super Admin employee.', 403);
    }
    if (employee.is_super_admin && payload.isActive === false) {
        throw httpError('Super Admin cannot be disabled.', 400);
    }
    if (Number(actor?.employeeId) === Number(employeeId) && payload.isActive === false) {
        throw httpError('You cannot disable your own account.', 400);
    }

    const existing = await employeeModel.findByEmail(payload.email);
    if (existing && Number(existing.employee_id) !== Number(employeeId)) {
        throw httpError('Mail ID already exists.', 400);
    }

    await employeeModel.updateEmployee(employeeId, {
        ...payload,
        photo: payload.photo || employee.photo || null,
    });
    const updated = await employeeModel.findById(employeeId);
    return {
        employee: toPublicEmployee(updated),
    };
}

async function createEmployee(payload, actor) {
    await requireDepartmentAndDesignation(payload.departmentId, payload.designationId);
    if (await employeeModel.findByEmail(payload.email)) {
        throw httpError('Mail ID already exists.', 400);
    }

    const employeeId = await employeeModel.createEmployee({
        employeeCode: nextEmployeeCode(await employeeModel.findLatestEmployeeCode()),
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        dob: payload.dob,
        departmentId: payload.departmentId,
        designationId: payload.designationId,
        photo: payload.photo || null,
        gender: payload.gender,
        dateOfJoining: payload.dateOfJoining,
        employmentType: payload.employmentType,
        passwordHash: await bcrypt.hash(payload.password || buildEmployeePassword(payload.name, payload.dob), 12),
    });
    const employee = await employeeModel.findById(employeeId);

    return {
        employee: toPublicEmployee(employee),
        password: payload.password,
    };
}

module.exports = {
    listEmployees,
    getEmployee,
    listAssignableClients,
    assignClient,
    unassignClient,
    listDepartments,
    getNextEmployeeCode,
    createEmployee,
    updateEmployee,
};
