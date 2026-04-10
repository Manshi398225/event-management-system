const firebaseConfig = {
  apiKey: "AIzaSyA2XLHXORnh9fFNz46pq9wVB0xV6Ttd_q4",
  authDomain: "event-management-system-3597e.firebaseapp.com",
  projectId: "event-management-system-3597e"
};

const hasFirebase = false;

const auth = null;
const db = null;
const ADMIN_EMAIL = "admin@gmail.com";
let latestEventsCache = [];
let currentLocalUser = readStorage("currentUser", null);

const byId = (id) => document.getElementById(id);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeStorage(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function getStoredUsers() {
  return readStorage("users", []);
}

function ensureDefaultAdmin() {
  const users = getStoredUsers();
  if (!users.some((user) => user.email === ADMIN_EMAIL)) {
    users.push({ name: "Admin", email: ADMIN_EMAIL, password: "admin123" });
    writeStorage("users", users);
  }
}

function getStoredEvents() {
  return readStorage("events", []);
}

function getStoredRegistrations() {
  return readStorage("registrations", []);
}

function setCurrentLocalUser(user) {
  currentLocalUser = user;
  writeStorage("currentUser", user);
}

function getCurrentUser() {
  return auth?.currentUser || currentLocalUser;
}

function setMessage(message, isError = false) {
  const messageBox = byId("authMessage");
  if (!messageBox) return;
  messageBox.textContent = message;
  messageBox.style.color = isError ? "#8c3f1f" : "#1f6c63";
}

function setDashboardMessage(message, isError = false) {
  const messageBox = byId("dashboardMessage");
  if (!messageBox) return;
  messageBox.textContent = message;
  messageBox.style.color = isError ? "#8c3f1f" : "#1f6c63";
}

function getAuthValues() {
  return {
    name: byId("name")?.value.trim() || "",
    email: byId("email")?.value.trim() || "",
    password: byId("password")?.value || ""
  };
}

function signup() {
  const { name, email, password } = getAuthValues();
  if (!name || !email || !password) {
    setMessage("Enter name, email, and password.", true);
    return;
  }

  if (!auth) {
    const users = getStoredUsers();
    if (users.some((user) => user.email === email)) {
      setMessage("Account already exists. Please login.", true);
      return;
    }

    const user = { name, email, password };
    users.push(user);
    writeStorage("users", users);
    setCurrentLocalUser({ name, email });
    setMessage("Account created successfully. Redirecting...");
    window.location = "dashboard.html";
    return;
  }

  auth.createUserWithEmailAndPassword(email, password)
    .then(() => {
      setMessage("Account created successfully. Redirecting...");
      window.location = "dashboard.html";
    })
    .catch(() => {
      const users = getStoredUsers();
      if (users.some((user) => user.email === email)) {
        setMessage("Firebase unavailable. Local account already exists.", true);
        return;
      }

      users.push({ name, email, password });
      writeStorage("users", users);
      setCurrentLocalUser({ name, email });
      setMessage("Firebase unavailable. Local account created. Redirecting...");
      window.location = "dashboard.html";
    });
}

function login() {
  const { email, password } = getAuthValues();
  if (!email || !password) {
    setMessage("Enter both email and password.", true);
    return;
  }

  if (!auth) {
    const user = getStoredUsers().find((item) => item.email === email && item.password === password);
    if (!user) {
      setMessage("Invalid email or password.", true);
      return;
    }

    setCurrentLocalUser({ name: user.name || email.split("@")[0], email });
    setMessage("Login successful. Redirecting...");
    window.location = "dashboard.html";
    return;
  }

  auth.signInWithEmailAndPassword(email, password)
    .then(() => {
      setCurrentLocalUser({ name: email.split("@")[0], email });
      setMessage("Login successful. Redirecting...");
      window.location = "dashboard.html";
    })
    .catch(() => {
      const user = getStoredUsers().find((item) => item.email === email && item.password === password);
      if (!user) {
        setMessage("Firebase login failed and no local account matched.", true);
        return;
      }

      setCurrentLocalUser({ name: user.name || email.split("@")[0], email });
      setMessage("Firebase unavailable. Logged in with local account.");
      window.location = "dashboard.html";
    });
}

function logout() {
  setCurrentLocalUser(null);
  if (!auth) {
    window.location = "login.html";
    return;
  }

  auth.signOut().finally(() => {
    window.location = "login.html";
  });
}

function formatDate(dateString) {
  if (!dateString) return "Date to be announced";
  const date = new Date(dateString);
  return Number.isNaN(date.getTime())
    ? dateString
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function createEmptyState(text) {
  const item = document.createElement("div");
  item.className = "empty-state";
  item.textContent = text;
  return item;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function setCloudStatus(label, className) {
  const badge = byId("cloudStatus");
  if (!badge) return;
  badge.textContent = label;
  badge.className = `status-badge ${className}`;
}

function updateDashboardHeader(user) {
  const userBadge = byId("userBadge");
  const adminStatus = byId("adminStatus");
  const addEventButton = byId("addEventButton");

  if (userBadge) {
    userBadge.textContent = user?.email || "Guest";
  }

  if (adminStatus) {
    adminStatus.textContent = user?.email === ADMIN_EMAIL ? "Yes" : "User";
  }

  if (addEventButton) {
    addEventButton.disabled = !user?.email;
    addEventButton.style.opacity = user?.email ? "1" : "0.6";
    addEventButton.style.cursor = user?.email ? "pointer" : "not-allowed";
  }

  if (user?.email === ADMIN_EMAIL) {
    setDashboardMessage("Admin access enabled. You can add and manage events.");
  } else if (user?.email) {
    setDashboardMessage("You are logged in and can add events.");
  } else {
    setDashboardMessage("Please login to add events.", true);
  }
}

function updateCounts(eventCount, registrationCount) {
  if (byId("eventCount")) byId("eventCount").textContent = String(eventCount);
  if (byId("registrationCount")) byId("registrationCount").textContent = String(registrationCount);
}

function updateUpcomingCount(events) {
  const upcomingElement = byId("upcomingCount");
  if (!upcomingElement) return;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = events.filter((event) => {
    const eventDate = new Date(event.date);
    return !Number.isNaN(eventDate.getTime()) && eventDate >= today;
  }).length;

  upcomingElement.textContent = String(upcoming);
}

function addEvent() {
  if (isAddingEvent) {
    return false;
  }

  const user = getCurrentUser();
  if (!user || !user.email) {
    setDashboardMessage("Please login first to add an event.", true);
    alert("Please login first to add an event.");
    return false;
  }

  const name = byId("eventName")?.value.trim();
  const date = byId("eventDate")?.value;
  const venue = byId("eventVenue")?.value.trim();
  const category = byId("eventCategory")?.value.trim();
  const capacity = byId("eventCapacity")?.value;
  const description = byId("eventDescription")?.value.trim();

  if (!name || !date || !venue) {
    setDashboardMessage("Please fill in the event name, date, and venue.", true);
    alert("Please fill in the event name, date, and venue.");
    return false;
  }

  const eventData = {
    id: `event-${Date.now()}`,
    name,
    date,
    venue,
    category: category || "General",
    capacity: Number(capacity) || 100,
    description: description || "Details will be shared with registered attendees.",
    createdBy: user.email,
    createdAt: new Date().toISOString()
  };

  const onSuccess = () => {
    isAddingEvent = false;
    byId("eventName").value = "";
    byId("eventDate").value = "";
    byId("eventVenue").value = "";
    byId("eventCategory").value = "";
    byId("eventCapacity").value = "";
    byId("eventDescription").value = "";
    setDashboardMessage("Event added successfully.");
    loadDashboardData();
    alert("Event added successfully.");
    return false;
  };

  isAddingEvent = true;

  if (!db) {
    const events = getStoredEvents();
    events.push(eventData);
    writeStorage("events", events);
    return onSuccess();
  }

  db.collection("events").add({
    name: eventData.name,
    date: eventData.date,
    venue: eventData.venue,
    category: eventData.category,
    capacity: eventData.capacity,
    description: eventData.description,
    createdBy: eventData.createdBy,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(onSuccess).catch(() => {
    const events = getStoredEvents();
    events.push(eventData);
    writeStorage("events", events);
    setDashboardMessage("Cloud save failed, so the event was saved in local backup mode.");
    return onSuccess();
  });

  return false;
}

function deleteEvent(eventId, eventName) {
  const user = getCurrentUser();
  const eventRecord = latestEventsCache.find((event) => event.id === eventId);
  const canDeleteEvent = !!user && (
    user.email === ADMIN_EMAIL ||
    eventRecord?.createdBy === user.email
  );

  if (!canDeleteEvent) {
    setDashboardMessage("Only admin or the event creator can delete this event.", true);
    alert("Only admin or the event creator can delete this event.");
    return;
  }

  const confirmed = window.confirm(`Delete event "${eventName}"?`);
  if (!confirmed) {
    return;
  }

  const removeLocalEvent = () => {
    const events = getStoredEvents().filter((event) => event.id !== eventId);
    const registrations = getStoredRegistrations().filter((registration) => registration.eventId !== eventId);
    writeStorage("events", events);
    writeStorage("registrations", registrations);
    setDashboardMessage("Event deleted successfully.");
    loadDashboardData();
    alert("Event deleted successfully.");
  };

  if (!db) {
    removeLocalEvent();
    return;
  }

  db.collection("events").doc(eventId).delete()
    .then(() => {
      removeLocalEvent();
    })
    .catch(() => {
      removeLocalEvent();
    });
}

function registerEvent(eventId, eventName) {
  const user = getCurrentUser();
  if (!user) {
    alert("Please login first.");
    window.location = "login.html";
    return;
  }

  const saveLocalRegistration = () => {
    const registrations = getStoredRegistrations();
    const exists = registrations.some((item) => item.eventId === eventId && item.user === user.email);
    if (exists) {
      alert("You are already registered for this event.");
      return;
    }

    registrations.push({
      eventId,
      eventName,
      studentName: user.name || user.email.split("@")[0],
      user: user.email,
      createdAt: new Date().toISOString()
    });
    writeStorage("registrations", registrations);
    setDashboardMessage(`Registered successfully for ${eventName}.`);
    loadDashboardData();
    alert("Registered successfully.");
  };

  if (!db) {
    saveLocalRegistration();
    return;
  }

  db.collection("registrations")
    .where("eventId", "==", eventId)
    .where("user", "==", user.email)
    .get()
    .then((snapshot) => {
      if (!snapshot.empty) {
        alert("You are already registered for this event.");
        return;
      }

      return db.collection("registrations").add({
        eventId,
        eventName,
        studentName: user.name || user.email.split("@")[0],
        user: user.email,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(() => {
        setDashboardMessage(`Registered successfully for ${eventName}.`);
        loadDashboardData();
        alert("Registered successfully.");
      });
    })
    .catch(() => saveLocalRegistration());
}

function renderEvents(events) {
  const container = byId("eventList");
  if (!container) return;

  const currentUser = getCurrentUser();
  const registrations = getStoredRegistrations();
  container.innerHTML = "";
  if (!events.length) {
    container.appendChild(createEmptyState("No events published yet."));
    return;
  }

  events.forEach((event) => {
    const card = document.createElement("article");
    card.className = "event-card";
    const safeEventName = JSON.stringify(event.name || "Event");
    const safeName = escapeHtml(event.name || "Event");
    const safeVenue = escapeHtml(event.venue || "Venue to be announced");
    const safeDescription = escapeHtml(event.description || "Details will be shared with attendees.");
    const safeCategory = escapeHtml(event.category || "General");
    const capacity = escapeHtml(event.capacity || 100);
    const safeDeleteName = JSON.stringify(event.name || "Event");
    const eventRegistrations = registrations.filter((registration) => registration.eventId === event.id);
    const registrationCount = eventRegistrations.length;
    const registeredNames = eventRegistrations.map((registration) => registration.studentName || registration.user).join(", ");
    const isRegistered = !!currentUser && eventRegistrations.some((registration) => registration.user === currentUser.email);
    const canDelete = currentUser?.email === ADMIN_EMAIL || currentUser?.email === event.createdBy;
    const creatorLine = event.createdBy
      ? `<p class="event-meta">Created by ${escapeHtml(event.createdBy)}</p>`
      : "";
    const registrationLine = registrationCount
      ? `<p class="event-meta">Registered Students (${registrationCount}): ${escapeHtml(registeredNames)}</p>`
      : `<p class="event-meta">Registered Students (0): No registrations yet</p>`;
    const statusChip = isRegistered ? `<span class="success-chip">Registered</span>` : "";
    const deleteButton = canDelete
      ? `<button class="secondary-button delete-button" onclick="deleteEvent('${event.id}', ${safeDeleteName})">Delete Event</button>`
      : "";
    card.innerHTML = `
      <p class="eyebrow">Event</p>
      <h3>${safeName}</h3>
      <p class="event-meta">${formatDate(event.date)}</p>
      <p class="event-meta">${safeVenue}</p>
      ${creatorLine}
      ${registrationLine}
      <div class="detail-chip-row">
        <span class="detail-chip">${safeCategory}</span>
        <span class="detail-chip">Capacity ${capacity}</span>
      </div>
      <p>${safeDescription}</p>
      ${statusChip}
      <div class="event-actions">
        <button class="primary-button" onclick="registerEvent('${event.id}', ${safeEventName})">${isRegistered ? "Registered" : "Register Now"}</button>
        ${deleteButton}
      </div>
    `;
    container.appendChild(card);
  });
}

function renderRegistrations(registrations) {
  const list = byId("registrationList");
  if (!list) return;

  list.innerHTML = "";
  if (!registrations.length) {
    const empty = document.createElement("li");
    empty.className = "empty-state";
    empty.textContent = "You have not registered for any events yet.";
    list.appendChild(empty);
    return;
  }

  registrations.forEach((registration) => {
    const item = document.createElement("li");
    item.className = "registration-item";
    item.innerHTML = `
      <strong>${escapeHtml(registration.eventName)}</strong>
      <p class="event-meta">${escapeHtml(registration.studentName || registration.user)}</p>
      <p class="event-meta">${escapeHtml(registration.user)}</p>
    `;
    list.appendChild(item);
  });
}

function renderNotifications(events, registrations, user) {
  const list = byId("notificationList");
  if (!list) return;

  list.innerHTML = "";
  const notifications = [];

  if (user) {
    notifications.push(`Logged in as ${user.email}.`);
  }
  if (user?.email === ADMIN_EMAIL) {
    notifications.push("Admin mode enabled. You can publish new events.");
  }
  if (events.length) {
    notifications.push(`${events.length} event(s) synced from the cloud database.`);
    notifications.push(`Next event: ${events[0].name} on ${formatDate(events[0].date)}.`);
  } else {
    notifications.push("No live events yet. Add your first event to get started.");
  }
  if (registrations.length) {
    notifications.push(`You are registered for ${registrations.length} event(s).`);
  } else {
    notifications.push("You have no registrations yet. Use the Register button to join an event.");
  }

  notifications.slice(0, 5).forEach((message) => {
    const item = document.createElement("li");
    item.className = "notification-item";
    item.textContent = message;
    list.appendChild(item);
  });
}

function renderAnalytics(events, registrations) {
  const analyticsCards = byId("analyticsCards");
  if (!analyticsCards) return;

  analyticsCards.innerHTML = "";
  const totalCapacity = events.reduce((sum, event) => sum + (Number(event.capacity) || 0), 0);
  const venues = new Set(events.map((event) => event.venue).filter(Boolean)).size;
  const categories = new Set(events.map((event) => event.category).filter(Boolean)).size;

  const cards = [
    { title: "Published Events", value: events.length, note: "Admin dashboard overview" },
    { title: "My Registrations", value: registrations.length, note: "Attendee activity summary" },
    { title: "Venue Count", value: venues, note: "Unique event locations" },
    { title: "Total Capacity", value: totalCapacity, note: `${categories} category group(s)` }
  ];

  cards.forEach((card) => {
    const item = document.createElement("article");
    item.className = "analytics-card";
    item.innerHTML = `
      <span class="muted-text">${escapeHtml(card.title)}</span>
      <strong>${escapeHtml(card.value)}</strong>
      <p class="event-meta">${escapeHtml(card.note)}</p>
    `;
    analyticsCards.appendChild(item);
  });
}

function loadDashboardData() {
  const eventGrid = byId("eventList");
  if (!eventGrid) return;

  const user = getCurrentUser();
  updateDashboardHeader(user);

  if (!db) {
    const events = getStoredEvents().sort((a, b) => new Date(a.date) - new Date(b.date));
    const registrations = user
      ? getStoredRegistrations().filter((item) => item.user === user.email)
      : [];

    latestEventsCache = events;
    setCloudStatus("Local Demo Mode", "status-badge status-loading");
    renderEvents(events);
    renderRegistrations(registrations);
    renderNotifications(events, registrations, user);
    renderAnalytics(events, registrations);
    updateCounts(events.length, registrations.length);
    updateUpcomingCount(events);
    return;
  }

  Promise.all([
    db.collection("events").orderBy("date").get(),
    user
      ? db.collection("registrations").where("user", "==", user.email).get()
      : Promise.resolve({ docs: [] })
  ]).then(([eventSnapshot, registrationSnapshot]) => {
    const events = eventSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const registrations = registrationSnapshot.docs.map((doc) => doc.data());
    latestEventsCache = events;
    setCloudStatus("Cloud Connected", "status-badge status-online");
    renderEvents(events);
    renderRegistrations(registrations);
    renderNotifications(events, registrations, user);
    renderAnalytics(events, registrations);
    updateCounts(events.length, registrations.length);
    updateUpcomingCount(events);
  }).catch(() => {
    const events = getStoredEvents().sort((a, b) => new Date(a.date) - new Date(b.date));
    const registrations = user
      ? getStoredRegistrations().filter((item) => item.user === user.email)
      : [];

    latestEventsCache = events;
    setCloudStatus("Local Backup Mode", "status-badge status-loading");
    renderEvents(events);
    renderRegistrations(registrations);
    renderNotifications(events, registrations, user);
    renderAnalytics(events, registrations);
    updateCounts(events.length, registrations.length);
    updateUpcomingCount(events);
  });
}

function handleAuthState(user) {
  const path = window.location.pathname;
  const isDashboard = path.endsWith("dashboard.html");
  const isLoginPage = path.endsWith("login.html");
  const activeUser = user || currentLocalUser;

  if (isDashboard && !activeUser) {
    window.location = "login.html";
    return;
  }

  if (isLoginPage && activeUser) {
    setMessage("You are already signed in.");
  }

  if (isDashboard) {
    setCloudStatus("Checking Cloud", "status-badge status-loading");
    loadDashboardData();
  }
}

if (auth) {
  auth.onAuthStateChanged((user) => {
    if (user?.email) {
      setCurrentLocalUser({ email: user.email });
    }
    handleAuthState(user);
  });
} else {
  handleAuthState(currentLocalUser);
}

ensureDefaultAdmin();

let isAddingEvent = false;

document.addEventListener("DOMContentLoaded", () => {
  const emailInput = byId("email");
  const passwordInput = byId("password");
  const addEventButton = byId("addEventButton");
  const eventForm = byId("eventForm");

  if (emailInput && passwordInput) {
    const submitOnEnter = (event) => {
      if (event.key === "Enter") {
        login();
      }
    };

    emailInput.addEventListener("keydown", submitOnEnter);
    passwordInput.addEventListener("keydown", submitOnEnter);

    setMessage("Use admin@gmail.com / admin123 for admin testing if Firebase is unavailable.");
  }

  if (addEventButton) {
    addEventButton.addEventListener("click", addEvent);
  }

  if (eventForm) {
    eventForm.addEventListener("submit", (event) => {
      event.preventDefault();
      addEvent();
    });
  }
});

window.login = login;
window.signup = signup;
window.logout = logout;
window.addEvent = addEvent;
window.registerEvent = registerEvent;
window.deleteEvent = deleteEvent;
