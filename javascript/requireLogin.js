// Add this in the <head> (after storage.js) of every page that needs an account.
// It sends people who are not logged in to the login page.

function requireLogin() {
    if (!getCurrentUser()) {
        window.location.replace('login.html');
    }
}

requireLogin();

// Checks again when the page is opened with the browser's Back button
window.addEventListener('pageshow', requireLogin);

document.addEventListener('DOMContentLoaded', () => {
    document.querySelector('.log-out').addEventListener('click', () => {
        logOut();
        window.location.replace('login.html');
    });
});
