// Shows the logged in user's details, and lets them change their picture, name and password.

const profileMessage = document.querySelector('#profile-message');
const photoError = document.querySelector('#photo-error');
const photoInput = document.querySelector('#photo-input');
const ownerImage = document.querySelector('#owner-image');
const choosePhotoButton = document.querySelector('#choose-photo');
const removePhotoButton = document.querySelector('#remove-photo');
const nameDialog = document.querySelector('#name-dialog');
const nameForm = document.querySelector('#name-form');
const passwordDialog = document.querySelector('#password-dialog');
const passwordForm = document.querySelector('#password-form');


/* Details */

function showProfile() {
    const user = getCurrentUser();
    const fullName = `${user.firstName} ${user.lastName}`;

    document.querySelector('#owner-name').textContent = fullName;
    document.querySelector('#owner-email').textContent = user.email;
    document.querySelector('#detail-name').textContent = fullName;
    document.querySelector('#detail-email').textContent = user.email;
    showPhoto(user);
}

// Shows the picture, or the user's initials when there is none
function showPhoto(user) {
    const hasPhoto = Boolean(user.photo);

    document.querySelector('#owner-initials').textContent = (user.firstName[0] + user.lastName[0]).toUpperCase();
    ownerImage.hidden = !hasPhoto;
    removePhotoButton.hidden = !hasPhoto;
    choosePhotoButton.textContent = hasPhoto ? 'Change photo' : 'Add photo';

    if (hasPhoto) {
        ownerImage.src = user.photo;
    } else {
        ownerImage.removeAttribute('src');
    }
    showAccountIcon();
}

function makeShelfItem(device) {
    const item = document.createElement('li');
    const link = makeDeviceLink(device, 'shelf-device', '');

    link.append(
        makeDrawing(device),
        makeElement('span', 'shelf-name', device.name),
        makeElement('span', 'shelf-days', describeDaysLeft(device))
    );
    item.append(link);
    return item;
}

async function showShelf() {
    const devices = await getDevices();

    document.querySelector('#owned-count').textContent = devices.length;
    document.querySelector('#owned-label').textContent = devices.length === 1 ? 'device' : 'devices';
    document.querySelector('#shelf').replaceChildren(...devices.map(makeShelfItem));
    document.querySelector('#empty-shelf').hidden = devices.length > 0;
}


function clearMessages() {
    profileMessage.textContent = '';
    photoError.textContent = '';
}


/* Profile picture */

choosePhotoButton.addEventListener('click', () => photoInput.click());

photoInput.addEventListener('change', async () => {
    const file = photoInput.files[0];

    if (!file) {
        return;
    }

    clearMessages();
    choosePhotoButton.disabled = true;

    try {
        const photo = await cropPhoto(file);
        savePhoto(photo, 'Photo saved.');
    } catch (error) {
        photoError.textContent = error.message;
    } finally {
        photoInput.value = ''; // so the same photo can be chosen again
        choosePhotoButton.disabled = false;
    }
});

removePhotoButton.addEventListener('click', () => {
    clearMessages();
    savePhoto(null, 'Photo removed.');
    choosePhotoButton.focus(); // the remove button is now hidden
});

function savePhoto(photo, message) {
    try {
        updateProfilePhoto(photo);
    } catch (error) {
        photoError.textContent = 'The photo could not be saved.';
        return;
    }

    showProfile();
    profileMessage.textContent = message;
}


/* Popups */

function setFieldError(input, text) {
    document.querySelector(`#${input.id}-error`).textContent = text;

    if (text) {
        input.setAttribute('aria-invalid', 'true');
    } else {
        input.removeAttribute('aria-invalid');
    }
}

// checks is a list of [input, message]. An empty message means the field is fine.
function checkFields(checks) {
    checks.forEach(([input, message]) => setFieldError(input, message));

    const firstWrong = checks.find(([input, message]) => message);

    if (firstWrong) {
        firstWrong[0].focus();
    }
    return !firstWrong;
}

function openPopup(dialog, form) {
    form.reset();
    form.querySelectorAll('input').forEach((input) => setFieldError(input, ''));
    clearMessages();
    dialog.showModal();
}

document.querySelectorAll('.close-popup').forEach((button) => {
    button.addEventListener('click', () => button.closest('dialog').close());
});


/* Edit name */

document.querySelector('#edit-name').addEventListener('click', () => {
    const user = getCurrentUser();

    openPopup(nameDialog, nameForm);
    nameForm.firstName.value = user.firstName;
    nameForm.lastName.value = user.lastName;
});

nameForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const { firstName, lastName } = nameForm;
    const isValid = checkFields([
        [firstName, firstName.value.trim() ? '' : 'Enter your first name.'],
        [lastName, lastName.value.trim() ? '' : 'Enter your last name.']
    ]);

    if (!isValid) {
        return;
    }

    try {
        updateName(firstName.value, lastName.value);
    } catch (error) {
        setFieldError(lastName, 'Your name could not be saved.');
        return;
    }

    nameDialog.close();
    showProfile();
    profileMessage.textContent = 'Name saved.';
});


/* Change password */

document.querySelector('#change-password').addEventListener('click', () => {
    openPopup(passwordDialog, passwordForm);
});

passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const { currentPassword, newPassword, confirmPassword } = passwordForm;
    const isValid = checkFields([
        [currentPassword, currentPassword.value ? '' : 'Enter your current password.'],
        [newPassword, newPassword.value.length >= 8 ? '' : 'Use at least 8 characters.'],
        [confirmPassword, confirmPassword.value === newPassword.value ? '' : 'The passwords do not match.']
    ]);

    if (!isValid) {
        return;
    }

    const saveButton = passwordForm.querySelector('[type="submit"]');
    saveButton.disabled = true;

    try {
        await changePassword(currentPassword.value, newPassword.value);
        passwordDialog.close();
        passwordForm.reset();
        profileMessage.textContent = 'Password changed.';
    } catch (error) {
        checkFields([[currentPassword, error.message]]);
    } finally {
        saveButton.disabled = false;
    }
});


/* Log out */

document.querySelector('#profile-log-out').addEventListener('click', () => {
    logOut();
    window.location.replace('login.html');
});


/* Start the page */

if (getCurrentUser()) {
    showProfile();
    showShelf();
}


/* Settings button, only on phones and tablets */

document.querySelector('#open-settings').addEventListener('click', (e) => {
    e.stopPropagation(); // or the click would close the popup right away
    settingsExpanded.classList.remove('popOut');
    settingsExpanded.classList.toggle('popIn');
});
