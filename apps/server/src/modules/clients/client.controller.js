const clientService = require('./client.service');
const { validateClientId, validateEmployeeId, validateListQuery, validateVisitId, validateVisitLocation, validateLocationPoint, validateVisitProof, validateClientPayload, validateClientUpdatePayload } = require('./client.validation');
const { toVisitProofPath } = require('./visitProof.upload');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    return next(error);
}

async function getDashboard(req, res, next) {
    try {
        const dashboard = await clientService.getDashboard(req.employee);
        return res.status(200).json({ dashboard });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listClients(req, res, next) {
    try {
        const validation = validateListQuery(req.query);

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        if (req.clientApp === 'web') {
            const data = await clientService.listAdminClients({
                page: req.query.page,
                pageSize: req.query.pageSize,
                search: validation.value.search,
                employee: req.employee,
            });
            return res.status(200).json(data);
        }

        const data = await clientService.listClients(validation.value, req.employee);
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function getClient(req, res, next) {
    try {
        const validation = validateClientId(req.params.clientId);

        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const client = req.clientApp === 'web'
            ? await clientService.getAdminClient(validation.value, req.employee)
            : await clientService.getClientById(validation.value, req.employee);
        return res.status(200).json({ client });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function startVisit(req, res, next) {
    try {
        const clientValidation = validateClientId(req.params.clientId);
        const employeeValidation = validateEmployeeId(req.body?.employeeId);
        const locationValidation = validateVisitLocation(req.body);

        if (!clientValidation.isValid || !employeeValidation.isValid || !locationValidation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: {
                    ...clientValidation.errors,
                    ...employeeValidation.errors,
                    ...locationValidation.errors,
                },
            });
        }

        const visit = await clientService.startClientVisit(
            clientValidation.value,
            employeeValidation.value,
            req.employee,
            locationValidation.value
        );
        return res.status(201).json({
            message: 'Visit started.',
            visit,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function endVisit(req, res, next) {
    try {
        const clientValidation = validateClientId(req.params.clientId);
        const employeeValidation = validateEmployeeId(req.body?.employeeId);
        const proofValidation = validateVisitProof(req.file);

        if (!clientValidation.isValid || !employeeValidation.isValid || !proofValidation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: {
                    ...clientValidation.errors,
                    ...employeeValidation.errors,
                    ...proofValidation.errors,
                },
            });
        }

        const visit = await clientService.endClientVisit(
            clientValidation.value,
            employeeValidation.value,
            req.employee,
            toVisitProofPath(proofValidation.value)
        );
        return res.status(200).json({
            message: 'Visit ended.',
            visit,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listOpenVisits(req, res, next) {
    try {
        const visits = await clientService.listOpenVisits(req.employee);
        return res.status(200).json({ visits });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function recordVisitLocation(req, res, next) {
    try {
        const visitValidation = validateVisitId(req.params.visitId);
        const locationValidation = validateLocationPoint(req.body);

        if (!visitValidation.isValid || !locationValidation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: {
                    ...visitValidation.errors,
                    ...locationValidation.errors,
                },
            });
        }

        const visit = await clientService.recordVisitLocation(
            visitValidation.value,
            req.employee,
            locationValidation.value
        );
        return res.status(201).json({
            message: 'Location saved.',
            visit,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listLiveLocations(req, res, next) {
    try {
        const locations = await clientService.listLiveLocations(req.employee);
        return res.status(200).json({ locations });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function listVisitTrail(req, res, next) {
    try {
        const visitValidation = validateVisitId(req.params.visitId);

        if (!visitValidation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: visitValidation.errors,
            });
        }

        const trail = await clientService.listVisitTrail(visitValidation.value, req.employee);
        return res.status(200).json(trail);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function createClient(req, res, next) {
    try {
        const validation = validateClientPayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await clientService.createClient(validation.value);
        return res.status(201).json({
            message: 'Client created.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function updateClient(req, res, next) {
    try {
        const clientValidation = validateClientId(req.params.clientId);
        if (!clientValidation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: clientValidation.errors,
            });
        }

        const validation = validateClientUpdatePayload(req.body);
        if (!validation.isValid) {
            return res.status(400).json({
                message: 'Validation failed.',
                errors: validation.errors,
            });
        }

        const data = await clientService.updateClient(clientValidation.value, validation.value);
        return res.status(200).json({
            message: 'Client updated.',
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    getDashboard,
    listClients,
    getClient,
    createClient,
    updateClient,
    startVisit,
    endVisit,
    listOpenVisits,
    recordVisitLocation,
    listLiveLocations,
    listVisitTrail,
};
