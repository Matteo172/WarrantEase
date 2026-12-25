// Marks the Notifications button when there are new messages or warranties that end soon.

async function showNotificationCount() {
    const devices = await getDevices();
    const chats = await getChats();
    const ending = devices.filter((device) => getWarrantyStatus(device) === 'expiring').length;
    const unread = chats.reduce((total, chat) => total + chat.unread.owner, 0);
    const count = ending + unread;
    const badge = document.querySelector('#notification-count');
    const icon = document.querySelector('#notification');

    // The number is on the bottom bar of phones and tablets
    badge.textContent = count;
    badge.setAttribute('aria-label', `, ${unread} new messages, ${ending} warranties ending soon`);
    badge.hidden = count === 0;

    // The laptop sidebar has a dot, for new messages only
    icon.classList.toggle('has-messages', unread > 0);
    icon.alt = unread > 0 ? 'Notifications, new messages' : 'Notifications';
}

if (getCurrentUser()) {
    showNotificationCount();
}
