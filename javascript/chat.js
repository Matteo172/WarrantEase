// The chat popup, shared by the Notifications page (gadget owners) and the store page.
// Each of those pages has its own showChats(), which updates its list of chats.

const chatDialog = document.querySelector('#chat-dialog');
const chatLog = document.querySelector('#chat-log');
const chatForm = document.querySelector('#chat-form');
const chatInput = document.querySelector('#chat-input');
const chatError = document.querySelector('#chat-error');
const appointmentForm = document.querySelector('#appointment-form'); // only on the Notifications page
const appointmentButton = document.querySelector('#open-appointment');

const APPOINTMENT_LABELS = {
    requested: ['Waiting for the store', 'expiring'],
    accepted: ['Accepted', 'active'],
    declined: ['Declined', 'expired'],
    cancelled: ['Cancelled', 'expired'],
    missed: ['Not answered in time', 'expired'],
    done: ['Finished', 'expired']
};

let openedChat = null;


/* Dates and times */

function getAppointmentDate({ date, time }) {
    const [hours, minutes] = time.split(':').map(Number);
    const start = parseDate(date);
    start.setHours(hours, minutes);
    return start;
}

function formatTime(date) {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

// "2:30 PM" for today, "Dec 25" for other days
function formatShortTime(time) {
    const date = new Date(time);
    return toDateText(date) === toDateText(new Date())
        ? formatTime(date)
        : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatMessageTime(time) {
    const date = new Date(time);
    const isToday = toDateText(date) === toDateText(new Date());
    return isToday ? formatTime(date) : `${formatShortTime(time)}, ${formatTime(date)}`;
}

// The saved status, but a time that has passed changes what it means
function getAppointmentStatus(appointment) {
    const hasPassed = getAppointmentDate(appointment) < new Date();

    if (hasPassed && appointment.status === 'requested') {
        return 'missed';
    }
    return hasPassed && appointment.status === 'accepted' ? 'done' : appointment.status;
}

// Returns the words for a status, for the side that is reading it
function getAppointmentLabel(appointment, side) {
    const status = getAppointmentStatus(appointment);
    return side === 'store' && status === 'requested'
        ? 'Needs your answer'
        : APPOINTMENT_LABELS[status][0];
}


/* List of chats */

function describeLastMessage(chat) {
    const side = getChatSide(chat);
    const message = chat.messages.at(-1);

    if (!message) {
        return 'Ask a question or request an appointment';
    }

    if (message.appointment) {
        return `Appointment: ${getAppointmentLabel(message.appointment, side).toLowerCase()}`;
    }
    return message.from === side ? `You: ${message.text}` : message.text;
}

function makeChatRow(chat) {
    const side = getChatSide(chat);
    const unread = chat.unread[side];
    const item = document.createElement('li');
    const button = makeElement('button', 'chat-row', '');
    const end = makeElement('span', 'chat-end', '');

    button.type = 'button';
    button.classList.toggle('unread', unread > 0);

    if (chat.updatedAt) {
        end.append(makeElement('span', 'chat-time', formatShortTime(chat.updatedAt)));
    }
    if (unread > 0) {
        const count = makeElement('span', 'chat-unread', unread);
        count.setAttribute('aria-label', `${unread} new`);
        end.append(count);
    }

    button.append(
        makeElement('span', 'chat-name', side === 'store' ? chat.ownerName : chat.storeName),
        makeElement('span', 'chat-gadget', chat.gadget),
        makeElement('span', 'chat-preview', describeLastMessage(chat)),
        end
    );
    button.addEventListener('click', () => openChat(chat));
    item.append(button);
    return item;
}


/* Messages */

function makeAnswerButton(message, status, text, className) {
    const button = makeElement('button', className, text);

    button.type = 'button';
    button.addEventListener('click', () => {
        saveChatChange(() => answerAppointment(openedChat, message.id, status), chatError);
    });
    return button;
}

function makeAppointment(message) {
    const { appointment } = message;
    const start = getAppointmentDate(appointment);
    const status = getAppointmentStatus(appointment);
    const side = getChatSide(openedChat);
    const color = APPOINTMENT_LABELS[status][1];
    const card = makeElement('div', 'appointment', '');
    const day = makeElement('span', 'appointment-day', '');
    const text = makeElement('span', 'appointment-text', '');
    const buttons = makeElement('span', 'appointment-buttons', '');

    day.append(
        makeElement('span', '', start.toLocaleDateString('en-US', { month: 'short' })),
        makeElement('strong', '', start.getDate())
    );
    text.append(
        makeElement('strong', '', `${appointment.reason} appointment`),
        makeElement('span', '', `${start.toLocaleDateString('en-US', { weekday: 'long' })}, ${formatTime(start)}`),
        makeElement('span', `badge ${color}`, getAppointmentLabel(appointment, side))
    );

    if (status === 'requested' && side === 'store') {
        buttons.append(
            makeAnswerButton(message, 'declined', 'Decline', 'plain-button'),
            makeAnswerButton(message, 'accepted', 'Accept', '')
        );
    } else if (status === 'requested' || status === 'accepted') {
        buttons.append(makeAnswerButton(message, 'cancelled', 'Cancel appointment', 'plain-button'));
    }

    card.append(day, text);
    if (buttons.childElementCount > 0) {
        card.append(buttons);
    }
    return card;
}

function makeMessage(message) {
    const isOwn = message.from === getChatSide(openedChat);
    const item = makeElement('li', isOwn ? 'message own' : 'message', '');

    item.append(
        message.appointment ? makeAppointment(message) : makeElement('p', 'bubble', message.text),
        makeElement('span', 'message-time', `${isOwn ? 'You, ' : ''}${formatMessageTime(message.sentAt)}`)
    );
    return item;
}

function fillChat() {
    const isStore = getChatSide(openedChat) === 'store';
    const isWaiting = openedChat.messages.some(({ appointment }) => (
        appointment && getAppointmentStatus(appointment) === 'requested'
    ));

    document.querySelector('#chat-title').textContent = isStore ? openedChat.ownerName : openedChat.storeName;
    document.querySelector('#chat-about').textContent =
        `${openedChat.gadget}, receipt ${formatReceiptCode(openedChat.receiptCode)}`;
    document.querySelector('#chat-empty').hidden = openedChat.messages.length > 0;
    chatLog.replaceChildren(...openedChat.messages.map(makeMessage));
    chatLog.parentElement.scrollTop = chatLog.parentElement.scrollHeight;

    // One request at a time, so the store is not asked twice
    if (appointmentButton) {
        appointmentButton.hidden = isWaiting;
    }
}

function showAppointmentForm(isShown) {
    if (appointmentForm) {
        appointmentForm.hidden = !isShown;
        chatForm.hidden = isShown;
    }
}

async function openChat(chat) {
    openedChat = chat;
    chatForm.reset();
    chatError.textContent = '';
    showAppointmentForm(false);
    chatDialog.showModal();
    fillChat();
    chatInput.focus();
    await markChatRead(chat);
    await showChats();
}

// Runs one change, then updates the popup and the list. Returns true when it worked.
async function saveChatChange(change, errorText) {
    errorText.textContent = '';

    try {
        openedChat = await change();
        fillChat();
        await showChats();
        return true;
    } catch (error) {
        errorText.textContent = error.name === 'QuotaExceededError'
            ? 'This could not be sent. Your browser storage is full.'
            : error.message;
        return false;
    }
}

document.querySelector('#close-chat').addEventListener('click', () => chatDialog.close());

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();

    if (text && await saveChatChange(() => sendMessage(openedChat, text), chatError)) {
        chatForm.reset();
    }
    chatInput.focus();
});

