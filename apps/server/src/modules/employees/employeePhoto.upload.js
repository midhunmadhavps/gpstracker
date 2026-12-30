const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadDirectory = path.resolve(__dirname, '../../../uploads/employee-photos');
const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, callback) => {
        callback(null, uploadDirectory);
    },
    filename: (_req, file, callback) => {
        const extension = {
            'image/jpeg': '.jpg',
            'image/png': '.png',
            'image/webp': '.webp',
        }[file.mimetype] || '.jpg';
        callback(null, `employee-${Date.now()}${extension}`);
    },
});

const employeePhotoUpload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, callback) => {
        if (!allowedMimeTypes.has(file.mimetype)) {
            callback(new Error('Employee photo must be a JPG, PNG, or WEBP image.'));
            return;
        }

        callback(null, true);
    },
});

function uploadEmployeePhoto(req, res, next) {
    employeePhotoUpload.single('photo')(req, res, (error) => {
        if (!error) {
            return next();
        }

        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'Employee photo must be 5 MB or smaller.'
            : error.message || 'Unable to upload employee photo.';

        return res.status(400).json({ message });
    });
}

function toEmployeePhotoPath(file) {
    return `/uploads/employee-photos/${file.filename}`;
}

module.exports = {
    uploadDirectory,
    uploadEmployeePhoto,
    toEmployeePhotoPath,
};
