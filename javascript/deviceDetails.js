// The device details popup: view, In repair switch, edit and delete.

const detailsDialog = document.querySelector('#details-dialog');
const detailsList = document.querySelector('#details-list');
const detailsReceipt = document.querySelector('#details-receipt');
const repairSwitch = document.querySelector('#repair-switch');
const favoriteSwitch = document.querySelector('#favorite-switch');
const detailsError = document.querySelector('#details-error');
const detailsSaved = document.querySelector('#details-saved');
const messageStore = document.querySelector('#message-store');
const deleteDialog = document.querySelector('#delete-dialog');
const deleteError = document.querySelector('#delete-error');

let openedDevice = null;

function fillDetails() {
    const device = openedDevice;
    const months = device.warrantyMonths;

    document.querySelector('#details-title').textContent = device.name;
    document.querySelector('#details-badges').replaceChildren(...makeBadges(device));
    detailsList.replaceChildren(...makeRows([
        ...getMainRows(device),
        ['Warranty length', months === 1 ? '1 month' : `${months} months`],
        ['Time left', describeDaysLeft(device)],
        ['Serial number', device.serialNumber],
        ['Receipt number', device.receiptCode && formatReceiptCode(device.receiptCode)],
        ['Notes', device.notes]
    ]));
    repairSwitch.setAttribute('aria-checked', device.inRepair);
    favoriteSwitch.setAttribute('aria-checked', Boolean(device.favorite));
}

async function openDetails(device) {
    openedDevice = device;
    detailsError.textContent = '';
    detailsSaved.textContent = '';
    saveMessage.textContent = '';
    detailsReceipt.replaceChildren();
    fillDetails();
    messageStore.hidden = true;
    detailsDialog.showModal();

    try {
        // Only gadgets saved from a store's receipt have a store to message
        const storeReceipt = device.receiptCode && await findStoreReceipt(device.receiptCode);

        if (storeReceipt && openedDevice.id === device.id) {
            messageStore.textContent = `Message ${storeReceipt.store}`;
            messageStore.hidden = false;
        }

        const receipt = await getReceipt(device.id);

        // Stops if another device was opened while the photo was loading
        if (openedDevice.id !== device.id) {
            return;
        }

        if (receipt) {
            const image = document.createElement('img');
            image.src = receipt;
            image.alt = `Receipt for ${device.name}`;
            detailsReceipt.replaceChildren(image);
        } else {
            detailsReceipt.textContent = 'No receipt photo. You can add one with Edit.';
        }
    } catch (error) {
        detailsReceipt.textContent = 'The receipt photo could not be loaded.';
    }
}

// Saves a switch change, then updates the popup and the list behind it
async function saveSwitch(save) {
    detailsError.textContent = '';

    try {
        openedDevice = await save(openedDevice);
        fillDetails();
        await showDevices();
    } catch (error) {
        detailsError.textContent = 'The change could not be saved.';
    }
}

repairSwitch.addEventListener('click', () => {
    saveSwitch((device) => updateDevice(device.id, { inRepair: !device.inRepair }));
});

favoriteSwitch.addEventListener('click', () => {
    saveSwitch((device) => setFavorite(device.id, !device.favorite));
});

messageStore.addEventListener('click', () => {
    window.location.href = `notifications.html?chat=${openedDevice.receiptCode}`;
});

document.querySelector('#close-details').addEventListener('click', () => {
    detailsDialog.close();
});

document.querySelector('#edit-device').addEventListener('click', async () => {
    const device = openedDevice;

    try {
        const receipt = await getReceipt(device.id);
        detailsDialog.close();
        openDeviceForm(device, receipt);
    } catch (error) {
        detailsError.textContent = 'The device could not be opened for editing.';
    }
});

document.querySelector('#delete-device').addEventListener('click', () => {
    deleteError.textContent = '';
    document.querySelector('#delete-title').textContent = `Delete ${openedDevice.name}?`;
    deleteDialog.showModal();
});

document.querySelector('#cancel-delete').addEventListener('click', () => {
    deleteDialog.close();
});

document.querySelector('#confirm-delete').addEventListener('click', async () => {
    try {
        await deleteDevice(openedDevice.id);
        await showDevices();
        deleteDialog.close();
        detailsDialog.close();
        saveMessage.textContent = `${openedDevice.name} was deleted.`;
    } catch (error) {
        deleteError.textContent = 'The device could not be deleted.';
    }
});


/* Start the page */

// Home can open this page with ?search=words, ?status=active, ?device=id,
// ?add=1 or ?add=1&category=Laptop. Notifications can open it with ?receipt=1
async function startPage() {
    const address = new URLSearchParams(window.location.search);
    searchInput.value = address.get('search') || '';

    if (['active', 'repair', 'expired'].includes(address.get('status'))) {
        statusFilter.value = address.get('status');
    }

    await showDevices();

    const device = (await getDevices()).find((device) => device.id === address.get('device'));

    if (device) {
        openDetails(device);
    } else if (address.has('receipt')) {
        openCodeDialog();
    } else if (address.has('add')) {
        openDeviceForm();
        deviceForm.elements.category.value = address.get('category') || '';
    }

    // Cleans the address, so refreshing does not open the popup again
    window.history.replaceState(null, '', window.location.pathname);
}

if (getCurrentUser()) {
    startPage();
}
