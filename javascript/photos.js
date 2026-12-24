// Prepares photos before they are saved. Both functions return the photo as JPG text (a data URL).

const MAX_PHOTO_SIDE = 1600; // pixels
const MAX_PHOTO_LENGTH = 900000; // stays under the 1 MB limit of one Firestore document later
const PROFILE_PHOTO_SIDE = 320; // pixels

async function openPhoto(file) {
    try {
        return await createImageBitmap(file);
    } catch (error) {
        throw new Error('This photo could not be opened. Use a JPG, PNG or WebP photo.');
    }
}

// For profile pictures: cuts out the middle square and makes it small
async function cropPhoto(file) {
    const photo = await openPhoto(file);
    const side = Math.min(photo.width, photo.height);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');

    canvas.width = PROFILE_PHOTO_SIDE;
    canvas.height = PROFILE_PHOTO_SIDE;
    context.fillStyle = 'white';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(
        photo,
        (photo.width - side) / 2, (photo.height - side) / 2, side, side,
        0, 0, canvas.width, canvas.height
    );
    return canvas.toDataURL('image/jpeg', 0.85);
}

// For receipts: keeps the whole photo, but shrinks it so it takes less space
async function shrinkPhoto(file) {
    const photo = await openPhoto(file);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    let scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(photo.width, photo.height));
    let result;

    // Makes the photo a little smaller each time until it fits
    do {
        canvas.width = Math.max(1, Math.round(photo.width * scale));
        canvas.height = Math.max(1, Math.round(photo.height * scale));
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(photo, 0, 0, canvas.width, canvas.height);
        result = canvas.toDataURL('image/jpeg', 0.75);
        scale *= 0.8;
    } while (result.length > MAX_PHOTO_LENGTH);

    return result;
}
