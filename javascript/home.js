// Fills the boxes on the Home page.

const DEVICES_PAGE = 'mainMenuDevice.html';
const favoriteContent = document.querySelector('#favorite-content');
const expiringList = document.querySelector('#expiring-list');
const noExpiring = document.querySelector('#no-expiring');

// A link that opens the Devices page with this device's details showing
function makeDeviceLink(device) {
    const link = makeElement('a', 'device-link', device.name);
    link.href = `${DEVICES_PAGE}?device=${encodeURIComponent(device.id)}`;
    return link;
}

function showCounts(devices) {
    // A device in repair is counted only in the In repair box
    const inRepair = devices.filter((device) => device.inRepair);
    const others = devices.filter((device) => !device.inRepair);
    const outOfDate = others.filter((device) => getWarrantyStatus(device) === 'expired');

    document.querySelector('#active-count').textContent = others.length - outOfDate.length;
    document.querySelector('#repair-count').textContent = inRepair.length;
    document.querySelector('#expired-count').textContent = outOfDate.length;
}

function showFavorite(devices) {
    const device = devices.find((device) => device.favorite);

    if (!device) {
        const text = devices.length
            ? 'No favorite yet. Open a device and turn on Favorite.'
            : 'No devices yet.';
        const link = makeElement('a', 'home-link', devices.length ? 'Choose a device' : 'Add your first device');
        link.href = DEVICES_PAGE;
        favoriteContent.replaceChildren(makeElement('p', '', text), link);
        return;
    }

    const name = makeElement('p', 'favorite-name', '');
    const badges = makeElement('div', 'favorite-badges', '');

    name.append(makeDeviceLink(device));
    badges.append(...makeBadges(device));
    favoriteContent.replaceChildren(
        name,
        badges,
        makeElement('p', '', `Covered until ${formatDate(getWarrantyEnd(device))}`),
        makeElement('p', '', describeDaysLeft(device))
    );
}

function showExpiring(devices) {
    const expiring = devices
        .filter((device) => getWarrantyStatus(device) === 'expiring')
        .sort((a, b) => getDaysLeft(a) - getDaysLeft(b));

    noExpiring.hidden = expiring.length > 0;
    expiringList.replaceChildren(...expiring.map((device) => {
        const item = document.createElement('li');
        item.append(
            makeDeviceLink(device),
            makeElement('span', '', `${describeDaysLeft(device)}, ends ${formatDate(getWarrantyEnd(device))}`)
        );
        return item;
    }));
}

async function showHome() {
    const devices = await getDevices();
    showCounts(devices);
    showFavorite(devices);
    showExpiring(devices);
}

// Searching from Home opens the Devices page with the results
document.querySelector('#search-type').addEventListener('keydown', (e) => {
    const words = e.target.value.trim();

    if (e.key === 'Enter' && words) {
        window.location.href = `${DEVICES_PAGE}?search=${encodeURIComponent(words)}`;
    }
});

if (getCurrentUser()) {
    showHome();
}
