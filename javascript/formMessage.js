// Shared by the login and signup pages.

const formMessage = document.querySelector('#form-message');

// Shows a message in the form. If a field is given, it is marked and focused.
function showMessage(text, field) {
    clearMessage();
    formMessage.textContent = text;

    if (field) {
        field.setAttribute('aria-invalid', 'true');
        field.focus();
    }
}

function clearMessage() {
    formMessage.textContent = '';
    document.querySelectorAll('[aria-invalid]').forEach((field) => field.removeAttribute('aria-invalid'));
}

document.querySelector('#google').addEventListener('click', () => {
    showMessage('Google sign-in is coming soon.');
});

document.querySelector('#apple').addEventListener('click', () => {
    showMessage('Apple sign-in is coming soon.');
});
