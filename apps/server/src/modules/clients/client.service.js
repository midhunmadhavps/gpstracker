const clientModel = require('./client.model');

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicVisit(row) {
    if (!row) {
        return null;
    }

    return {
        visitId: Number(row.visit_id),
        employeeId: Number(row.employee_id),
        clientId: Number(row.client_id),
        startTime: row.start_time,
        endTime: row.end_time || null,
        visitProof: row.visit_proof || null,
        latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
        longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
    };
}

function toPublicClient(row) {
    if (!row) {
        return null;
    }

    return {
        clientId: Number(row.client_id),
        clientName: row.client_name,
        email: row.email,
        phone: row.phone || null,
        companyName: row.company_name || null,
        address: row.address || null,
        latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
        longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
        locationLink: row.location_link || null,
        appointmentsCount: Number(row.appointments_count || 0),
        requestsCount: Number(row.requests_count || 0),
        rating: row.rating === null || row.rating === undefined ? null : Number(row.rating),
        employeeId: row.employee_id ? Number(row.employee_id) : null,
        isActive: Boolean(row.is_active),
        status: row.is_active ? 'Active' : 'Inactive',
        joinedOn: row.created_at,
        updatedAt: row.updated_at,
    };
}

function formatActivityTime(value) {
    if (!value) {
        return '';
    }

    const date = new Date(value);
    const diffMs = Date.now() - date.getTime();
    const minutes = Math.max(Math.round(diffMs / 60000), 0);

    if (minutes < 60) {
        return minutes <= 1 ? 'Just now' : `${minutes} minutes ago`;
    }

    const hours = Math.round(minutes / 60);
    if (hours < 24) {
        return hours === 1 ? '1 hour ago' : `${hours} hours ago`;
    }

    const days = Math.round(hours / 24);
    return days === 1 ? '1 day ago' : `${days} days ago`;
}

function canViewAllClients(employee) {
    return Boolean(employee?.isSuperAdmin)
        || ['ITM', 'HRM', 'SM', 'FM', 'SPM'].includes(employee?.designationCode);
}

function isSalesExecutive(employee) {
    return employee?.designationCode === 'SE';
}

function getAssignedEmployeeId(employee) {
    if (canViewAllClients(employee)) {
        return null;
    }

    return employee?.employeeId || null;
}

function getAdminAssignedEmployeeId(employee) {
    return isSalesExecutive(employee) ? employee.employeeId : null;
}

async function getDashboard(employee) {
    const employeeId = getAssignedEmployeeId(employee);
    const [stats, latestClient, recentClients] = await Promise.all([
        clientModel.getDashboardStats(employeeId),
        clientModel.findLatestClient(employeeId),
        clientModel.listRecentClients(5, employeeId),
    ]);

    return {
        totalClients: Number(stats.total_clients || 0),
        activeClients: Number(stats.active_clients || 0),
        inactiveClients: Number(stats.inactive_clients || 0),
        addedToday: Number(stats.added_today || 0),
        latestClient: toPublicClient(latestClient),
        recentActivity: recentClients.map((row) => ({
            clientId: Number(row.client_id),
            title: `${row.client_name} updated`,
            subtitle: formatActivityTime(row.updated_at || row.created_at),
            clientName: row.client_name,
        })),
    };
}

async function listClients(query, employee) {
    const result = await clientModel.listClients({
        ...query,
        employeeId: getAssignedEmployeeId(employee),
    });

    return {
        total: result.total,
        clients: result.rows.map(toPublicClient),
    };
}

async function listAdminClients({ page = 1, pageSize = 5, search = '', employee = null } = {}) {
    const safePageSize = Math.min(50, Math.max(1, Number(pageSize) || 5));
    const employeeId = getAdminAssignedEmployeeId(employee);
    const total = await clientModel.countAdminClients(search, employeeId);
    const totalPages = Math.max(1, Math.ceil(total / safePageSize));
    const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const rows = await clientModel.listAdminClients({
        search,
        limit: safePageSize,
        offset: (safePage - 1) * safePageSize,
        employeeId,
    });

    return {
        clients: rows.map(toPublicClient),
        page: safePage,
        pageSize: safePageSize,
        total,
        totalPages,
    };
}

async function getAdminClient(clientId, employee = null) {
    const client = await clientModel.findClientById(clientId, getAdminAssignedEmployeeId(employee));
    if (!client) {
        throw httpError('Client not found.', 404);
    }
    return toPublicClient(client);
}

async function createClient(payload) {
    if (await clientModel.findClientByEmail(payload.email)) {
        throw httpError('Mail ID already exists.', 400);
    }

    const clientId = await clientModel.createClient(payload);
    return {
        client: toPublicClient(await clientModel.findClientById(clientId)),
    };
}

async function updateClient(clientId, payload) {
    const client = await clientModel.findClientById(clientId);
    if (!client) {
        throw httpError('Client not found.', 404);
    }

    const existing = await clientModel.findClientByEmail(payload.email);
    if (existing && Number(existing.client_id) !== Number(clientId)) {
        throw httpError('Mail ID already exists.', 400);
    }

    await clientModel.updateClient(clientId, payload);
    return {
        client: toPublicClient(await clientModel.findClientById(clientId)),
    };
}

