// UniSphere demo: accounts and registrations are stored in this browser.

// -----------------------------------------------------------------------------
// Event data and small helper functions
// -----------------------------------------------------------------------------
const EVENTS = [
    { name: "Get AI-Ready with Microsoft", date: "2026-12-05", start: "14:00", end: "16:00" },
    { name: "AWS Cloud Starter Workshop", date: "2026-12-09", start: "11:00", end: "13:00" },
    { name: "Python Workshop", date: "2026-12-11", start: "15:00", end: "17:00" },
    { name: "Google Cloud Hackathon", date: "2026-12-12", start: "09:00", end: "17:00" },
    { name: "Meta X Scaler Hackathon", date: "2026-12-18", start: "10:00", end: "18:00" },
    { name: "NVIDIA Hackathon", date: "2026-12-22", start: "09:30", end: "17:30" }
];

// Shortcuts for common browser operations.
const $ = (id) => document.getElementById(id);
const loadData = (key) => JSON.parse(localStorage.getItem(key) || "null");
const saveData = (key, value) => localStorage.setItem(key, JSON.stringify(value));

// Each user has separate account and pass records.
const accountKey = (userId) => `unis_account_${userId}`;
const passKey = (userId) => `unis_passes_${userId}`;

const makeDate = (date, time) => new Date(`${date}T${time}`);
const DATE_FORMAT = {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
};

const formatDateTime = (date, time) =>
    makeDate(date, time).toLocaleString("en-GB", DATE_FORMAT);

const formatRegistrationDate = (timestamp) =>
    new Date(timestamp).toLocaleString("en-GB", DATE_FORMAT);

