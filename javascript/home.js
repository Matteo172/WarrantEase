// Fills the boxes on the Home page.

const DEVICES_PAGE = 'mainMenuDevice.html';
const TIMELINE_ROWS = 5;
const DAYS_IN_YEAR = 365;

const favoriteBox = document.querySelector('#favorite-device');
const favoriteContent = document.querySelector('#favorite-content');
const timeline = document.querySelector('#timeline');
const timelineAxis = document.querySelector('#timeline-axis');
const timelineNote = document.querySelector('#timeline-note');
const expiringList = document.querySelector('#expiring-list');
const noExpiring = document.querySelector('#no-expiring');

// A link that opens the Devices page with this device's details showing
function makeDeviceLink(device, className, text) {
    const link = makeElement('a', className, text);
    link.href = `${DEVICES_PAGE}?device=${encodeURIComponent(device.id)}`;
    return link;
}

function byEndDate(a, b) {
    return getDaysLeft(a) - getDaysLeft(b);
}

// "Phone", "Phone and Tablet" or "Phone and 3 more"
function listNames(devices) {
    if (devices.length <= 2) {
        return devices.map((device) => device.name).join(' and ');
    }
    return `${devices[0].name} and ${devices.length - 1} more`;
}


/* Sentence under the welcome message */

function showSummary(devices) {
    const summary = document.querySelector('#welcome-summary');
    const covered = devices.filter((device) => getDaysLeft(device) >= 0).sort(byEndDate);

    if (devices.length === 0) {
        summary.textContent = 'Add a device to start tracking its warranty.';
        return;
    }

    const verb = devices.length === 1 ? 'device is' : 'devices are';
    let text = `${covered.length} of ${devices.length} ${verb} covered.`;

    if (covered.length > 0) {
        text += ` ${covered[0].name} ends first, on ${formatDate(getWarrantyEnd(covered[0]))}.`;
    }

    summary.textContent = text;
}


/* Active, In repair and Out of date */

function showCounts(devices) {
    const groups = { active: [], repair: [], expired: [] };
    devices.forEach((device) => groups[getStatusGroup(device)].push(device));

    const endingSoon = groups.active.filter((device) => getWarrantyStatus(device) === 'expiring');
    const notes = {
        active: endingSoon.length ? `${endingSoon.length} ending soon` : 'None ending soon',
        repair: listNames(groups.repair) || 'Nothing in repair',
        expired: listNames(groups.expired) || 'Nothing out of date'
    };

    Object.keys(groups).forEach((group) => {
        document.querySelector(`#${group}-count`).textContent = groups[group].length;
        document.querySelector(`#${group}-note`).textContent = notes[group];
    });
}


/* Favorite device, shown as a warranty card */

function showNoFavorite(hasDevices) {
    const link = makeElement('a', 'home-button', hasDevices ? 'Choose a device' : 'Add device');
    link.href = hasDevices ? DEVICES_PAGE : `${DEVICES_PAGE}?add=1`;

    favoriteBox.classList.remove('warranty-card');
    favoriteContent.replaceChildren(
        makeElement('p', '', hasDevices
            ? 'Open a device and turn on Favorite to keep its warranty card here.'
            : 'Your favorite device’s warranty card will show here.'),
        link
    );
}

