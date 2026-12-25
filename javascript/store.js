// The store page: makes receipts with a QR code and number, and lists the past ones.

const makeButton = document.querySelector('#make-receipt');
const printButton = document.querySelector('#print-receipt');
const storeMessage = document.querySelector('#store-message');
const formError = document.querySelector('#form-error');
const paperQr = document.querySelector('#paper-qr');


/* The paper receipt */

function getReceiptRows(receipt) {
    const months = Number(receipt.warrantyMonths);
    const hasEnd = receipt.purchaseDate && !checks.warrantyMonths(receipt.warrantyMonths);

    return [
        ['Category', receipt.category],
        ['Brand or model', receipt.model],
        ['Serial number', receipt.serialNumber],
        ['Purchased', receipt.purchaseDate && formatDate(parseDate(receipt.purchaseDate))],
        ['Covered until', hasEnd && formatDate(getWarrantyEnd({ ...receipt, warrantyMonths: months }))],
        ['Covers', getServiceNames(receipt)]
    ];
}

// Shows a saved receipt, or a preview without codes while the form is being filled in
function showPaper(receipt) {
    const isSaved = Boolean(receipt.code);

    document.querySelector('#paper-device').textContent = receipt.name || 'Device name';
    document.querySelector('#paper-rows').replaceChildren(...makeRows(getReceiptRows(receipt)));
    document.querySelector('#paper-number').textContent = isSaved ? formatReceiptCode(receipt.code) : '';
    document.querySelector('#paper-help').textContent = isSaved
        ? 'Scan or type this code in WarrantEase to save your device.'
        : 'The QR code and number appear here after you make the receipt.';

    paperQr.replaceChildren(...(isSaved ? [makeQrCode(receipt)] : []));
    paperQr.classList.toggle('empty', !isSaved);
    printButton.hidden = !isSaved;
}

printButton.addEventListener('click', () => window.print());


/* Past receipts */

function makePastReceipt(receipt) {
    const item = document.createElement('li');
    const button = makeElement('button', 'past-receipt', '');

    button.type = 'button';
    button.append(
        makeElement('span', 'past-name', receipt.name),
        makeElement('span', 'past-date', formatDate(parseDate(receipt.purchaseDate))),
        makeElement('span', 'past-code', formatReceiptCode(receipt.code))
    );
    button.addEventListener('click', () => {
        storeMessage.textContent = '';
        showPaper(receipt);
        document.querySelector('#paper-box').scrollIntoView({ block: 'nearest' });
    });
    item.append(button);
    return item;
}

async function showPastReceipts() {
    const receipts = await getStoreReceipts();
    document.querySelector('#past-receipts').replaceChildren(...receipts.map(makePastReceipt));
    document.querySelector('#no-receipts').hidden = receipts.length > 0;
}


/* The form */

function clearForm() {
    const today = toDateText(new Date());

    deviceForm.reset();
    deviceForm.elements.purchaseDate.value = today;
    deviceForm.elements.purchaseDate.max = today;
}

deviceForm.addEventListener('input', () => {
    storeMessage.textContent = '';
    showPaper(readForm());
});

deviceForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { store, notes, ...answers } = readForm();
    formError.textContent = '';

    if (!checkForm(answers)) {
        return;
    }

    makeButton.disabled = true;

    try {
        const receipt = await addStoreReceipt({ ...answers, warrantyMonths: Number(answers.warrantyMonths) });
        showPaper(receipt);
        clearForm();
        await showPastReceipts();
        storeMessage.textContent = 'Receipt saved.';
        printButton.focus();
    } catch (error) {
        formError.textContent = 'The receipt could not be saved. Your browser storage may be full.';
    } finally {
        makeButton.disabled = false;
    }
});


/* Messages from customers. The chat itself is in chat.js. */

const inboxDialog = document.querySelector('#inbox-dialog');

async function showChats() {
    const chats = await getChats();
    const unread = chats.reduce((total, chat) => total + chat.unread.store, 0);
    const count = document.querySelector('#inbox-count');

    document.querySelector('#chat-list').replaceChildren(...chats.map(makeChatRow));
    document.querySelector('#no-chats').hidden = chats.length > 0;
    count.textContent = unread;
    count.setAttribute('aria-label', `${unread} new`);
    count.hidden = unread === 0;
}

document.querySelector('#open-inbox').addEventListener('click', () => inboxDialog.showModal());
document.querySelector('#close-inbox').addEventListener('click', () => inboxDialog.close());


/* Start the page */

const storeUser = getCurrentUser();

if (storeUser && storeUser.accountType === 'store') {
    document.querySelector('#bar-store').textContent = storeUser.storeName;
    document.querySelector('#paper-store').textContent = storeUser.storeName;
    clearForm();
    showPaper(readForm());
    showPastReceipts();
    showChats();
}