// Enter sends on laptops, and Shift + Enter makes a new line. Phones use the Send button.
chatInput.addEventListener('keydown', (e) => {
    const hasMouse = window.matchMedia('(pointer: fine)').matches;

    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && hasMouse) {
        e.preventDefault();
        chatForm.requestSubmit();
    }
});


/* Asking for an appointment */

if (appointmentForm) {
    const { date, time, reason } = appointmentForm.elements;
    const appointmentError = document.querySelector('#appointment-error');

    appointmentButton.addEventListener('click', () => {
        appointmentForm.reset();
        appointmentError.textContent = '';
        date.min = toDateText(new Date());
        showAppointmentForm(true);
        date.focus();
    });

    document.querySelector('#close-appointment').addEventListener('click', () => {
        showAppointmentForm(false);
        chatInput.focus();
    });

    appointmentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const answers = { date: date.value, time: time.value, reason: reason.value };

        if (!answers.date || !answers.time) {
            appointmentError.textContent = 'Choose a date and a time.';
            (answers.date ? time : date).focus();
            return;
        }
        if (getAppointmentDate(answers) <= new Date()) {
            appointmentError.textContent = 'Choose a time that has not passed yet.';
            time.focus();
            return;
        }

        if (await saveChatChange(() => requestAppointment(openedChat, answers), appointmentError)) {
            showAppointmentForm(false);
            chatInput.focus();
        }
    });
}
