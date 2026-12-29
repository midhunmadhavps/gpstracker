const clientModel = require('./client.model');

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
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
    return Boolean(employee?.isSuperAdmin) || employee?.roleKey === 'ADMIN';
}

function getAssignedEmployeeId(employee) {
    if (canViewAllClients(employee)) {
        return null;
    }

    return employee?.employeeId || null;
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

async function getClientById(clientId, employee) {
    const client = await clientModel.findClientById(clientId, getAssignedEmployeeId(employee));

    if (!client) {
        throw httpError('Client not found.', 404);
    }

    return toPublicClient(client);
}

module.exports = {
    getDashboard,
    listClients,
    getClientById,
};
