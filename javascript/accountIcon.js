// Shows the user's profile picture in the sidebar, on every page.

const accountIcon = document.querySelector('#account');
const defaultAccountIcon = accountIcon.src;

function showAccountIcon() {
    const user = getCurrentUser();
    const photo = user && user.photo;

    accountIcon.src = photo || defaultAccountIcon;
    accountIcon.classList.toggle('has-photo', Boolean(photo));
}

showAccountIcon();
