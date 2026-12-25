// Lists messages with stores, the warranties that end soon, and the ones that ended recently.

const DAYS_TO_KEEP = 30; // how long an ended warranty stays in the list
const NEXT_TO_SHOW = 3; // how many later warranties are listed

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

    const next = devices
        .filter((device) => getWarrantyStatus(device) === 'active')
        .sort((a, b) => getDaysLeft(a) - getDaysLeft(b))
        .slice(0, NEXT_TO_SHOW);

    fillList('ending', ending);
    fillList('ended', ended);
    fillList('next', next);
    document.querySelector('#all-clear').hidden = ending.length + ended.length > 0;
}

// The line under the title, such as "2 new messages, 1 warranty ending soon"
async function showSummary() {
    const unread = (await getChats()).reduce((total, chat) => total + chat.unread.owner, 0);
    const ending = (await getDevices()).filter((device) => getWarrantyStatus(device) === 'expiring').length;
    const parts = [];

    if (unread > 0) {
        parts.push(`${unread} new ${unread === 1 ? 'message' : 'messages'}`);
    }
    if (ending > 0) {
        parts.push(`${ending} ${ending === 1 ? 'warranty' : 'warranties'} ending soon`);
    }
    document.querySelector('#notification-summary').textContent = parts.join(', ') || 'Nothing new right now';
}

// Chats with messages come first, then gadgets the owner can start a chat about
async function showChats() {
    const chats = [...await getChats(), ...await getNewChats()];

    document.querySelector('#chat-list').replaceChildren(...chats.map(makeChatRow));
    document.querySelector('#no-chats').hidden = chats.length > 0;
    showNotificationCount();
    showSummary();
    return chats;
}

// The device details popup opens this page with ?chat=receiptnumber
async function startPage() {
    showNotifications();

    const code = new URLSearchParams(window.location.search).get('chat');
    const chat = (await showChats()).find((chat) => chat.receiptCode === code);

    if (chat) {
        openChat(chat);
    }
    window.history.replaceState(null, '', window.location.pathname);
}

if (getCurrentUser()) {
    startPage();
}
