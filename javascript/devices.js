const deviceList = document.querySelector('#device-list');
const deviceCount = document.querySelector('#device-count');
const emptyMessage = document.querySelector('#empty-message');
const devicesActions = document.querySelector('#devices-actions');
const addTileItem = document.querySelector('#add-tile-item');
const addTileText = document.querySelector('#add-tile-text');
const categoryFilter = document.querySelector('#category-filter');
const deviceDialog = document.querySelector('#device-dialog');
const deviceForm = document.querySelector('#device-form');
const saveMessage = document.querySelector('#save-message');
const saveButton = document.querySelector('#save-device');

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


/* Device list */

// Makes an element with a class and text. textContent keeps user text safe.
function makeElement(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = text;
    return element;
}

function makeCard(device) {
    const warrantyStatus = getWarrantyStatus(device);
    const card = makeElement('li', 'device-card', '');

    const heading = makeElement('div', 'device-heading', '');
    heading.append(
        makeElement('h2', 'device-name', device.name),
        makeElement('span', `badge ${warrantyStatus}`, STATUS_LABELS[warrantyStatus])
    );

    if (device.inRepair) {
        heading.append(makeElement('span', 'badge repair', 'In repair'));
    }

    const details = makeElement('dl', 'device-details', '');
    const rows = [
        ['Category', device.category],
        ['Brand or model', device.model],
        ['Store', device.store],
        ['Purchased', formatDate(parseDate(device.purchaseDate))],
        ['Covered until', formatDate(getWarrantyEnd(device))],
        ['Covers', device.services.map((service) => SERVICE_LABELS[service]).join(', ')]
    ];

    rows.forEach(([label, value]) => {
        if (value) {
            details.append(makeElement('dt', '', label), makeElement('dd', '', value));
        }
    });

    card.append(heading, details, makeElement('p', 'days-left', describeDaysLeft(device)));
    return card;
}

async function showDevices() {
    const allDevices = await getDevices();
    const category = categoryFilter.value;
    const shown = allDevices.filter((device) => !category || device.category === category);

    const hasDevices = allDevices.length > 0;

    // The plus button always stays at the end of the list
    deviceList.replaceChildren(...shown.map(makeCard), addTileItem);
    deviceCount.textContent = shown.length === 1 ? '1 device' : `${shown.length} devices`;

    // With no devices, the plus button fills the whole box and the top buttons are hidden
    deviceList.classList.toggle('no-devices', !hasDevices);
    addTileText.textContent = hasDevices ? 'Add device' : 'Add your first device';
    devicesActions.hidden = !hasDevices;

    emptyMessage.hidden = !hasDevices || shown.length > 0;
}

categoryFilter.addEventListener('change', () => {
    saveMessage.textContent = '';
    showDevices();
});


/* Add device form */

const today = toDateText(new Date());

// Each check returns an error message, or an empty string when the answer is fine
const checks = {
    name: (value) => value ? '' : 'Enter the device name.',
    category: (value) => value ? '' : 'Choose a category.',
    store: (value) => value ? '' : 'Enter the store name.',
    purchaseDate: (value) => {
        if (!value) {
            return 'Enter the purchase date.';
        }
        return value > toDateText(new Date()) ? 'The purchase date cannot be in the future.' : '';
    },
    warrantyMonths: (value) => {
        const months = Number(value);
        return Number.isInteger(months) && months >= 1 && months <= 120
            ? ''
            : 'Enter a whole number from 1 to 120.';
    }
};

function setError(fieldName, message) {
    document.querySelector(`#${fieldName}-error`).textContent = message;

    const field = deviceForm.elements[fieldName];
    if (field instanceof HTMLElement) {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
}

// Shows every error and returns true when the form is ready to save
function checkForm(answers) {
    let firstProblem = null;

    Object.keys(checks).forEach((fieldName) => {
        const message = checks[fieldName](answers[fieldName]);
        setError(fieldName, message);

        if (message && !firstProblem) {
            firstProblem = deviceForm.elements[fieldName];
        }
    });

    const servicesMessage = answers.services.length ? '' : 'Choose at least one service.';
    setError('services', servicesMessage);

    if (servicesMessage && !firstProblem) {
        firstProblem = deviceForm.querySelector('[name="services"]');
    }

    if (firstProblem) {
        firstProblem.focus();
    }

    return !firstProblem;
}

function readForm() {
    const data = new FormData(deviceForm);
    const text = (fieldName) => data.get(fieldName).trim();

    return {
        name: text('name'),
        category: text('category'),
        model: text('model'),
        store: text('store'),
        purchaseDate: text('purchaseDate'),
        warrantyMonths: text('warrantyMonths'),
        services: data.getAll('services'),
        serialNumber: text('serialNumber'),
        notes: text('notes')
    };
}

function openDeviceForm() {
    deviceForm.reset();
    Object.keys(checks).concat('services').forEach((fieldName) => setError(fieldName, ''));
    deviceForm.elements.purchaseDate.max = today;
    saveMessage.textContent = '';
    deviceDialog.showModal();
}

document.querySelector('#add-device').addEventListener('click', openDeviceForm);
document.querySelector('#add-tile').addEventListener('click', openDeviceForm);

document.querySelector('#cancel-device').addEventListener('click', () => {
    deviceDialog.close();
});

deviceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = readForm();

    if (!checkForm(answers)) {
        return;
    }

    saveButton.disabled = true;

    try {
        await addDevice({ ...answers, warrantyMonths: Number(answers.warrantyMonths) });

        // Show all devices if the filter would hide the new one
        if (categoryFilter.value !== answers.category) {
            categoryFilter.value = '';
        }

        await showDevices();
        deviceDialog.close();
        saveMessage.textContent = `${answers.name} was added.`;
    } catch (error) {
        document.querySelector('#services-error').textContent = 'The device could not be saved. Your browser storage may be full.';
    } finally {
        saveButton.disabled = false;
    }
});

showDevices();
