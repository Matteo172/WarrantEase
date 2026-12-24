// Shared by the Home and Devices pages: small pieces used to show a device.

const DEVICES_PAGE = 'mainMenuDevice.html';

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

// Line drawings for each category, on a 24 by 24 grid
const DRAWINGS = {
    'Laptop': 'M5 5h14a1 1 0 0 1 1 1v10H4V6a1 1 0 0 1 1-1z M2 16h20l-1 2.500a1 1 0 0 1-1 .5H4a1 1 0 0 1-1-.5z M10 16.500h4',
    'Cellphone': 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z M10.500 4.500h3 M10 19.500h4',
    'Tablet': 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z M10.500 18.500h3',
    'Computer parts': 'M6 6h12v12H6z M9.500 9.500h5v5h-5z M9 3v3 M12 3v3 M15 3v3 M9 18v3 M12 18v3 M15 18v3 M3 9h3 M3 12h3 M3 15h3 M18 9h3 M18 12h3 M18 15h3',
    'Audio': 'M4 15v-3a8 8 0 0 1 16 0v3 M4 14h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z M20 14h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1z',
    'Wearable': 'M9 6h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3z M8.500 6l.5-4h6l.5 4 M8.500 18l.5 4h6l.5-4 M12 9.500V12l1.500 1.500',
    'Gaming': 'M7 7h10a5 5 0 0 1 4.800 4l.7 4.200a2.300 2.300 0 0 1-4 1.900L16 14.500H8l-2.500 2.600a2.300 2.300 0 0 1-4-1.900L2.200 11A5 5 0 0 1 7 7z M7.500 9.200v3 M6 10.700h3 M15.500 11.700h.01 M17.500 9.700h.01',
    'Other': 'M12 2.500l8.500 4.700v9.600L12 21.500l-8.500-4.700V7.200z M3.500 7.200L12 12l8.500-4.800 M12 12v9.500'
};

function makeDrawing(device) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    path.setAttribute('d', DRAWINGS[device.category] || DRAWINGS.Other);
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'device-drawing');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(path);
    return svg;
}

// A link that opens the Devices page with this device's details showing
function makeDeviceLink(device, className, text) {
    const link = makeElement('a', className, text);
    link.href = `${DEVICES_PAGE}?device=${encodeURIComponent(device.id)}`;
    return link;
}

// One warranty that ends soon or has ended, used on Home and Notifications
function makeNotificationRow(device) {
    const item = document.createElement('li');
    const link = makeDeviceLink(device, 'expiring-row', '');
    const daysLeft = getDaysLeft(device);
    const days = Math.abs(daysLeft);
    const hasEnded = daysLeft < 0;
    const countdown = makeElement('span', 'countdown', '');
    const text = makeElement('span', 'expiring-text', '');

    countdown.append(
        makeElement('strong', '', days),
        makeElement('span', '', days === 1 ? 'day' : 'days')
    );
    text.append(
        makeElement('span', 'expiring-name', device.name),
        makeElement('span', '', `${hasEnded ? 'Ended' : 'Ends'} ${formatDate(getWarrantyEnd(device))}`)
    );
    link.classList.toggle('ended', hasEnded);
    link.append(countdown, text);
    item.append(link);
    return item;
}
