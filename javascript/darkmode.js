// The site is dark by default. Light mode adds the "light-mode" class to <html>,
// and css/theme.css changes the colors.
// This file is loaded in the <head> so the saved theme is applied before the page shows.

const root = document.documentElement;

if (localStorage.getItem('theme') === 'light') {
    root.classList.add('light-mode');
}

document.addEventListener('DOMContentLoaded', () => {
    const darkModeButton = document.querySelector('.dark-mode');

    // Tells screen readers (and the switch style) if dark mode is on
    function updateButton() {
        const isDark = !root.classList.contains('light-mode');
        darkModeButton.setAttribute('aria-checked', isDark);
    }

    darkModeButton.addEventListener('click', () => {
        const isLight = root.classList.toggle('light-mode');
        localStorage.setItem('theme', isLight ? 'light' : 'dark');
        updateButton();
    });

    updateButton();
});