// Escape user-entered text before placing it inside HTML.
function escapeHTML(value) {
    const characters = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    };

    return String(value).replace(/[&<>"']/g, (character) => characters[character]);
}

let authMode = "signin";
let currentUser = localStorage.getItem("unis_user") || "";

// -----------------------------------------------------------------------------
// Calendar
// -----------------------------------------------------------------------------
function renderCalendar() {
    const now = new Date();
    const upcomingEvents = EVENTS.filter((event) =>
        makeDate(event.date, event.end) > now
    );

    const eventHTML = upcomingEvents.map((event) => `
        <div class="list-item calendar-item">
            <span class="calendar-date">
                ${makeDate(event.date, "12:00").toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "short"
                })}
            </span>
            <div>
                <b>${event.name}</b><br>
                ${formatDateTime(event.date, event.start)} –
                ${formatDateTime(event.date, event.end)}
            </div>
            <button class="mini-action" onclick="chooseActivity('${event.name}')">
                Register
            </button>
        </div>
    `).join("");

    $("calendarList").innerHTML = eventHTML ||
        '<p class="empty-message">No upcoming events.</p>';
}

// -----------------------------------------------------------------------------
// Page navigation
// -----------------------------------------------------------------------------
function showPage(page) {
    if (!currentUser) return;

    // Hide every page before displaying the selected one.
    document.querySelectorAll(".page-view").forEach((element) => {
        element.hidden = true;
    });

    // The Explore page includes the home banner and highlights.
    const pagesToShow = page === "explore"
        ? ["home", "highlights", "explore"]
        : [page];

    pagesToShow.forEach((pageId) => {
        $(pageId).hidden = false;
    });

    document.querySelectorAll(".nav-link").forEach((button) => {
        button.classList.toggle("active", button.dataset.page === page);
    });

    if (page === "pass") {
        renderPasses("active");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

// -----------------------------------------------------------------------------
// Sign in and sign up
// -----------------------------------------------------------------------------
function toggleAuth() {
    authMode = authMode === "signin" ? "signup" : "signin";
    const isSignUp = authMode === "signup";

    $("authTitle").textContent = isSignUp
        ? "Create your account"
        : "Welcome back";

    $("authSubtitle").textContent = isSignUp
        ? "Join UniSphere and manage your campus activities."
        : "Sign in to explore campus life.";

    $("nameField").hidden = !isSignUp;
    $("authName").required = isSignUp;
    $("authSubmit").textContent = isSignUp
        ? "Create account →"
        : "Sign in →";

    $("authSwitch").innerHTML = isSignUp
        ? 'Already have an account? <button type="button" onclick="toggleAuth()">Sign in</button>'
        : 'New to UniSphere? <button type="button" onclick="toggleAuth()">Create an account</button>';

    $("authMessage").textContent = "";
}

function showAuthError(message) {
    $("authMessage").textContent = message;
}

$("authForm").addEventListener("submit", (event) => {
    event.preventDefault();

    const userId = $("authUser").value.trim();
    const password = $("authPassword").value;
    const name = $("authName").value.trim();

    if (authMode === "signup") {
        if (!name) {
            showAuthError("Enter your name.");
            return;
        }

        if (loadData(accountKey(userId))) {
            showAuthError("This User ID already exists. Please sign in.");
            return;
        }

        saveData(accountKey(userId), { name, password });
    } else {
        const account = loadData(accountKey(userId));

        if (!account || account.password !== password) {
            showAuthError("Incorrect User ID or password.");
            return;
        }
    }

    currentUser = userId;
    localStorage.setItem("unis_user", userId);
    enterApp();
});

function enterApp() {
    $("authScreen").hidden = true;
    $("appShell").hidden = false;

    const account = loadData(accountKey(currentUser)) || {};
    document.querySelector(".account-button").textContent =
        `Sign out · ${account.name || currentUser}`;

    renderCalendar();
    showPage("explore");
}

function logout() {
    currentUser = "";
    localStorage.removeItem("unis_user");

    $("appShell").hidden = true;
    $("authScreen").hidden = false;
    $("authForm").reset();

    if (authMode === "signup") {
        toggleAuth();
    }

    $("authMessage").textContent = "";
}

// Open the registration page with the selected event or club pre-filled.
function chooseActivity(activityName) {
    $("activity").value = activityName;
    showPage("register");
}

// -----------------------------------------------------------------------------
// Event and club registration
// -----------------------------------------------------------------------------
$("joinForm").addEventListener("submit", (event) => {
    event.preventDefault();

    if (!currentUser) return;

    const activity = $("activity").value;
    const selectedEvent = EVENTS.find((item) => item.name === activity);
    const passes = loadData(passKey(currentUser)) || [];

    const newPass = {
        id: Date.now(),
        name: $("studentName").value.trim(),
        email: $("studentEmail").value.trim(),
        studentId: $("studentId").value.trim(),
        activity,
        date: selectedEvent?.date || "",
        start: selectedEvent?.start || "",
        end: selectedEvent?.end || "",
        created: Date.now(),
        club: !selectedEvent
    };

    passes.push(newPass);
    saveData(passKey(currentUser), passes);

    $("formMessage").textContent =
        "Registration successful! Your pass is now available in My Pass.";

    event.target.reset();
    setTimeout(() => showPage("pass"), 700);
});

// -----------------------------------------------------------------------------
// My Pass: active passes and past registrations
// -----------------------------------------------------------------------------
function createPassCard(pass, type) {
    let status;
    let statusClass;

    if (pass.club) {
        status = "MEMBERSHIP";
        statusClass = "membership";
    } else if (type === "active") {
        status = "ACTIVE PASS";
        statusClass = "active";
    } else {
        status = "COMPLETED";
        statusClass = "past";
    }

    const validity = pass.club
        ? "Ongoing membership"
        : `${formatDateTime(pass.date, pass.start)} – ${formatDateTime(pass.date, pass.end)}`;

    return `
        <article class="pass-card">
            <div class="pass-top">
                <span class="pass-status ${statusClass}">${status}</span>
                <span class="pass-id">PASS #${String(pass.id).slice(-6)}</span>
            </div>
            <h3>${escapeHTML(pass.activity)}</h3>
            <p>
                Registered by <b>${escapeHTML(pass.name)}</b> ·
                Student ID: ${escapeHTML(pass.studentId)}
            </p>
            <div class="pass-meta">
                <span>Registered on: ${formatRegistrationDate(pass.created)}</span>
                <span>Validity: ${validity}</span>
                <span>${escapeHTML(pass.email)}</span>
            </div>
        </article>
    `;
}

function renderPasses(type, selectedButton) {
    const now = new Date();
    const allPasses = loadData(passKey(currentUser)) || [];

    const filteredPasses = allPasses.filter((pass) => {
        if (type === "active") {
            return pass.club || makeDate(pass.date, pass.end) >= now;
        }

        return !pass.club && makeDate(pass.date, pass.end) < now;
    });

    const emptyMessage = type === "active"
        ? "No active passes yet. Explore an event and register to get started."
        : "No past event registrations yet.";

    $("registrationList").innerHTML = filteredPasses.length
        ? filteredPasses.map((pass) => createPassCard(pass, type)).join("")
        : `<p class="empty-message">${emptyMessage}</p>`;

    document.querySelectorAll(".pass-tab").forEach((button) => {
        const isSelected = selectedButton
            ? button === selectedButton
            : button.textContent.toLowerCase().includes(type);

        button.classList.toggle("active", isSelected);
    });
}

// Restore the signed-in session when the page is reopened.
renderCalendar();

if (currentUser && loadData(accountKey(currentUser))) {
    enterApp();
}
