const signupForm = document.querySelector('#signup-container');
const firstNameInput = document.querySelector('#firstName');
const lastNameInput = document.querySelector('#lastName');
const emailInput = document.querySelector('#emailAddress');
const passwordInput = document.querySelector('#Password');
const confirmInput = document.querySelector('#confirm');
const signupButton = document.querySelector('#signup');

// Already logged in: go straight to the main menu
if (getCurrentUser()) {
    window.location.replace('mainMenu.html');
}

signupForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // stops the page from reloading
    clearMessage();

    if (!firstNameInput.value.trim()) {
        showMessage('Enter your first name.', firstNameInput);
        return;
    }

    if (!lastNameInput.value.trim()) {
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
            firstName: firstNameInput.value,
            lastName: lastNameInput.value,
            email: emailInput.value,
            password: passwordInput.value
        });
        window.location.replace('mainMenu.html');
    } catch (error) {
        showMessage(error.message, emailInput);
        signupButton.disabled = false;
    }
});
