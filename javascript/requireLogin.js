// Add this in the <head> (after storage.js) of every page that needs an account.
// It sends people who are not logged in to the login page.
// Store pages have <html data-account="store">. Stores and gadget owners cannot open each other's pages.

function requireLogin() {
    const user = getCurrentUser();
    const pageAccount = document.documentElement.dataset.account || 'consumer';

    if (!user) {
        window.location.replace('login.html');
    } else if (user.accountType !== pageAccount) {
        window.location.replace(getStartPage());
    }
}

requireLogin();

// Checks again when the page is opened with the browser's Back button
window.addEventListener('pageshow', requireLogin);

// Reloads when another tab logs in or out, so this tab never acts as the wrong account
window.addEventListener('storage', (e) => {
    if (e.key === SESSION_KEY) {
        window.location.reload();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.log-out').addEventListener('click', () => {
        logOut();
        window.location.replace('login.html');
    });
});
