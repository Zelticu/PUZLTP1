// ==========================
// Prayer & Qiblah App
// Part 1
// ==========================

// --------------------------
// Locations
// --------------------------
const locations = {
    "Palm Springs": {
        latitude: 33.8303,
        longitude: -116.5453
    },
    "Amman": {
        latitude: 31.9539,
        longitude: 35.9106
    }
};

// --------------------------
// HTML Elements
// --------------------------
const locationSelect = document.getElementById("location");

const fajr = document.getElementById("fajr");
const sunrise = document.getElementById("sunrise");
const dhuhr = document.getElementById("dhuhr");
const asr = document.getElementById("asr");
const maghrib = document.getElementById("maghrib");
const isha = document.getElementById("isha");

const nextPrayer = document.getElementById("nextPrayer");
const compass = document.getElementById("compass");
const status = document.getElementById("status");
const enableCompass = document.getElementById("enableCompass");

// --------------------------
// Variables
// --------------------------
let currentLatitude = locations["Palm Springs"].latitude;
let currentLongitude = locations["Palm Springs"].longitude;

let prayerData = null;
let qiblahBearing = 0;

// --------------------------
// Load Prayer Times
// --------------------------
async function loadPrayerTimes() {

    const url =
        `https://api.aladhan.com/v1/timings?latitude=${currentLatitude}&longitude=${currentLongitude}&method=2`;

    try {

        const response = await fetch(url);

        const json = await response.json();

        prayerData = json.data.timings;

        fajr.textContent = prayerData.Fajr;
        sunrise.textContent = prayerData.Sunrise;
        dhuhr.textContent = prayerData.Dhuhr;
        asr.textContent = prayerData.Asr;
        maghrib.textContent = prayerData.Maghrib;
        isha.textContent = prayerData.Isha;

        updateNextPrayer();

    } catch (error) {

        console.error(error);

        alert("Unable to load prayer times.");

    }

}

// --------------------------
// Change Location
// --------------------------
locationSelect.addEventListener("change", () => {

    const city = locationSelect.value;

    currentLatitude = locations[city].latitude;
    currentLongitude = locations[city].longitude;

    calculateQiblah();

    loadPrayerTimes();

});

// --------------------------
// Start App
// --------------------------
calculateQiblah();
loadPrayerTimes();
// ==========================
// Part 2 - Next Prayer Logic
// ==========================

// Convert "HH:MM" into a Date object for today
function timeToDate(timeString) {

    const [hour, minute] = timeString.split(":").map(Number);

    const now = new Date();

    return new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        hour,
        minute,
        0,
        0
    );

}

// --------------------------
// Prayer Order
// --------------------------
function getPrayerList() {

    return [
        { name: "Fajr", time: prayerData.Fajr },
        { name: "Sunrise", time: prayerData.Sunrise },
        { name: "Dhuhr", time: prayerData.Dhuhr },
        { name: "Asr", time: prayerData.Asr },
        { name: "Maghrib", time: prayerData.Maghrib },
        { name: "Isha", time: prayerData.Isha }
    ];

}

// --------------------------
// Next Prayer
// --------------------------
function updateNextPrayer() {

    if (!prayerData) return;

    const now = new Date();

    const prayers = getPrayerList();

    let next = null;

    for (const prayer of prayers) {

        const prayerTime = timeToDate(prayer.time);

        if (prayerTime > now) {

            next = prayer;
            break;

        }

    }

    // Tomorrow's Fajr
    if (!next) {

        next = {
            name: "Fajr",
            time: prayerData.Fajr,
            tomorrow: true
        };

    }

    startCountdown(next);

}

// --------------------------
// Countdown
// --------------------------
let countdownInterval = null;

function startCountdown(nextPrayerInfo) {

    if (countdownInterval) {

        clearInterval(countdownInterval);

    }

    function tick() {

        const now = new Date();

        let target = timeToDate(nextPrayerInfo.time);

        if (nextPrayerInfo.tomorrow) {

            target.setDate(target.getDate() + 1);

        }

        const difference = target - now;

        const hours = Math.floor(difference / 3600000);

        const minutes = Math.floor(
            (difference % 3600000) / 60000
        );

        nextPrayer.textContent =
            `${nextPrayerInfo.name} in ${hours}h ${minutes}m`;

        if (difference <= 0) {

            updateNextPrayer();

        }

    }

    tick();

    countdownInterval = setInterval(tick, 1000);

}
// ==========================
// Part 3 - Qiblah Compass
// ==========================

// Kaaba coordinates
const KAABA_LAT = 21.4225;
const KAABA_LON = 39.8262;

