// Shows the user's profile picture in the sidebar, on every page.
// Without a picture it shows the user's initials, like JM.

const accountIcon = document.querySelector('#account');

function getInitials(user) {
    return (user.firstName[0] + user.lastName[0]).toUpperCase();
}

// The icon is an image, so the initials are drawn as one
function drawInitials(initials) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;

    const pen = canvas.getContext('2d');
    pen.fillStyle = 'rgb(62, 82, 99)';
    pen.fillRect(0, 0, 128, 128);
    pen.fillStyle = 'white';
    pen.font = '600 54px "Roboto Slab", serif';
    pen.textAlign = 'center';

    // Centers the letters by their real height
    const size = pen.measureText(initials);
    pen.fillText(initials, 64, 64 + (size.actualBoundingBoxAscent - size.actualBoundingBoxDescent) / 2);

    return canvas.toDataURL();
}

function showAccountIcon() {
    const user = getCurrentUser();

    if (!user) {
        return;
    }

    accountIcon.src = user.photo || drawInitials(getInitials(user));
    accountIcon.classList.add('has-photo');
}

showAccountIcon();

// Draws the initials again once the website's font is ready
document.fonts.load('600 54px "Roboto Slab"').then(showAccountIcon, () => {});
