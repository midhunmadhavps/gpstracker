const departmentDesignationModel = require('./departmentDesignation.model');

function httpError(message, statusCode, extra = {}) {
    const error = new Error(message);
    error.statusCode = statusCode;
    Object.assign(error, extra);
    return error;
}

function paging(page, pageSize) {
    const safePage = Math.max(1, Number(page) || 1);
    const safeSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    return {
        page: safePage,
        pageSize: safeSize,
        offset: (safePage - 1) * safeSize,
    };
}

function toPublicDepartment(row) {
    return {
        departmentId: Number(row.id),
        departmentName: row.department_name || '',
        departmentCode: row.department_code || '',
        status: Number(row.status) === 1,
        isActive: Number(row.status) === 1,
    };
}

function toPublicDesignation(row) {
    return {
        designationId: Number(row.id),
        departmentId: Number(row.department_id),
        departmentName: row.department_name || '',
        departmentCode: row.department_code || '',
        designationName: row.designation_name || '',
        designationCode: row.designation_code || '',
        status: Number(row.status) === 1,
        isActive: Number(row.status) === 1,
    };
}

function toPublicEmployee(row) {
    return {
        employeeId: Number(row.employee_id),
        employeeCode: row.employee_code || '',
        name: row.name || '',
        email: row.email || '',
    };
}

async function listDepartments({ page, pageSize, search }) {
    const pagingInfo = paging(page, pageSize);
    const total = await departmentDesignationModel.countDepartments(search);
    const rows = await departmentDesignationModel.listDepartments({
        search,
        limit: pagingInfo.pageSize,
        offset: pagingInfo.offset,
    });

    return {
        departments: rows.map(toPublicDepartment),
        page: pagingInfo.page,
        pageSize: pagingInfo.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pagingInfo.pageSize)),
    };
}

async function listDepartmentOptions() {
    const rows = await departmentDesignationModel.listDepartmentOptions();
    return { departments: rows.map(toPublicDepartment) };
}

async function createDepartment(values) {
    const existing = await departmentDesignationModel.findDepartmentByCode(values.departmentCode);
    if (existing) {
        throw httpError('Department code already exists.', 409);
    }

    const departmentId = await departmentDesignationModel.createDepartment(values);
    const row = await departmentDesignationModel.findDepartmentById(departmentId);
    return { department: toPublicDepartment(row) };
}

async function updateDepartment(departmentId, values) {
    const existing = await departmentDesignationModel.findDepartmentById(departmentId);
    if (!existing) {
        throw httpError('Department not found.', 404);
    }

    await departmentDesignationModel.updateDepartment(departmentId, {
        departmentName: values.departmentName,
    });
    const row = await departmentDesignationModel.findDepartmentById(departmentId);
    return { department: toPublicDepartment(row) };
}

async function deleteDepartment(departmentId) {
    const existing = await departmentDesignationModel.findDepartmentById(departmentId);
    if (!existing) {
        throw httpError('Department not found.', 404);
    }

    const employees = await departmentDesignationModel.listEmployeesByDepartment(departmentId);
    if (employees.length) {
        throw httpError(
            'Employees are assigned to this department. This department cannot be deleted.',
            409,
            { employees: employees.map(toPublicEmployee) }
        );
    }

    const designations = await departmentDesignationModel.listDesignationsByDepartment(departmentId);
    if (designations.length) {
        throw httpError(
            'Designations exist in this department. Delete those designations first.',
            409,
            {
                designations: designations.map((row) => ({
                    designationId: Number(row.id),
                    designationName: row.designation_name || '',
                    designationCode: row.designation_code || '',
                })),
            }
        );
    }

    await departmentDesignationModel.deleteDepartment(departmentId);
    return { deleted: true };
}

async function listDesignations({ page, pageSize, search }) {
    const pagingInfo = paging(page, pageSize);
    const total = await departmentDesignationModel.countDesignations(search);
    const rows = await departmentDesignationModel.listDesignations({
        search,
        limit: pagingInfo.pageSize,
        offset: pagingInfo.offset,
    });

    return {
        designations: rows.map(toPublicDesignation),
        page: pagingInfo.page,
        pageSize: pagingInfo.pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pagingInfo.pageSize)),
    };
}

async function createDesignation(values) {
    const department = await departmentDesignationModel.findDepartmentById(values.departmentId);
    if (!department) {
        throw httpError('Department not found.', 404);
    }

    const existing = await departmentDesignationModel.findDesignationByCode(
        values.departmentId,
        values.designationCode
    );
    if (existing) {
        throw httpError('Designation code already exists in this department.', 409);
    }

    const designationId = await departmentDesignationModel.createDesignation(values);
    const row = await departmentDesignationModel.findDesignationById(designationId);
    return { designation: toPublicDesignation(row) };
}

async function updateDesignation(designationId, values) {
    const existing = await departmentDesignationModel.findDesignationById(designationId);
    if (!existing) {
        throw httpError('Designation not found.', 404);
    }

    const department = await departmentDesignationModel.findDepartmentById(values.departmentId);
    if (!department) {
        throw httpError('Department not found.', 404);
    }

    await departmentDesignationModel.updateDesignation(designationId, {
        departmentId: values.departmentId,
        designationName: values.designationName,
    });
    const row = await departmentDesignationModel.findDesignationById(designationId);
    return { designation: toPublicDesignation(row) };
}

async function deleteDesignation(designationId) {
    const existing = await departmentDesignationModel.findDesignationById(designationId);
    if (!existing) {
        throw httpError('Designation not found.', 404);
    }

    const employees = await departmentDesignationModel.listEmployeesByDesignation(designationId);
    if (employees.length) {
        throw httpError(
            'Employees are assigned to this designation. This designation cannot be deleted.',
            409,
            { employees: employees.map(toPublicEmployee) }
        );
    }

    await departmentDesignationModel.deleteDesignation(designationId);
    return { deleted: true };
}

module.exports = {
    listDepartments,
    listDepartmentOptions,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    listDesignations,
    createDesignation,
    updateDesignation,
    deleteDesignation,
};
