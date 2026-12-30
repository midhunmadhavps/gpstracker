const clientBulkUploadService = require('./clientBulkUpload.service');

function sendError(res, error, next) {
    if (error.statusCode) {
        return res.status(error.statusCode).json({ message: error.message });
    }
    return next(error);
}

async function downloadTemplate(req, res, next) {
    try {
        const buffer = clientBulkUploadService.buildTemplateWorkbook();
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename="client-bulk-upload-template.xlsx"');
        return res.status(200).send(buffer);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function previewClients(req, res, next) {
    try {
        const data = await clientBulkUploadService.previewClientExcel(req.file);
        return res.status(200).json(data);
    } catch (error) {
        return sendError(res, error, next);
    }
}

async function saveClients(req, res, next) {
    try {
        const data = await clientBulkUploadService.saveClientExcel(req.body?.clients);
        return res.status(200).json({
            message: `${data.createdCount} client${data.createdCount === 1 ? '' : 's'} created.`,
            ...data,
        });
    } catch (error) {
        return sendError(res, error, next);
    }
}

module.exports = {
    downloadTemplate,
    previewClients,
    saveClients,
};