function assertVisitEmployee(employee, employeeId) {
    if (Number(employee?.employeeId) !== Number(employeeId)) {
        throw httpError('Employee id does not match the signed-in employee.', 403);
    }
}

async function getClientById(clientId, employee) {
    const client = await clientModel.findClientById(clientId, getAssignedEmployeeId(employee));

    if (!client) {
        throw httpError('Client not found.', 404);
    }

    const publicClient = toPublicClient(client);
    const [openVisit, completedVisit] = await Promise.all([
        clientModel.findOpenVisit(employee.employeeId, clientId),
        clientModel.findCompletedVisit(employee.employeeId, clientId),
    ]);

    return {
        ...publicClient,
        activeVisit: toPublicVisit(openVisit),
        hasCompletedVisit: Boolean(completedVisit),
    };
}

async function startClientVisit(clientId, employeeId, employee, location = {}) {
    assertVisitEmployee(employee, employeeId);
    await getClientById(clientId, employee);

    const completedVisit = await clientModel.findCompletedVisit(employeeId, clientId);
    if (completedVisit) {
        throw httpError(
            'You already visited this client. If you need to visit once more, contact your Manager.',
            409
        );
    }

    const openVisit = await clientModel.findOpenVisit(employeeId, clientId);
    if (openVisit) {
        throw httpError('A visit is already in progress for this client.', 409);
    }

    const visitId = await clientModel.startVisit({
        employeeId,
        clientId,
        latitude: location.latitude,
        longitude: location.longitude,
    });

    await clientModel.insertLocationLog({
        visitId,
        employeeId,
        clientId,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy ?? null,
    });

    return toPublicVisit(await clientModel.findVisitById(visitId));
}

function canViewLiveTracking(employee) {
    return (employee?.actions || []).some(
        (item) => item.pageKey === 'tracking' || item.userLevel === 'tracking' || item.actionCode === 'tracking'
    );
}

function toPublicLocation(row) {
    if (!row) {
        return null;
    }

    const recordedAt = row.recorded_at || row.start_time || null;
    const ageMs = recordedAt ? Date.now() - new Date(recordedAt).getTime() : null;

    return {
        locationId: row.location_id ? Number(row.location_id) : null,
        visitId: Number(row.visit_id),
        employeeId: Number(row.employee_id),
        employeeName: row.employee_name || null,
        employeeEmail: row.employee_email || null,
        clientId: Number(row.client_id),
        clientName: row.client_name || null,
        startTime: row.start_time || null,
        latitude: row.latitude === null || row.latitude === undefined ? null : Number(row.latitude),
        longitude: row.longitude === null || row.longitude === undefined ? null : Number(row.longitude),
        accuracy: row.accuracy === null || row.accuracy === undefined ? null : Number(row.accuracy),
        recordedAt,
        isLive: ageMs !== null && ageMs <= 2 * 60 * 1000,
    };
}

async function listOpenVisits(employee) {
    const rows = await clientModel.findOpenVisitsByEmployee(employee.employeeId);
    return rows.map(toPublicVisit);
}

async function recordVisitLocation(visitId, employee, location) {
    const visit = await clientModel.findOpenVisitById(visitId);

    if (!visit || Number(visit.employee_id) !== Number(employee.employeeId)) {
        throw httpError('No active visit found for this location update.', 404);
    }

    await clientModel.insertLocationLog({
        visitId,
        employeeId: visit.employee_id,
        clientId: visit.client_id,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
    });

    return toPublicVisit(visit);
}

async function listLiveLocations(employee) {
    if (!canViewLiveTracking(employee)) {
        throw httpError('You do not have access to live tracking.', 403);
    }

    const rows = await clientModel.listLiveVisitLocations();
    return rows.map(toPublicLocation);
}

async function listVisitTrail(visitId, employee) {
    if (!canViewLiveTracking(employee)) {
        throw httpError('You do not have access to live tracking.', 403);
    }

    const visit = await clientModel.findVisitById(visitId);
    if (!visit) {
        throw httpError('Visit not found.', 404);
    }

    const rows = await clientModel.listVisitLocationTrail(visitId);
    return {
        visit: toPublicVisit(visit),
        points: rows.map(toPublicLocation),
    };
}

async function endClientVisit(clientId, employeeId, employee, visitProof) {
    assertVisitEmployee(employee, employeeId);
    await getClientById(clientId, employee);

    const openVisit = await clientModel.findOpenVisit(employeeId, clientId);
    if (!openVisit) {
        throw httpError('No active visit found for this client.', 404);
    }

    await clientModel.endVisit({
        employeeId,
        clientId,
        visitProof,
    });

    return toPublicVisit(await clientModel.findVisitById(openVisit.visit_id));
}

module.exports = {
    getDashboard,
    listClients,
    listAdminClients,
    getAdminClient,
    createClient,
    updateClient,
    getClientById,
    startClientVisit,
    endClientVisit,
    listOpenVisits,
    recordVisitLocation,
    listLiveLocations,
    listVisitTrail,
};
