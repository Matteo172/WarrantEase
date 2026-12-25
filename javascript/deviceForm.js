// Checks and reads the device form. Used by the Devices page and the store page.

const deviceForm = document.querySelector('#device-form');

// Each check returns an error message, or an empty string when the answer is fine
const checks = {
    name: (value) => value ? '' : 'Enter the device name.',
    category: (value) => value ? '' : 'Choose a category.',
    store: (value) => value ? '' : 'Enter the store name.',
    purchaseDate: (value) => {
        if (!value) {
            return 'Enter the purchase date.';
        }
        return value > toDateText(new Date()) ? 'The purchase date cannot be in the future.' : '';
    },
    warrantyMonths: (value) => {
        const months = Number(value);
        return Number.isInteger(months) && months >= 1 && months <= 120
            ? ''
            : 'Enter a whole number from 1 to 120.';
    }
};

function setError(fieldName, message) {
    document.querySelector(`#${fieldName}-error`).textContent = message;

    const field = deviceForm.elements[fieldName];
    if (field instanceof HTMLElement) {
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
}

// Shows every error and returns true when the form is ready to save
function checkForm(answers) {
    let firstProblem = null;

    // The store page has no store field
    const fieldNames = Object.keys(checks).filter((fieldName) => deviceForm.elements[fieldName]);

    fieldNames.forEach((fieldName) => {
        const message = checks[fieldName](answers[fieldName]);
        setError(fieldName, message);

        if (message && !firstProblem) {
            firstProblem = deviceForm.elements[fieldName];
        }
    });

    const servicesMessage = answers.services.length ? '' : 'Choose at least one service.';
    setError('services', servicesMessage);

    if (servicesMessage && !firstProblem) {
        firstProblem = deviceForm.querySelector('[name="services"]');
    }

    if (firstProblem) {
        firstProblem.focus();
    }

    return !firstProblem;
}

function readForm() {
    const data = new FormData(deviceForm);
    const text = (fieldName) => (data.get(fieldName) || '').trim();

    return {
        name: text('name'),
        category: text('category'),
        model: text('model'),
        store: text('store'),
        purchaseDate: text('purchaseDate'),
        warrantyMonths: text('warrantyMonths'),
        services: data.getAll('services'),
        serialNumber: text('serialNumber'),
        notes: text('notes')
    };
}
