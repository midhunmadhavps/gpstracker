const XLSX = require('xlsx');
const clientModel = require('../clients/client.model');
const bulkModel = require('./clientBulkUpload.model');
const { validateClientPayload } = require('../clients/client.validation');

const TEMPLATE_HEADERS = [
    'client_name',
    'email',
    'phone',
    'company_name',
    'address',
    'location_link',
];

const HEADER_ALIASES = {
    client_name: ['client_name', 'client name', 'name'],
    email: ['email', 'mail id', 'mail_id', 'mail'],
    phone: ['phone', 'number', 'phone number'],
    company_name: ['company_name', 'company name', 'company'],
    address: ['address'],
    location_link: ['location_link', 'location link', 'location'],
};

function httpError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function normalizeHeader(value) {
    return String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function cellValue(value) {
    if (value === undefined || value === null) {
        return '';
    }
    return String(value).trim();
}

function repeatKey(row) {
    return [
        cellValue(row.clientName).toLowerCase(),
        cellValue(row.email).toLowerCase(),
        cellValue(row.phone),
    ].join('|');
}

function mapRow(rawRow) {
    const normalized = {};
    Object.entries(rawRow || {}).forEach(([key, value]) => {
        normalized[normalizeHeader(key)] = cellValue(value);
    });

    const read = (field) => {
        const alias = HEADER_ALIASES[field].find((name) => normalized[name] !== undefined);
        return alias ? normalized[alias] : '';
    };

    return {
        clientName: read('client_name'),
        email: read('email').toLowerCase(),
        phone: read('phone'),
        companyName: read('company_name'),
        address: read('address'),
        locationLink: read('location_link'),
    };
}

function isEmptyRow(row) {
    return !row.clientName && !row.email && !row.phone && !row.companyName && !row.address && !row.locationLink;
}

function buildTemplateWorkbook() {
    const rows = [
        TEMPLATE_HEADERS,
        ['Harbor Maps Client', 'harbor.maps@example.com', '+91 98765 51001', 'Harbor Maps', 'Kochi, Kerala', 'https://maps.google.com/?q=9.9816,76.2750'],
        ['Cedar Foods Client', 'cedar.foods.bulk@example.com', '+91 98765 51002', 'Cedar Foods', 'Kozhikode, Kerala', 'https://maps.google.com/?q=11.2588,75.7804'],
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Clients');
    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
}

function parseExcelBuffer(buffer) {
    let workbook;
    try {
        workbook = XLSX.read(buffer, { type: 'buffer' });
    } catch (_error) {
        throw httpError('Unable to read the Excel file.', 400);
    }

    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
        throw httpError('The Excel file has no sheet.', 400);
    }

    const rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: '' });
    if (!rawRows.length) {
        throw httpError('The Excel file has no client rows.', 400);
    }

    return rawRows.map(mapRow).filter((row) => !isEmptyRow(row));
}

async function classifyRows(rows) {
    const seen = new Set();
    const clients = [];
    const duplicates = [];
    let skippedRepeats = 0;

    for (const row of rows) {
        const key = repeatKey(row);
        if (seen.has(key)) {
            skippedRepeats += 1;
            continue;
        }
        seen.add(key);

        const validation = validateClientPayload(row);
        const listed = {
            ...row,
            isValid: validation.isValid,
            errors: validation.errors,
            isDuplicate: false,
        };

        const existingMatch = await bulkModel.findDuplicateClient(row);
        const existingEmail = row.email ? await bulkModel.findClientByEmail(row.email) : null;
        if (existingMatch || existingEmail) {
            listed.isDuplicate = true;
            duplicates.push({
                ...listed,
                reason: existingMatch
                    ? 'Duplicate name, mail ID, and number.'
                    : 'Mail ID already exists.',
            });
        }

        clients.push(listed);
    }

    return {
        clients,
        duplicates,
        skippedRepeats,
        total: clients.length,
    };
}

async function previewClientExcel(file) {
    if (!file?.buffer) {
        throw httpError('Upload an Excel file.', 400);
    }

    return classifyRows(parseExcelBuffer(file.buffer));
}

async function saveClientExcel(rows = []) {
    if (!Array.isArray(rows) || !rows.length) {
        throw httpError('No clients to save.', 400);
    }

    const classified = await classifyRows(rows.map((row) => ({
        clientName: cellValue(row.clientName),
        email: cellValue(row.email).toLowerCase(),
        phone: cellValue(row.phone),
        companyName: cellValue(row.companyName),
        address: cellValue(row.address),
        locationLink: cellValue(row.locationLink),
    })));

    const created = [];
    for (const row of classified.clients) {
        if (!row.isValid || row.isDuplicate) {
            continue;
        }

        const clientId = await clientModel.createClient({
            clientName: row.clientName,
            email: row.email,
            phone: row.phone,
            companyName: row.companyName,
            address: row.address,
            locationLink: row.locationLink,
        });
        created.push({
            clientId: Number(clientId),
            clientName: row.clientName,
            email: row.email,
        });
    }

    return {
        createdCount: created.length,
        created,
        duplicates: classified.duplicates,
        skippedRepeats: classified.skippedRepeats,
        clients: classified.clients,
    };
}

module.exports = {
    buildTemplateWorkbook,
    previewClientExcel,
    saveClientExcel,
};
