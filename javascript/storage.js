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

// Creates the account and logs the user in
async function signUp({ firstName, lastName, email, password }) {
    const cleanEmail = email.trim().toLowerCase();
    const salt = bytesToText(crypto.getRandomValues(new Uint8Array(16)));
    const passwordHash = await hashPassword(password, salt);
    const accounts = readAccounts();

    if (accounts.some((account) => account.email === cleanEmail)) {
        throw new Error('This email already has an account. Log in instead.');
    }

    const account = {
        id: crypto.randomUUID(),
        accountType: 'consumer', // repair shop accounts come later
        firstName: firstName.trim(),
        lastName: lastName.trim(),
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

async function addDevice(details) {
    const device = {
        ...details,
        id: crypto.randomUUID(),
        ownerId: getCurrentUser().id,
        inRepair: false
    };

    localStorage.setItem(DEVICES_KEY, JSON.stringify([...readAllDevices(), device]));
    return device;
}
