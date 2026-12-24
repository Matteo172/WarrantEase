const deviceList = document.querySelector('#device-list');
const deviceCount = document.querySelector('#device-count');
const emptyMessage = document.querySelector('#empty-message');
const devicesActions = document.querySelector('#devices-actions');
const addTileItem = document.querySelector('#add-tile-item');
const addTileText = document.querySelector('#add-tile-text');
const categoryFilter = document.querySelector('#category-filter');
const statusFilter = document.querySelector('#status-filter');
const deviceDialog = document.querySelector('#device-dialog');
const deviceForm = document.querySelector('#device-form');
const saveMessage = document.querySelector('#save-message');
const saveButton = document.querySelector('#save-device');
const searchInput = document.querySelector('#search-type');


/* Device list */

// The device name is a button that covers the whole card, so clicking anywhere opens it
function makeCard(device) {
    const card = makeElement('li', 'device-card', '');
    const heading = makeElement('div', 'device-heading', '');
    const title = makeElement('h2', 'device-name', '');
    const openButton = makeElement('button', 'open-device', device.name);
    const details = makeElement('dl', 'device-details', '');

    openButton.type = 'button';
    openButton.addEventListener('click', () => openDetails(device));

    title.append(openButton);
    heading.append(title, ...makeBadges(device));
    details.append(...makeRows(getMainRows(device)));
    card.append(heading, details, makeElement('p', 'days-left', describeDaysLeft(device)));
    return card;
}

// Looks for the search words in the name, brand or model, and store
function matchesSearch(device) {
    const text = `${device.name} ${device.model} ${device.store}`.toLowerCase();
    const words = searchInput.value.toLowerCase().split(' ').filter(Boolean);
    return words.every((word) => text.includes(word));
}

function matchesCategory(device) {
    return !categoryFilter.value || device.category === categoryFilter.value;
}

function matchesStatus(device) {
    return !statusFilter.value || getStatusGroup(device) === statusFilter.value;
}

async function showDevices() {
    const allDevices = await getDevices();
    const shown = allDevices.filter((device) => matchesCategory(device) && matchesStatus(device) && matchesSearch(device));
    const hasDevices = allDevices.length > 0;

    // The plus button always stays at the end of the list
    deviceList.replaceChildren(...shown.map(makeCard), addTileItem);
    deviceCount.textContent = shown.length === 1 ? '1 device' : `${shown.length} devices`;

    // With no devices, the plus button fills the whole box and the top buttons are hidden
    deviceList.classList.toggle('no-devices', !hasDevices);
    addTileText.textContent = hasDevices ? 'Add device' : 'Add your first device';
    devicesActions.hidden = !hasDevices;

    emptyMessage.hidden = !hasDevices || shown.length > 0;
    emptyMessage.textContent = searchInput.value.trim()
        ? 'No devices match your search.'
        : 'No devices match these filters.';
}

function updateResults() {
    saveMessage.textContent = '';
    showDevices();
}

categoryFilter.addEventListener('change', updateResults);
statusFilter.addEventListener('change', updateResults);
searchInput.addEventListener('input', updateResults);


/* Add and edit form */

const receiptInput = document.querySelector('#device-receipt');
const receiptPreview = document.querySelector('#receipt-preview');
const receiptImage = document.querySelector('#receipt-image');
const formError = document.querySelector('#form-error');

let editedDevice = null; // null means a new device is being added
let newReceipt; // undefined: not changed, null: removed, text: the new photo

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

function showReceiptPreview(photo) {
    receiptPreview.hidden = !photo;
    receiptImage.src = photo || '';
}

// Opens an empty form, or a filled in form when a device is given
function openDeviceForm(device = null, receipt = null) {
    editedDevice = device;
    newReceipt = undefined;
    deviceForm.reset();
    formError.textContent = '';
    Object.keys(checks).concat('services', 'receipt').forEach((fieldName) => setError(fieldName, ''));
    deviceForm.elements.purchaseDate.max = toDateText(new Date());

    if (device) {
        ['name', 'category', 'model', 'store', 'purchaseDate', 'warrantyMonths', 'serialNumber', 'notes'].forEach((fieldName) => {
            deviceForm.elements[fieldName].value = device[fieldName];
        });
        deviceForm.querySelectorAll('[name="services"]').forEach((box) => {
            box.checked = device.services.includes(box.value);
        });
    }

    showReceiptPreview(receipt);
    document.querySelector('#dialog-title').textContent = device ? 'Edit device' : 'Add device';
    saveButton.textContent = device ? 'Save changes' : 'Save device';
    saveMessage.textContent = '';
    deviceDialog.showModal();
}

document.querySelector('#add-device').addEventListener('click', () => openDeviceForm());
document.querySelector('#add-tile').addEventListener('click', () => openDeviceForm());

receiptInput.addEventListener('change', async () => {
    const file = receiptInput.files[0];

    if (!file) {
        return;
    }

    setError('receipt', '');
    saveButton.disabled = true; // wait until the photo is ready

    try {
        newReceipt = await shrinkPhoto(file);
        showReceiptPreview(newReceipt);
    } catch (error) {
        setError('receipt', error.message);
    } finally {
        receiptInput.value = '';
        saveButton.disabled = false;
    }
});

document.querySelector('#remove-receipt').addEventListener('click', () => {
    newReceipt = null;
    showReceiptPreview(null);
    receiptInput.focus();
});

document.querySelector('#cancel-device').addEventListener('click', () => {
    deviceDialog.close();
});

deviceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const answers = readForm();

    if (!checkForm(answers)) {
        return;
    }

    formError.textContent = '';
    saveButton.disabled = true;

    try {
        const details = { ...answers, warrantyMonths: Number(answers.warrantyMonths) };

        const saved = editedDevice
            ? await updateDevice(editedDevice.id, details, newReceipt)
            : await addDevice(details, newReceipt);

        // Clear the filters or search if they would hide this device
        if (!matchesCategory(saved)) {
            categoryFilter.value = '';
        }
        if (!matchesStatus(saved)) {
            statusFilter.value = '';
        }
        if (!matchesSearch(saved)) {
            searchInput.value = '';
        }

        await showDevices();
        deviceDialog.close();
        saveMessage.textContent = `${answers.name} was ${editedDevice ? 'updated' : 'added'}.`;
    } catch (error) {
        formError.textContent = 'The device could not be saved. Your browser storage may be full.';
    } finally {
        saveButton.disabled = false;
    }
});