function showFavorite(devices) {
    const device = devices.find((device) => device.favorite);

    if (!device) {
        showNoFavorite(devices.length > 0);
        return;
    }

    const start = parseDate(device.purchaseDate);
    const end = getWarrantyEnd(device);
    const daysLeft = getDaysLeft(device);
    const totalDays = Math.max(1, Math.round((end - start) / (1000 * 60 * 60 * 24)));
    const percentLeft = Math.min(100, Math.max(0, daysLeft / totalDays * 100));

    // Left side: what the device is and how much coverage is left
    const main = makeElement('div', 'card-main', '');
    const name = makeElement('p', 'card-name', '');
    const badges = makeElement('div', 'card-badges', '');
    const bar = makeElement('div', 'coverage-bar', '');
    const fill = makeElement('span', 'coverage-fill', '');
    const dates = makeElement('div', 'card-dates', '');

    name.append(makeDeviceLink(device, 'card-link', device.name));
    badges.append(...makeBadges(device));
    fill.style.width = `${percentLeft}%`;
    bar.append(fill);
    dates.append(
        makeElement('span', '', `Bought ${formatDate(start)}`),
        makeElement('span', '', `${daysLeft < 0 ? 'Ended' : 'Ends'} ${formatDate(end)}`)
    );
    main.append(name, makeElement('p', 'card-model', device.model || device.category), badges, bar, dates);

    // Right side: the stub with the days left
    const stub = makeElement('div', 'card-stub', '');
    const days = Math.abs(daysLeft);
    const word = days === 1 ? 'day' : 'days';
    stub.append(
        makeElement('span', 'stub-number', days),
        makeElement('span', '', daysLeft < 0 ? `${word} since it ended` : `${word} left`),
        makeElement('span', 'stub-services', `Covers ${getServiceNames(device).toLowerCase()}`)
    );

    favoriteBox.classList.add('warranty-card');
    favoriteContent.replaceChildren(main, stub);
}


/* Coverage timeline: one bar per device, from today to its last covered day */

function showTimeline(devices) {
    const covered = devices.filter((device) => getDaysLeft(device) >= 0).sort(byEndDate);
    const shown = covered.slice(0, TIMELINE_ROWS);
    const hidden = covered.length - shown.length;

    timelineAxis.hidden = shown.length === 0;
    timelineNote.textContent = shown.length === 0
        ? 'Devices with an active warranty will show here.'
        : hidden > 0 ? `${hidden} more with later end dates` : '';

    if (shown.length === 0) {
        timeline.replaceChildren();
        return;
    }

    // The scale is at least one year, and grows in full years
    const longest = getDaysLeft(shown[shown.length - 1]);
    const years = Math.max(1, Math.ceil(longest / DAYS_IN_YEAR));
    const scale = years * DAYS_IN_YEAR;

    timeline.replaceChildren(...shown.map((device) => {
        const item = document.createElement('li');
        const link = makeDeviceLink(device, 'timeline-row', '');
        const track = makeElement('span', 'timeline-track', '');
        const bar = makeElement('span', `timeline-bar ${getWarrantyStatus(device)}`, '');

        bar.style.width = `${getDaysLeft(device) / scale * 100}%`;
        track.append(bar);
        link.title = `${device.name}: ends ${formatDate(getWarrantyEnd(device))}`;
        link.append(
            makeElement('span', 'timeline-name', device.name),
            track,
            makeElement('span', 'timeline-days', describeDaysLeft(device))
        );
        item.append(link);
        return item;
    }));

    document.querySelector('#axis-end').textContent = years === 1 ? 'In 1 year' : `In ${years} years`;
}


/* Notifications */

function showExpiring(devices) {
    const expiring = devices
        .filter((device) => getWarrantyStatus(device) === 'expiring')
        .sort(byEndDate);

    noExpiring.hidden = expiring.length > 0;
    expiringList.replaceChildren(...expiring.map((device) => {
        const item = document.createElement('li');
        const link = makeDeviceLink(device, 'expiring-row', '');
        const daysLeft = getDaysLeft(device);
        const countdown = makeElement('span', 'countdown', '');
        const text = makeElement('span', 'expiring-text', '');

        countdown.append(
            makeElement('strong', '', daysLeft),
            makeElement('span', '', daysLeft === 1 ? 'day' : 'days')
        );
        text.append(
            makeElement('span', 'expiring-name', device.name),
            makeElement('span', '', `Ends ${formatDate(getWarrantyEnd(device))}`)
        );
        link.append(countdown, text);
        item.append(link);
        return item;
    }));
}


/* Start the page */

async function showHome() {
    const devices = await getDevices();
    showSummary(devices);
    showCounts(devices);
    showFavorite(devices);
    showTimeline(devices);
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
