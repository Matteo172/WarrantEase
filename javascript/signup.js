const signupForm = document.querySelector('#signup-container');
const firstNameInput = document.querySelector('#firstName');
const lastNameInput = document.querySelector('#lastName');
const storeNameInput = document.querySelector('#storeName');
const emailInput = document.querySelector('#emailAddress');
const passwordInput = document.querySelector('#Password');
const confirmInput = document.querySelector('#confirm');
const signupButton = document.querySelector('#signup');

// Already logged in: go straight to the main menu
if (getCurrentUser()) {
    window.location.replace(getStartPage());
}

function isStore() {
    return signupForm.elements.accountType.value === 'store';
}

// Stores fill in one store name instead of a first and last name
function showNameFields() {
    document.querySelector('#user-container').hidden = isStore();
    document.querySelector('#store-name').hidden = !isStore();
    clearMessage();
}

document.querySelector('#account-type').addEventListener('change', showNameFields);
showNameFields(); // the browser can remember the choice after a refresh

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // stops the page from reloading
    clearMessage();

    if (isStore() && !storeNameInput.value.trim()) {
        showMessage('Enter your store name.', storeNameInput);
        return;
    }

    if (!isStore() && !firstNameInput.value.trim()) {
        showMessage('Enter your first name.', firstNameInput);
        return;
    }

    if (!isStore() && !lastNameInput.value.trim()) {
        showMessage('Enter your last name.', lastNameInput);
        return;
    }

    if (!emailInput.value.trim()) {
        showMessage('Enter your email.', emailInput);
        return;
    }

    if (!emailInput.validity.valid) {
        showMessage('Enter a valid email.', emailInput);
        return;
    }

    if (passwordInput.value.length < 8) {
        showMessage('Use at least 8 characters for your password.', passwordInput);
        return;
    }

    if (confirmInput.value !== passwordInput.value) {
        showMessage('The passwords do not match.', confirmInput);
        return;
    }

    signupButton.disabled = true;

    try {
        await signUp({
            accountType: signupForm.elements.accountType.value,
            firstName: firstNameInput.value,
            lastName: lastNameInput.value,
            storeName: storeNameInput.value,
            email: emailInput.value,
            password: passwordInput.value
        });
        window.location.replace(getStartPage());
    } catch (error) {
        showMessage(error.message, emailInput);
        signupButton.disabled = false;
    }
});
