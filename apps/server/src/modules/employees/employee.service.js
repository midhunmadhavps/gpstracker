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
        idNumber: String(row.employee_id),
        name: row.name || '',
        dob: row.dob || '',
        email: row.email,
        phone: row.phone || '',
        address: row.address || '',
        categoryId: row.category_id ? Number(row.category_id) : null,
        categoryName: row.group_name || '',
        roleKey: row.role_key || '',
        isActive: Boolean(row.is_active),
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
    const assignedClients = publicEmployee.roleKey === 'EMPLOYEE'
        ? (await employeeModel.listAssignedClients(employeeId)).map(toPublicAssignedClient)
        : [];

    return {
        employee: publicEmployee,
        assignedClients,
    };
}

async function listCategories(actor) {
    const rows = await employeeModel.listCategories();
    return {
        categories: rows
            .filter((row) => actor?.isSuperAdmin || !row.is_super_admin)
            .map((row) => ({
                categoryId: Number(row.id),
                categoryName: row.group_name,
                isSuperAdmin: Boolean(row.is_super_admin),
            })),
    };
}

async function updateEmployee(employeeId, payload, actor) {
    const employee = await employeeModel.findById(employeeId);
    if (!employee) {
        throw httpError('Employee not found.', 404);
    }

    const category = await employeeModel.findCategoryById(payload.categoryId);
    if (!category || !category.is_active) {
        throw httpError('Select an active category.', 400);
    }
    if (category.is_super_admin && !actor?.isSuperAdmin) {
        throw httpError('Only Super Admin can assign the Super Admin category.', 403);
    }

    const currentCategory = employee.category_id
        ? await employeeModel.findCategoryById(employee.category_id)
        : null;
    if (currentCategory?.is_super_admin && !actor?.isSuperAdmin) {
        throw httpError('Only Super Admin can edit a Super Admin employee.', 403);
    }
    if (currentCategory?.is_super_admin && payload.isActive === false) {
        throw httpError('Super Admin cannot be disabled.', 400);
    }
    if (Number(actor?.employeeId) === Number(employeeId) && payload.isActive === false) {
        throw httpError('You cannot disable your own account.', 400);
    }

    const existing = await employeeModel.findByEmail(payload.email);
    if (existing && Number(existing.employee_id) !== Number(employeeId)) {
        throw httpError('Mail ID already exists.', 400);
    }

    await employeeModel.updateEmployee(employeeId, payload);
    const updated = await employeeModel.findById(employeeId);
    return {
        employee: toPublicEmployee(updated),
    };
}

async function createEmployee(payload, actor) {
    const category = await employeeModel.findCategoryById(payload.categoryId);
    if (!category || !category.is_active) {
        throw httpError('Select an active category.', 400);
    }
    if (category.is_super_admin && !actor?.isSuperAdmin) {
        throw httpError('Only Super Admin can create a Super Admin employee.', 403);
    }
    if (await employeeModel.findByEmail(payload.email)) {
        throw httpError('Mail ID already exists.', 400);
    }

    const employeeId = await employeeModel.createEmployee({
        name: payload.name,
        email: payload.email,
        phone: payload.phone,
        address: payload.address,
        dob: payload.dob,
        categoryId: payload.categoryId,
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
    listCategories,
    createEmployee,
    updateEmployee,
};
