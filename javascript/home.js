// Fills the boxes on the Home page.

const TIMELINE_ROWS = 4;
const DAYS_IN_YEAR = 365;

const favoriteBox = document.querySelector('#favorite-device');
const favoriteContent = document.querySelector('#favorite-content');
const timeline = document.querySelector('#timeline');
const timelineAxis = document.querySelector('#timeline-axis');
const timelineChart = document.querySelector('#timeline-chart');
const timelineEmpty = document.querySelector('#timeline-empty');
const timelineNote = document.querySelector('#timeline-note');
const expiringList = document.querySelector('#expiring-list');
const noExpiring = document.querySelector('#no-expiring');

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
        const count = document.querySelector(`#${group}-count`);
        count.textContent = groups[group].length;
        count.parentElement.classList.toggle('has-devices', groups[group].length > 0);
        document.querySelector(`#${group}-note`).textContent = notes[group];
    });
}


/* Favorite device, shown as a warranty card */

function showNoFavorite(hasDevices) {
    const link = makeElement('a', 'home-button', hasDevices ? 'Choose a device' : 'Add device');
    link.href = hasDevices ? DEVICES_PAGE : `${DEVICES_PAGE}?add=1`;

    favoriteBox.classList.remove('warranty-card');
    favoriteBox.classList.toggle('first-device', !hasDevices);
    favoriteContent.replaceChildren(
        makeElement('p', '', hasDevices
            ? 'Open a device and turn on Favorite to keep its warranty card here.'
            : 'Add your first device to see its warranty here.'),
        link
    );

    if (!hasDevices) {
        favoriteContent.append(makeDeviceTypes());
    }
}

// Buttons that open the add form with the category already chosen. Only shows on phones.
function makeDeviceTypes() {
    const types = makeElement('div', 'device-types', '');
    types.append(makeElement('h3', '', 'Or start with a type'));

    Object.keys(DRAWINGS).forEach((category) => {
        const link = makeElement('a', '', '');
        link.href = `${DEVICES_PAGE}?add=1&category=${encodeURIComponent(category)}`;
        link.append(makeDrawing({ category }), makeElement('span', '', category));
        types.append(link);
    });

    return types;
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
    main.append(makeDrawing(device), name, makeElement('p', 'card-model', device.model || device.category), badges, bar, dates);

    // Right side: the stub with the days left
    const stub = makeElement('div', 'card-stub', '');
    const days = Math.abs(daysLeft);
    const word = days === 1 ? 'day' : 'days';
    stub.append(
        makeElement('span', 'stub-number', days),
        makeElement('span', '', daysLeft < 0 ? `${word} since it ended` : `${word} left`),
        makeElement('span', 'stub-services', `Covers ${getServiceNames(device).toLowerCase()}`)
    );

    favoriteBox.classList.remove('first-device');
    favoriteBox.classList.add('warranty-card');
    favoriteBox.style.setProperty('--left', `${percentLeft}%`); // for the ring on phones
    favoriteContent.replaceChildren(main, stub);
}


/* Coverage timeline: one bar per device, from today to its last covered day */

// Writes the date under each of the five lines
function showAxis(scale) {
    const labels = [0, 1, 2, 3, 4].map((step) => {
        const date = new Date();
        date.setDate(date.getDate() + Math.round(scale * step / 4));

        const text = date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        const label = makeElement('span', '', step === 0 ? 'Today' : text);
        label.style.left = `${step * 25}%`;
        return label;
    });

    timelineAxis.replaceChildren(...labels);
}

function makeTimelineRow(device, scale) {
    const item = document.createElement('li');
    const link = makeDeviceLink(device, 'timeline-row', '');
    const track = makeElement('span', 'timeline-track', '');
    const bar = makeElement('span', `timeline-bar ${getWarrantyStatus(device)}`, '');

    bar.style.width = `${getDaysLeft(device) / scale * 100}%`;
    track.append(bar);
    link.title = `${device.name}: ends ${formatDate(getWarrantyEnd(device))}`;
    link.append(
        makeDrawing(device),
        makeElement('span', 'timeline-name', device.name),
        makeElement('span', 'timeline-days', describeDaysLeft(device)),
        makeElement('span', 'timeline-end', `Ends ${formatDate(getWarrantyEnd(device))}`), // only shows on phones
        track
    );
    item.append(link);
    return item;
}

function showTimeline(devices) {
    const covered = devices.filter((device) => getDaysLeft(device) >= 0).sort(byEndDate);
    const shown = covered.slice(0, TIMELINE_ROWS);
    const hidden = covered.length - shown.length;

    timelineChart.hidden = shown.length === 0;
    timelineEmpty.hidden = shown.length > 0;
    timelineChart.parentElement.classList.toggle('nothing-covered', shown.length === 0);
    timelineNote.textContent = hidden > 0 ? `${hidden} more ${hidden === 1 ? 'ends' : 'end'} later` : '';

    if (shown.length === 0) {
        return;
    }

    // The scale is at least one year, and grows in full years
    const longest = getDaysLeft(shown[shown.length - 1]);
    const scale = Math.max(1, Math.ceil(longest / DAYS_IN_YEAR)) * DAYS_IN_YEAR;

    timeline.replaceChildren(...shown.map((device) => makeTimelineRow(device, scale)));
    showAxis(scale);
}


/* Notifications */

function showExpiring(devices) {
    const expiring = devices
        .filter((device) => getWarrantyStatus(device) === 'expiring')
        .sort(byEndDate);

    noExpiring.hidden = expiring.length > 0;
    expiringList.replaceChildren(...expiring.map(makeNotificationRow));
}


/* Start the page */

async function showHome() {
    const devices = await getDevices();

    // phone.css hides the empty boxes with these
    favoriteBox.closest('main').classList.toggle('no-devices', devices.length === 0);
    showCounts(devices);
    showFavorite(devices);
    showTimeline(devices);
    showExpiring(devices);
}

if (getCurrentUser()) {
    showHome();
}
