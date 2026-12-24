# WarrantEase

WarrantEase helps gadget owners keep track of their device warranties. Add a device once, and it shows when the warranty ends, how many days are left, what it covers and where the receipt is.

It is built with plain HTML, CSS and JavaScript, with no frameworks and nothing to install.

> This is a prototype. All data is saved only in the browser you use, so please don't use a real password.

## Features

**Devices**
- Add, edit and delete devices, with the store, purchase date, warranty length, serial number and notes
- Choose what the warranty covers: repair, replacement or cleaning
- Attach a photo of the receipt
- Search, and filter by status or category
- Mark a device as in repair, or as your favorite

**Warranties**
- End dates and days left are worked out from the purchase date
- Each device is shown as Active, In repair or Out of date
- Warranties with 30 days or less left are marked as expiring soon

**Home**
- A warranty card for your favorite device
- A count of active, in repair and out of date devices
- A timeline of how much coverage is left

**Notifications**
- Lists warranties that end soon, and ones that ended in the last 30 days

**Account**
- Sign up and log in with an email and password
- Add a profile picture, or use your initials
- Change your name and password

**Design**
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

## How data is saved

| Data | Where it is saved |
| --- | --- |
| Accounts, devices and theme | The browser's localStorage |
| Receipt photos | The browser's IndexedDB |

Passwords are hashed before they are saved. Clearing the browser's site data deletes everything, and accounts do not carry over to other browsers or devices.

The code that saves accounts, devices and receipts is in `javascript/storage.js`, so it can move to an online database later.

## Project structure

```
WarrantEase/
├── Introduction.html      First page
├── login.html             Log in
├── signup.html            Create an account
├── mainMenu.html          Home
├── mainMenuDevice.html    Devices
├── notifications.html     Notifications
├── profile.html           Profile
├── css/                   Styles (theme.css is shared, phone.css is for phones and tablets)
├── javascript/            Page logic, saving and warranty dates
└── photos/                Logo, icons and images
```

## Planned

- Repair shop accounts with QR codes
- Analytics and history pages
- Log in with Google and Apple
- Reading receipt details automatically
- An online database with Firebase

## Author

Made by [Matteo172](https://github.com/Matteo172).
