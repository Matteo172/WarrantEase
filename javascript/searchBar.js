// Used by pages other than Devices: pressing Enter in the search bar opens the Devices page with the results.

document.querySelector('#search-type').addEventListener('keydown', (e) => {
    const words = e.target.value.trim();

    if (e.key === 'Enter' && words) {
        window.location.href = `${DEVICES_PAGE}?search=${encodeURIComponent(words)}`;
    }
});
