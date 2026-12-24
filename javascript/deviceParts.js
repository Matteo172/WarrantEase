// Shared by the Home and Devices pages: small pieces used to show a device.

const STATUS_LABELS = {
    active: 'Active',
    expiring: 'Expiring soon',
    expired: 'Out of date'
};

const SERVICE_LABELS = {
    repair: 'Repair',
    replacement: 'Replacement',
    cleaning: 'Cleaning'
};

// Makes an element with a class and text. textContent keeps user text safe.
function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function makeBadges(device) {
    const warrantyStatus = getWarrantyStatus(device);
    const badges = [makeElement('span', `badge ${warrantyStatus}`, STATUS_LABELS[warrantyStatus])];

    if (device.inRepair) {
        badges.push(makeElement('span', 'badge repair', 'In repair'));
    }

    return badges;
}

// Turns [label, value] pairs into list rows and skips empty values
function makeRows(rows) {
    return rows
        .filter(([label, value]) => value)
        .flatMap(([label, value]) => [makeElement('dt', '', label), makeElement('dd', '', value)]);
}

function getServiceNames(device) {
    return device.services.map((service) => SERVICE_LABELS[service]).join(', ');
}

// Each device is in one group only: in repair comes first, then active or out of date
function getStatusGroup(device) {
    if (device.inRepair) {
        return 'repair';
    }
    return getWarrantyStatus(device) === 'expired' ? 'expired' : 'active';
}

function getMainRows(device) {
    return [
        ['Category', device.category],
        ['Brand or model', device.model],
        ['Store', device.store],
        ['Purchased', formatDate(parseDate(device.purchaseDate))],
        ['Covered until', formatDate(getWarrantyEnd(device))],
        ['Covers', getServiceNames(device)]
    ];
}
