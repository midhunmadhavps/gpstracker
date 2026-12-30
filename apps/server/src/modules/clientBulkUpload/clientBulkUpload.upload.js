const multer = require('multer');

const allowedMimeTypes = new Set([
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/octet-stream',
]);

const excelUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        const name = String(file.originalname || '').toLowerCase();
        if (!name.endsWith('.xlsx') && !name.endsWith('.xls')) {
            callback(new Error('Upload an Excel file (.xlsx or .xls).'));
            return;
        }

        if (file.mimetype && !allowedMimeTypes.has(file.mimetype)) {
            callback(new Error('Upload an Excel file (.xlsx or .xls).'));
            return;
        }

        callback(null, true);
    },
});

function uploadClientExcel(req, res, next) {
    excelUpload.single('file')(req, res, (error) => {
        if (!error) {
            return next();
        }

        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'Excel file must be 5 MB or smaller.'
            : error.message || 'Unable to upload the Excel file.';

        return res.status(400).json({ message });
    });
}

module.exports = {
    uploadClientExcel,
};
