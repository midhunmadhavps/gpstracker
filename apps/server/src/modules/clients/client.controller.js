const clientService = require('./client.service');
const { validateClientId, validateEmployeeId, validateListQuery, validateVisitLocation, validateVisitProof } = require('./client.validation');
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

        const client = await clientService.getClientById(validation.value, req.employee);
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

module.exports = {
    getDashboard,
    listClients,
    getClient,
    startVisit,
    endVisit,
};
