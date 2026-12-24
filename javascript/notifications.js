// Lists the warranties that end soon, and the ones that ended recently.

const DAYS_TO_KEEP = 30; // how long an ended warranty stays in the list

function fillList(name, devices) {
    document.querySelector(`#${name}-box`).hidden = devices.length === 0;
    document.querySelector(`#${name}-list`).replaceChildren(...devices.map(makeNotificationRow));
}

async function showNotifications() {
    const devices = await getDevices();
    const ending = devices
        .filter((device) => getWarrantyStatus(device) === 'expiring')
        .sort((a, b) => getDaysLeft(a) - getDaysLeft(b));
    const ended = devices
        .filter((device) => getDaysLeft(device) < 0 && getDaysLeft(device) >= -DAYS_TO_KEEP)
        .sort((a, b) => getDaysLeft(b) - getDaysLeft(a));

    fillList('ending', ending);
    fillList('ended', ended);
    document.querySelector('#all-clear').hidden = ending.length + ended.length > 0;
}

if (getCurrentUser()) {
    showNotifications();
}
