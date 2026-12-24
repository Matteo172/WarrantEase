const loginForm = document.querySelector('#login-container');
const emailInput = document.querySelector('#emailAddress');
const passwordInput = document.querySelector('#Password');
const signinButton = document.querySelector('#signin');

// Already logged in: go straight to the main menu
if (getCurrentUser()) {
    window.location.replace('mainMenu.html');
}

loginForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // stops the page from reloading
    clearMessage();

    if (!emailInput.value.trim()) {
        showMessage('Enter your email.', emailInput);
        return;
    }

    if (!emailInput.validity.valid) {
        showMessage('Enter a valid email.', emailInput);
        return;
    }

    if (!passwordInput.value) {
        showMessage('Enter your password.', passwordInput);
        return;
    }

    signinButton.disabled = true;

    try {
        await logIn(emailInput.value, passwordInput.value);
        window.location.replace('mainMenu.html');
    } catch (error) {
        showMessage(error.message, passwordInput);
        signinButton.disabled = false;
    }
});

document.querySelector('#forgot-password').addEventListener('click', () => {
    showMessage('Password reset is coming soon.');
});
