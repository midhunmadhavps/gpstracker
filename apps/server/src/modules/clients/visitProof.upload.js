const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDirectory = path.resolve(__dirname, '../../../uploads/visit-proofs');
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, uploadDirectory);
    },
    filename: (req, file, callback) => {
        const extension = {
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/webp': '.webp',
        }[file.mimetype] || '.jpg';
        const employeeId = req.employee?.employeeId || req.body?.employeeId || 'employee';
        const clientId = req.params?.clientId || 'client';
        callback(null, `visit-${employeeId}-${clientId}-${Date.now()}${extension}`);
    },
});

const visitProofUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            callback(new Error('Visit proof must be a JPG, PNG, or WEBP image.'));
            return;
        }

        callback(null, true);
    },
});

function uploadVisitProof(req, res, next) {
    visitProofUpload.single('visitProof')(req, res, (error) => {
        if (!error) {
            return next();
        }

        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'Visit proof image must be 5 MB or smaller.'
            : error.message || 'Unable to upload visit proof.';

        return res.status(400).json({ message });
    });
}

function toVisitProofPath(file) {
    return `/uploads/visit-proofs/${file.filename}`;
}

module.exports = {
    uploadDirectory,
    uploadVisitProof,
    toVisitProofPath,
};
