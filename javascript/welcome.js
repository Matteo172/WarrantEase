// Shows the logged in user's first name on the Home page
const currentUser = getCurrentUser();

if (currentUser) {
    document.querySelector('#welcome').textContent = `Welcome, ${currentUser.firstName}`;
}
