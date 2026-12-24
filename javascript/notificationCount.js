// Shows how many warranties end soon on the bottom bar's Notifications button.

async function showNotificationCount() {
    const devices = await getDevices();
    const count = devices.filter((device) => getWarrantyStatus(device) === 'expiring').length;
    const badge = document.querySelector('#notification-count');

    badge.textContent = count;
    badge.setAttribute('aria-label', `, ${count} ending soon`);
    badge.hidden = count === 0;
}

if (getCurrentUser()) {
    showNotificationCount();
}
