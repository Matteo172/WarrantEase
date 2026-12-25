// The QR code and number on a store's receipt.
// The QR code holds all the details, so it can be read without looking anything up online.

const QR_START = 'WARRANTEASE1:'; // tells our codes apart from other QR codes

// The order of the details inside the QR code. Do not change it, or printed receipts stop working.
const QR_FIELDS = ['code', 'name', 'category', 'model', 'serialNumber', 'store', 'purchaseDate', 'warrantyMonths', 'services'];

function makeQrText(receipt) {
    return QR_START + JSON.stringify(QR_FIELDS.map((field) => receipt[field]));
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
