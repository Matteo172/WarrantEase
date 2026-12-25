// Adds a device from a store's receipt: by camera, by a photo, or by typing the number.

const codeDialog = document.querySelector('#code-dialog');
const codeForm = document.querySelector('#code-form');
const codeInput = document.querySelector('#receipt-code');
const codeError = document.querySelector('#code-error');
const scanError = document.querySelector('#scan-error');
const scannerVideo = document.querySelector('#scanner-video');
const scannerStart = document.querySelector('#scanner-start');
const qrInput = document.querySelector('#qr-input');
const codeButtons = codeDialog.querySelectorAll('#open-camera, #choose-qr, #save-code');

const PHOTO_SIZES = [1000, 1600, 600]; // big photos are easier to read at some sizes than others
const WRONG_QR = 'This QR code is not from a WarrantEase receipt.';

let camera = null; // the open camera, or null


/* Popup */

function clearCodeErrors() {
    codeError.textContent = '';
    scanError.textContent = '';
    codeInput.removeAttribute('aria-invalid');
}

function openCodeDialog() {
    codeForm.reset();
    clearCodeErrors();
    codeDialog.showModal();
}

document.querySelector('#use-code').addEventListener('click', () => {
    deviceDialog.close();
    openCodeDialog();
});

document.querySelector('#cancel-code').addEventListener('click', () => codeDialog.close());

document.querySelector('#fill-form').addEventListener('click', () => {
    codeDialog.close();
    openDeviceForm();
});

codeDialog.addEventListener('close', closeCamera); // also runs when Esc is pressed

// Saves the device, then opens it so the user can see it worked
async function saveReceiptDevice(receipt, photo, errorText) {
    codeButtons.forEach((button) => { button.disabled = true; });

    try {
        const device = await addDeviceFromReceipt(receipt, photo);

        await showSavedDevice(device);
        codeDialog.close();
        openDetails(device);
        detailsSaved.textContent = 'Saved from your receipt.';
    } catch (error) {
        errorText.textContent = error.message.startsWith('You already')
            ? error.message
            : 'The device could not be saved. Your browser storage may be full.';
    } finally {
        codeButtons.forEach((button) => { button.disabled = false; });
    }
}


/* Reading QR codes */

// Looks for a QR code in a photo or video picture. Returns its text, or null.
function findQrText(picture, width, height, maxSide) {
    const scale = Math.min(1, maxSide / Math.max(width, height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));

    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);

    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const found = jsQR(data, canvas.width, canvas.height);
    return found ? found.data : null;
}


/* Camera */

async function openCamera() {
    clearCodeErrors();

    // Browsers only allow the camera on https pages and on localhost
    if (!navigator.mediaDevices) {
        scanError.textContent = 'The camera cannot be used on this page. Upload a photo or type the number.';
        return;
    }

    let stream;

    try {
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
        });
    } catch (error) {
        scanError.textContent = error.name === 'NotAllowedError'
            ? 'The camera is blocked. Allow it in your browser, or upload a photo.'
            : 'No camera could be opened. Upload a photo or type the number.';
        return;
    }

    // The popup was closed while the browser was asking for permission
    if (!codeDialog.open) {
        stream.getTracks().forEach((track) => track.stop());
        return;
    }

    camera = stream;
    scannerVideo.srcObject = stream;
    scannerVideo.hidden = false;
    scannerStart.hidden = true;

    try {
        await scannerVideo.play();
    } catch (error) {
        return; // the camera was closed before it started
    }
    scanCamera();
}

function closeCamera() {
    if (camera) {
        camera.getTracks().forEach((track) => track.stop());
        camera = null;
    }

    scannerVideo.srcObject = null;
    scannerVideo.hidden = true;
    scannerStart.hidden = false;
}

// Checks the camera picture a few times each second until a receipt is found
function scanCamera() {
    if (!camera) {
        return;
    }

    const text = scannerVideo.videoWidth
        ? findQrText(scannerVideo, scannerVideo.videoWidth, scannerVideo.videoHeight, 1000)
        : null;
    const receipt = text && readQrText(text);

    if (receipt) {
        closeCamera();
        scanError.textContent = '';
        saveReceiptDevice(receipt, null, scanError);
        return;
    }

    if (text) {
        scanError.textContent = WRONG_QR;
    }
    setTimeout(scanCamera, 200);
}

document.querySelector('#open-camera').addEventListener('click', openCamera);


/* Photo of the receipt */

document.querySelector('#choose-qr').addEventListener('click', () => qrInput.click());

qrInput.addEventListener('change', async () => {
    const file = qrInput.files[0];
    qrInput.value = ''; // so the same photo can be chosen again

    if (!file) {
        return;
    }

    clearCodeErrors();

    try {
        const photo = await openPhoto(file);
        let text = null;

        for (const size of PHOTO_SIZES) {
            text = text || findQrText(photo, photo.width, photo.height, size);
        }

        const receipt = text && readQrText(text);

        if (!receipt) {
            scanError.textContent = text ? WRONG_QR : 'No QR code was found. Try a closer, sharper photo, or type the number.';
            return;
        }

        // The photo is also kept as the device's receipt photo
        await saveReceiptDevice(receipt, await shrinkPhoto(file), scanError);
    } catch (error) {
        scanError.textContent = error.message;
    }
});


/* Typed number */

// Adds the space while typing: 48217093 -> 4821 7093
codeInput.addEventListener('input', () => {
    const isAtEnd = codeInput.selectionStart === codeInput.value.length;

    clearCodeErrors();

    if (isAtEnd) {
        const digits = codeInput.value.replace(/\D/g, '').slice(0, 8);
        codeInput.value = digits.length > 4 ? formatReceiptCode(digits) : digits;
    }
});

function showCodeError(message) {
    codeError.textContent = message;
    codeInput.setAttribute('aria-invalid', 'true');
    codeInput.focus();
}

codeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearCodeErrors();

    const code = codeInput.value.replace(/\D/g, '');

    if (code.length !== 8) {
        showCodeError('Enter the 8 digits on your receipt.');
        return;
    }

    const receipt = await findStoreReceipt(code);

    if (!receipt) {
        showCodeError('No receipt has this number. Check it, or scan the QR code instead.');
        return;
    }

    closeCamera();
    await saveReceiptDevice(receipt, null, codeError);
});
