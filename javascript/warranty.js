// Works out warranty dates and statuses. Used by every page that shows devices.

const EXPIRING_SOON_DAYS = 30;

// "2026-01-15" -> a Date at midnight in the user's own time zone
function parseDate(text) {
    const [year, month, day] = text.split('-').map(Number);
    return new Date(year, month - 1, day);
}

// A Date -> "2026-01-15"
function toDateText(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

// A Date -> "Jan 15, 2026"
function formatDate(date) {
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// The last day covered. 12 months from Jan 15, 2026 is Jan 15, 2027.
// If the month is too short (Jan 31 + 1 month), it uses the last day of that month.
function getWarrantyEnd(device) {
    const start = parseDate(device.purchaseDate);
    const end = new Date(start.getFullYear(), start.getMonth() + device.warrantyMonths, 1);
    const lastDayOfMonth = new Date(end.getFullYear(), end.getMonth() + 1, 0).getDate();
    end.setDate(Math.min(start.getDate(), lastDayOfMonth));
    return end;
}

// 0 means today is the last covered day. A negative number means it already ended.
function getDaysLeft(device) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((getWarrantyEnd(device) - today) / (1000 * 60 * 60 * 24));
}

// Returns "active", "expiring" (still active, 30 days or less) or "expired"
function getWarrantyStatus(device) {
    const daysLeft = getDaysLeft(device);

    if (daysLeft < 0) {
        return 'expired';
    }

    return daysLeft <= EXPIRING_SOON_DAYS ? 'expiring' : 'active';
}

function describeDaysLeft(device) {
    const daysLeft = getDaysLeft(device);
    const days = Math.abs(daysLeft);
    const word = days === 1 ? 'day' : 'days';

    if (daysLeft === 0) {
        return 'Last day today';
    }

    return daysLeft > 0 ? `${days} ${word} left` : `Ended ${days} ${word} ago`;
}
