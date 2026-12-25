# WarrantEase

WarrantEase connects gadget owners with the stores they buy from. Scan the code on a store receipt to save a gadget and its warranty, see when the coverage ends, and message the store to ask a question or request an appointment.

It is built with plain HTML, CSS and JavaScript, with no frameworks and nothing to install.

> This is a prototype. All data is saved only in the browser you use, so please don't use a real password.

## How it works

1. A store sells a gadget and makes a receipt in WarrantEase, with a QR code and an 8-digit number.
2. The gadget owner scans the code or types the number. The gadget and what its warranty covers are saved automatically.
3. WarrantEase counts down the days left and marks the warranties that end soon.
4. When something needs fixing, the owner messages the store and requests an appointment.

Gadgets from other stores can be added by hand.

## Features

### For gadget owners

**Devices**
- Add a device with its receipt code: scan it with a camera, upload a photo of the receipt, or type the number
- Or add a device by hand, with its store, purchase date, warranty length, serial number, notes and receipt photo
- See if the warranty covers repair, replacement or cleaning
- Search, and filter by status or category
- Mark a device as in repair, or as your favorite

**Warranties**
- See the end date and days left for each device
- Each device is shown as Active, In repair or Out of date
- Warranties with 30 days or less left are marked as expiring soon

**Home**
- A warranty card for your favorite device
- A count of active, in repair and out of date devices
- A timeline of how much coverage is left

**Notifications**
- Message the store that sold you a gadget
- Request an appointment for a repair, replacement, cleaning or check-up
- See which warranties end soon, ended in the last 30 days, or end next

**Profile**
- Add a profile picture, or use your initials
- Change your name and password

### For stores

- Make and print receipts with a QR code and number
- Open and print past receipts again
- Reply to customers, and accept or decline their appointments

### For everyone

- Dark and light mode
- Works on laptops, tablets and phones

## Run it on your computer

You need a browser and a simple local server. With Visual Studio Code:

1. Clone the repository:

   ```
   git clone https://github.com/Matteo172/WarrantEase.git
   ```

2. Open the folder in Visual Studio Code.
3. Install the **Live Server** extension.
4. Right-click `Introduction.html` and choose **Open with Live Server**.
5. Select **Get started**, then create an account.

To try everything, create a store account and a gadget owner account in the same browser, with different emails. Make a receipt as the store, then log in as the owner and add it.

## How data is saved

| Data | Where it is saved |
| --- | --- |
| Accounts, devices, store receipts, messages and theme | The browser's localStorage |
| Receipt photos | The browser's IndexedDB |

Passwords are hashed before they are saved. Clearing the browser's site data deletes everything, and accounts do not carry over to other browsers or devices.

The code that saves accounts, devices, receipts and messages is in `javascript/storage.js`, so it can move to an online database later.

A QR code holds the device's details, so it can be scanned in any browser. Receipt numbers and messages only work when the store and the owner use the same browser, until there is an online database.

Browsers only allow the camera on `localhost` and on `https` pages.

## Project structure

```
WarrantEase/
├── Introduction.html      First page
├── login.html             Log in
├── signup.html            Create an account
├── mainMenu.html          Home
├── mainMenuDevice.html    Devices
├── notifications.html     Notifications and messages
├── profile.html           Profile
├── store.html             Receipts and messages, for stores
├── css/                   Styles (theme.css is shared, phone.css is for phones and tablets)
├── javascript/            Page logic, saving, warranty dates, receipt codes and chat
│   └── library/           QR code libraries
└── photos/                Logo, icons and images
```

## Planned

- Analytics and history pages
- Log in with Google and Apple
- Reading details from ordinary receipts automatically
- An online database with Firebase

## Libraries

- [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) makes the QR codes (MIT license)
- [jsQR](https://github.com/cozmo/jsQR) reads the QR codes (Apache 2.0 license)

## Author

Made by [Matteo172](https://github.com/Matteo172).
