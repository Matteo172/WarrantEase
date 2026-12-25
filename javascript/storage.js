// All saving and loading of data happens in this file.
// Right now everything is saved in this browser only (localStorage).
// When Firebase is added later, only this file should need big changes.
// PROTOTYPE ONLY: use made-up accounts, not your real password.

const ACCOUNTS_KEY = 'warrantease-accounts';
const SESSION_KEY = 'warrantease-session';


/* Helpers */

function readAccounts() {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || [];
}

function saveAccounts(accounts) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function bytesToText(bytes) {
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

// Turns a password into a scrambled code, so the real password is never saved
async function hashPassword(password, salt) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 600000 },
        key,
        256
    );
    return bytesToText(new Uint8Array(bits));
}


/* Accounts */

// Creates the account and logs the user in.
// Gadget owners have a first and last name. Stores have a storeName instead.
async function signUp({ accountType = 'consumer', firstName = '', lastName = '', storeName = '', email, password }) {
    const cleanEmail = email.trim().toLowerCase();
    const salt = bytesToText(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await hashPassword(password, salt);
    const accounts = readAccounts();

    if (accounts.some((account) => account.email === cleanEmail)) {
        throw new Error('This email already has an account. Log in instead.');
    }

    const account = {
        id: crypto.randomUUID(),
        accountType: accountType,
        ...(accountType === 'store'
            ? { storeName: storeName.trim() }
            : { firstName: firstName.trim(), lastName: lastName.trim() }),
        email: cleanEmail,
        salt: salt,
        passwordHash: passwordHash
    };

    accounts.push(account);
    saveAccounts(accounts);
    localStorage.setItem(SESSION_KEY, account.id);
}

async function logIn(email, password) {
    const cleanEmail = email.trim().toLowerCase();
    const account = readAccounts().find((account) => account.email === cleanEmail);

    // Same message for both cases, so nobody can check which emails have accounts
    const message = 'Email or password is incorrect.';

    if (!account) {
        throw new Error(message);
    }

    const passwordHash = await hashPassword(password, account.salt);

    if (passwordHash !== account.passwordHash) {
        throw new Error(message);
    }

    localStorage.setItem(SESSION_KEY, account.id);
}

// Finds the logged in user's account inside the list
function findOwnAccount(accounts) {
    const id = localStorage.getItem(SESSION_KEY);
    const account = accounts.find((account) => account.id === id);

    if (!account) {
        throw new Error('Log in again to make this change.');
    }
    return account;
}

function updateName(firstName, lastName) {
    const accounts = readAccounts();
    const account = findOwnAccount(accounts);

    account.firstName = firstName.trim();
    account.lastName = lastName.trim();
    saveAccounts(accounts);
}

// photo is a picture from cropPhoto(), or null to remove it
function updateProfilePhoto(photo) {
    const accounts = readAccounts();
    findOwnAccount(accounts).photo = photo;
    saveAccounts(accounts);
}

// The current password is needed, so nobody else can change it on an open computer
async function changePassword(currentPassword, newPassword) {
    const { salt, passwordHash } = findOwnAccount(readAccounts());

    if (await hashPassword(currentPassword, salt) !== passwordHash) {
        throw new Error('Your current password is incorrect.');
    }

    const newSalt = bytesToText(crypto.getRandomValues(new Uint8Array(16)));
    const newHash = await hashPassword(newPassword, newSalt);

    // Read again, in case something was saved while the password was being scrambled
    const accounts = readAccounts();
    const account = findOwnAccount(accounts);
    account.salt = newSalt;
    account.passwordHash = newHash;
    saveAccounts(accounts);
}

function logOut() {
    localStorage.removeItem(SESSION_KEY);
}

// Returns the logged in user without the password details, or null
function getCurrentUser() {
    const id = localStorage.getItem(SESSION_KEY);
    const account = readAccounts().find((account) => account.id === id);

    if (!account) {
        return null;
    }

    const { salt, passwordHash, ...user } = account;
    return user;
}

// The first page after logging in
function getStartPage() {
    return getCurrentUser().accountType === 'store' ? 'store.html' : 'mainMenu.html';
}


/* Devices */

const DEVICES_KEY = 'warrantease-devices';

function readAllDevices() {
    return JSON.parse(localStorage.getItem(DEVICES_KEY)) || [];
}

// Returns only the logged in user's devices, newest first
async function getDevices() {
    const user = getCurrentUser();
    return readAllDevices().filter((device) => device.ownerId === user.id).reverse();
}

function saveAllDevices(devices) {
    localStorage.setItem(DEVICES_KEY, JSON.stringify(devices));
}

// receipt is a photo from shrinkPhoto(), or null when there is none
async function addDevice(details, receipt) {
    const device = {
        ...details,
        id: crypto.randomUUID(),
        ownerId: getCurrentUser().id,
        inRepair: false
    };

    if (receipt) {
        await saveReceipt(device.id, receipt);
    }

    saveAllDevices([...readAllDevices(), device]);
    return device;
}

// Finds a device, but only if it belongs to the logged in user
function findOwnDevice(devices, id) {
    const device = devices.find((device) => device.id === id && device.ownerId === getCurrentUser().id);

    if (!device) {
        throw new Error('Device not found.');
    }

    return device;
}

// receipt: a photo replaces the old one, null removes it, undefined keeps it
async function updateDevice(id, changes, receipt) {
    findOwnDevice(readAllDevices(), id);

    if (receipt) {
        await saveReceipt(id, receipt);
    } else if (receipt === null) {
        await deleteReceipt(id);
    }

    const devices = readAllDevices();
    const device = Object.assign(findOwnDevice(devices, id), changes);
    saveAllDevices(devices);
    return device;
}

// Each user has only one favorite, so turning one on turns the others off
async function setFavorite(id, isFavorite) {
    const devices = readAllDevices();
    const favorite = findOwnDevice(devices, id);

    devices
        .filter((device) => device.ownerId === favorite.ownerId)
        .forEach((device) => {
            device.favorite = isFavorite && device.id === id;
        });

    saveAllDevices(devices);
    return favorite;
}

async function deleteDevice(id) {
    findOwnDevice(readAllDevices(), id);
    await deleteReceipt(id);
    saveAllDevices(readAllDevices().filter((device) => device.id !== id));
}


/* Store receipts: made by a store when it sells a device */

const STORE_RECEIPTS_KEY = 'warrantease-store-receipts';

function readStoreReceipts() {
    return JSON.parse(localStorage.getItem(STORE_RECEIPTS_KEY)) || [];
}

// Returns only the logged in store's receipts, newest first
async function getStoreReceipts() {
    const store = getCurrentUser();
    return readStoreReceipts().filter((receipt) => receipt.storeId === store.id).reverse();
}

// An 8 digit code that no other receipt has
function makeReceiptCode(receipts) {
    let code;

    do {
        const number = crypto.getRandomValues(new Uint32Array(1))[0] % 100000000;
        code = String(number).padStart(8, '0');
    } while (receipts.some((receipt) => receipt.code === code));

    return code;
}

async function addStoreReceipt(details) {
    const store = getCurrentUser();
    const receipts = readStoreReceipts();
    const receipt = {
        ...details,
        code: makeReceiptCode(receipts),
        storeId: store.id,
        store: store.storeName
    };

    localStorage.setItem(STORE_RECEIPTS_KEY, JSON.stringify([...receipts, receipt]));
    return receipt;
}


// Finds a receipt by its number, or returns undefined.
// Until Firebase is added, this only finds receipts made in this browser.
async function findStoreReceipt(code) {
    return readStoreReceipts().find((receipt) => receipt.code === code);
}

// Saves the device on a store's receipt for the logged in user.
// photo is a picture of the receipt from shrinkPhoto(), or null.
async function addDeviceFromReceipt({ code, storeId, ...details }, photo) {
    if ((await getDevices()).some((device) => device.receiptCode === code)) {
        throw new Error('You already saved the device on this receipt.');
    }

    return addDevice({ ...details, notes: '', receiptCode: code }, photo);
}


/* Chats: one for each gadget, between its owner and the store that sold it */

const CHATS_KEY = 'warrantease-chats';

function readChats() {
    return JSON.parse(localStorage.getItem(CHATS_KEY)) || [];
}

// Returns the logged in user's chats, newest first
async function getChats() {
    const user = getCurrentUser();
    return readChats()
        .filter((chat) => chat.ownerId === user.id || chat.storeId === user.id)
        .sort((a, b) => b.updatedAt - a.updatedAt);
}

// Empty chats for the owner's gadgets that have a store but no messages yet.
// They are only saved when the first message is sent.
async function getNewChats() {
    const user = getCurrentUser();
    const chats = readChats();
    const newChats = [];

    for (const device of await getDevices()) {
        const receipt = device.receiptCode && await findStoreReceipt(device.receiptCode);
        const id = `${user.id}-${device.receiptCode}`;

        if (receipt && !chats.some((chat) => chat.id === id)) {
            newChats.push({
                id: id,
                receiptCode: receipt.code,
                gadget: receipt.name,
                storeId: receipt.storeId,
                storeName: receipt.store,
                ownerId: user.id,
                ownerName: `${user.firstName} ${user.lastName}`,
                messages: [],
                unread: { owner: 0, store: 0 } // new messages each side has not opened
            });
        }
    }

    return newChats;
}

// Which side of the chat the logged in user is on: "owner" or "store"
function getChatSide(chat) {
    return getCurrentUser().id === chat.storeId ? 'store' : 'owner';
}

// Makes one change to a chat, and marks it as new for the other side
function changeChat(chat, change) {
    const user = getCurrentUser();
    const chats = readChats();
    let saved = chats.find((other) => other.id === chat.id);

    if (!user || ![chat.ownerId, chat.storeId].includes(user.id)) {
        throw new Error('Log in again to use this chat.');
    }

    if (!saved) {
        saved = structuredClone(chat);
        chats.push(saved);
    }

    change(saved);
    saved.unread[getChatSide(saved) === 'store' ? 'owner' : 'store'] += 1;
    saved.updatedAt = Date.now();
    localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
    return saved;
}

function addMessage(chat, content) {
    chat.messages.push({
        id: crypto.randomUUID(),
        from: getChatSide(chat),
        sentAt: Date.now(),
        ...content
    });
}

async function sendMessage(chat, text) {
    return changeChat(chat, (saved) => addMessage(saved, { text: text }));
}

// appointment has a date ("2026-01-15"), a time ("14:30") and a reason
async function requestAppointment(chat, { date, time, reason }) {
    return changeChat(chat, (saved) => {
        addMessage(saved, { appointment: { date, time, reason, status: 'requested' } });
    });
}

// The store accepts or declines a request. Either side can cancel an accepted one.
async function answerAppointment(chat, messageId, status) {
    return changeChat(chat, (saved) => {
        const { appointment } = saved.messages.find((message) => message.id === messageId);
        const isStore = getChatSide(saved) === 'store';
        const allowed = appointment.status === 'requested'
            ? (isStore ? ['accepted', 'declined'] : ['cancelled'])
            : (appointment.status === 'accepted' ? ['cancelled'] : []);

        if (!allowed.includes(status)) {
            throw new Error('This appointment was already changed.');
        }
        appointment.status = status;
    });
}

async function markChatRead(chat) {
    const chats = readChats();
    const saved = chats.find((other) => other.id === chat.id);

    if (saved && saved.unread[getChatSide(saved)] > 0) {
        saved.unread[getChatSide(saved)] = 0;
        localStorage.setItem(CHATS_KEY, JSON.stringify(chats));
    }
}


/* Receipt photos */

// Photos are too big for localStorage, so they go in IndexedDB,
// a larger storage that is also inside this browser.
function useReceipts(mode, action) {
    return new Promise((resolve, reject) => {
        const opening = indexedDB.open('warrantease', 1);

        opening.onupgradeneeded = () => opening.result.createObjectStore('receipts');
        opening.onerror = () => reject(opening.error);
        opening.onsuccess = () => {
            const database = opening.result;
            const transaction = database.transaction('receipts', mode);
            const request = action(transaction.objectStore('receipts'));

            transaction.oncomplete = () => {
                database.close();
                resolve(request.result);
            };
            transaction.onabort = () => {
                database.close();
                reject(transaction.error);
            };
        };
    });
}

function getReceipt(deviceId) {
    return useReceipts('readonly', (receipts) => receipts.get(deviceId));
}

function saveReceipt(deviceId, photo) {
    return useReceipts('readwrite', (receipts) => receipts.put(photo, deviceId));
}

function deleteReceipt(deviceId) {
    return useReceipts('readwrite', (receipts) => receipts.delete(deviceId));
}
