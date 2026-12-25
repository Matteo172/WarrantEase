// The QR code and number on a store's receipt.
// The QR code holds all the details, so it can be read without looking anything up online.

const QR_START = 'WARRANTEASE1:'; // tells our codes apart from other QR codes

// The order of the details inside the QR code. Do not change it, or printed receipts stop working.
const QR_FIELDS = ['code', 'name', 'category', 'model', 'serialNumber', 'store', 'purchaseDate', 'warrantyMonths', 'services'];

function makeQrText(receipt) {
    return QR_START + JSON.stringify(QR_FIELDS.map((field) => receipt[field]));
}

// Turns the text of a scanned QR code back into a receipt, or returns null.
// Anyone can make a QR code, so every detail is checked first.
function readQrText(text) {
    if (!text.startsWith(QR_START)) {
        return null;
    }

    let values;

    try {
        values = JSON.parse(text.slice(QR_START.length));
    } catch (error) {
        return null;
    }

    if (!Array.isArray(values) || values.length !== QR_FIELDS.length) {
        return null;
    }

    const receipt = Object.fromEntries(QR_FIELDS.map((field, index) => [field, values[index]]));
    const { warrantyMonths, services, ...texts } = receipt;

    const isValid = Object.values(texts).every((value) => typeof value === 'string' && value.length <= 80)
        && /^\d{8}$/.test(receipt.code)
        && /^\d{4}-\d{2}-\d{2}$/.test(receipt.purchaseDate)
        && toDateText(parseDate(receipt.purchaseDate)) === receipt.purchaseDate // no dates like Feb 31
        && typeof warrantyMonths === 'number'
        && Object.hasOwn(DRAWINGS, receipt.category)
        && Array.isArray(services)
        && services.length > 0
        && services.every((service) => typeof service === 'string' && Object.hasOwn(SERVICE_LABELS, service))
        && Object.keys(checks).every((field) => !checks[field](receipt[field]));

    return isValid ? receipt : null;
}

// Draws the QR code as an SVG, so it stays sharp when printed
function makeQrCode(receipt) {
    qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']; // for letters like ñ

    const code = qrcode(0, 'M'); // 0 picks the smallest size that fits
    code.addData(makeQrText(receipt));
    code.make();

    const size = code.getModuleCount();
    const edge = 4; // scanners need this empty space around the code
    let squares = '';

    for (let row = 0; row < size; row++) {
        for (let column = 0; column < size; column++) {
            if (code.isDark(row, column)) {
                squares += `M${column + edge} ${row + edge}h1v1h-1z`;
            }
        }
    }

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    path.setAttribute('d', squares);
    svg.setAttribute('viewBox', `0 0 ${size + edge * 2} ${size + edge * 2}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'QR code for this receipt');
    svg.append(path);
    return svg;
}

// "48217093" -> "4821 7093"
function formatReceiptCode(code) {
    return `${code.slice(0, 4)} ${code.slice(4)}`;
}