// Degrees → Radians
function toRadians(degrees) {
    return degrees * Math.PI / 180;
}

// Radians → Degrees
function toDegrees(radians) {
    return radians * 180 / Math.PI;
}

// --------------------------
// Calculate Qiblah Bearing
// --------------------------
function calculateQiblah() {

    const lat1 = toRadians(currentLatitude);
    const lon1 = toRadians(currentLongitude);

    const lat2 = toRadians(KAABA_LAT);
    const lon2 = toRadians(KAABA_LON);

    const dLon = lon2 - lon1;

    const y = Math.sin(dLon);

    const x =
        Math.cos(lat1) * Math.tan(lat2) -
        Math.sin(lat1) * Math.cos(dLon);

    qiblahBearing =
        (toDegrees(Math.atan2(y, x)) + 360) % 360;

}

// --------------------------
// Rotate Compass
// --------------------------
function rotateCompass(heading) {

    const rotation = qiblahBearing - heading;

    compass.style.transform =
        `rotate(${rotation}deg)`;

    let difference =
        ((rotation % 360) + 360) % 360;

    if (difference > 180) {

        difference = 360 - difference;

    }

    if (difference <= 5) {

        status.textContent = "🟢 Facing Qiblah";

        compass.classList.add("aligned");

    } else {

        compass.classList.remove("aligned");

        if (rotation > 0) {

            status.textContent =
                `🟡 Turn Right ${Math.round(difference)}°`;

        } else {

            status.textContent =
                `🟡 Turn Left ${Math.round(difference)}°`;

        }

    }

}

// --------------------------
// Compass Permission
// --------------------------
enableCompass.addEventListener("click", async () => {

    if (
        typeof DeviceOrientationEvent !== "undefined" &&
        typeof DeviceOrientationEvent.requestPermission === "function"
    ) {

        try {

            const permission =
                await DeviceOrientationEvent.requestPermission();

            if (permission !== "granted") {

                alert("Compass permission denied.");

                return;

            }

        } catch (error) {

            console.error(error);

            return;

        }

    }

    window.addEventListener(
        "deviceorientationabsolute",
        handleOrientation,
        true
    );

    window.addEventListener(
        "deviceorientation",
        handleOrientation,
        true
    );

});
// ==========================
// Part 4 - Finish App
// ==========================

// --------------------------
// Device Orientation
// --------------------------
function handleOrientation(event) {

    let heading = null;

    // iOS Safari
    if (event.webkitCompassHeading != null) {

        heading = event.webkitCompassHeading;

    }

    // Android / Chrome
    else if (event.alpha != null) {

        heading = 360 - event.alpha;

    }

    if (heading == null) return;

    rotateCompass(heading);

}

// --------------------------
// Save Selected Location
// --------------------------
locationSelect.addEventListener("change", () => {

    localStorage.setItem(
        "selectedLocation",
        locationSelect.value
    );

});

// --------------------------
// Restore Saved Location
// --------------------------
const savedLocation =
    localStorage.getItem("selectedLocation");

if (
    savedLocation &&
    locations[savedLocation]
) {

    locationSelect.value = savedLocation;

    currentLatitude =
        locations[savedLocation].latitude;

    currentLongitude =
        locations[savedLocation].longitude;

}

// --------------------------
// Initialize App
// --------------------------
calculateQiblah();
loadPrayerTimes();

// --------------------------
// Refresh Prayer Times
// Every 10 Minutes
// --------------------------
setInterval(() => {

    loadPrayerTimes();

}, 600000);

// --------------------------
// Refresh Next Prayer
// Every Minute
// --------------------------
setInterval(() => {

    if (prayerData) {

        updateNextPrayer();

    }

}, 60000);

// --------------------------
// Online / Offline Status
// --------------------------
window.addEventListener("offline", () => {

    status.textContent = "⚠️ Offline";

});

window.addEventListener("online", () => {

    calculateQiblah();

    loadPrayerTimes();

});

// --------------------------
// Prevent Screen Sleeping
// (If Supported)
// --------------------------
let wakeLock = null;

async function requestWakeLock() {

    try {

        if ("wakeLock" in navigator) {

            wakeLock =
                await navigator.wakeLock.request("screen");

        }

    } catch (error) {

        console.log(error);

    }

}

requestWakeLock();

// Re-request wake lock
document.addEventListener(
    "visibilitychange",
    () => {

        if (
            wakeLock !== null &&
            document.visibilityState === "visible"
        ) {

            requestWakeLock();

        }

    }
);

console.log("Prayer & Qiblah App Ready!");
