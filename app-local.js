const ADMIN_EMAIL = "admin@gmail.com";
const ADMIN_PASSWORD = "admin123";

const byId = (id) => document.getElementById(id);

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function users() { return readStore("users", []); }
function events() { return readStore("events", []); }
function regs() { return readStore("registrations", []); }
function currentUser() { return readStore("currentUser", null); }

function saveUsers(v) { writeStore("users", v); }
function saveEvents(v) { writeStore("events", v); }
function saveRegs(v) { writeStore("registrations", v); }
function setCurrentUser(v) { writeStore("currentUser", v); }

function ensureAdmin() {
  const list = users();
  if (!list.some((u) => u.email === ADMIN_EMAIL)) {
    list.push({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
    saveUsers(list);
  }
}

function authMessage(message, error = false) {
  const el = byId("authMessage");
  if (!el) return;
  el.textContent = message;
  el.style.color = error ? "#8c3f1f" : "#1f6c63";
}

function dashMessage(message, error = false) {
  const el = byId("dashboardMessage");
  if (!el) return;
  el.textContent = message;
  el.style.color = error ? "#8c3f1f" : "#1f6c63";
}

function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value || "Date to be announced";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function isAdmin(user) {
  return !!user && user.email === ADMIN_EMAIL;
}

function isPastEvent(event) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(event.date);
  return !Number.isNaN(date.getTime()) && date < today;
}

function registrationsForEvent(eventId) {
  return regs().filter((r) => r.eventId === eventId);
}

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function signup() {
  const name = byId("name")?.value.trim();
  const email = byId("email")?.value.trim().toLowerCase();
  const password = byId("password")?.value || "";
  if (!name || !email || !password) {
    authMessage("Enter full name, email, and password.", true);
    return;
  }
  const list = users();
  if (list.some((u) => u.email === email)) {
    authMessage("Account already exists. Please login.", true);
    return;
  }
  const user = { name, email, password, role: email === ADMIN_EMAIL ? "admin" : "student" };
  list.push(user);
  saveUsers(list);
  setCurrentUser({ name: user.name, email: user.email, role: user.role });
  window.location.href = "dashboard.html";
}

function login() {
  const email = byId("email")?.value.trim().toLowerCase();
  const password = byId("password")?.value || "";
  if (!email || !password) {
    authMessage("Enter email and password.", true);
    return;
  }
  const user = users().find((u) => u.email === email && u.password === password);
  if (!user) {
    authMessage("Invalid email or password.", true);
    return;
  }
  setCurrentUser({ name: user.name, email: user.email, role: user.role });
  window.location.href = "dashboard.html";
}

function logout() {
  setCurrentUser(null);
  window.location.href = "login.html";
}

function addEvent() {
  const user = currentUser();
  if (!user) {
    dashMessage("Please login first to add an event.", true);
    alert("Please login first to add an event.");
    return;
  }
  if (!isAdmin(user)) {
    dashMessage("Only admin can create or edit events.", true);
    alert("Only admin can create or edit events.");
    return;
  }
  const name = byId("eventName")?.value.trim();
  const date = byId("eventDate")?.value;
  const venue = byId("eventVenue")?.value.trim();
  const category = byId("eventCategory")?.value.trim() || "General";
  const capacity = Number(byId("eventCapacity")?.value || 100);
  const description = byId("eventDescription")?.value.trim() || "Details will be shared with registered attendees.";
  const editingId = byId("editingEventId")?.value || "";
  if (!name || !date || !venue) {
    dashMessage("Please fill event name, date, and venue.", true);
    alert("Please fill event name, date, and venue.");
    return;
  }
  const list = events();
  if (editingId) {
    const existing = list.find((item) => item.id === editingId);
    if (!existing) {
      dashMessage("Event to edit was not found.", true);
      return;
    }
    existing.name = name;
    existing.date = date;
    existing.venue = venue;
    existing.category = category;
    existing.capacity = capacity;
    existing.description = description;
  } else {
    list.push({
      id: `event-${Date.now()}`,
      name, date, venue, category, capacity, description,
      createdBy: user.email, createdByName: user.name
    });
  }
  saveEvents(list);
  byId("eventForm")?.reset();
  if (byId("editingEventId")) byId("editingEventId").value = "";
  if (byId("addEventButton")) byId("addEventButton").textContent = "Add Event";
  dashMessage(editingId ? "Event updated successfully." : "Event added successfully.");
  renderDashboard();
  alert(editingId ? "Event updated successfully." : "Event added successfully.");
}

function registerEvent(eventId) {
  const user = currentUser();
  if (!user) {
    alert("Please login first to register.");
    window.location.href = "login.html";
    return;
  }
  const event = events().find((e) => e.id === eventId);
  if (!event) return;
  const list = regs();
  const eventRegs = list.filter((r) => r.eventId === eventId);
  if (eventRegs.length >= Number(event.capacity || 0)) {
    dashMessage(`Event "${event.name}" is full.`, true);
    alert("Event is full.");
    return;
  }
  if (list.some((r) => r.eventId === eventId && r.userEmail === user.email)) {
    dashMessage(`You already registered for ${event.name}.`, true);
    alert("You already registered for this event.");
    return;
  }
  list.push({
    id: `reg-${Date.now()}`,
    eventId,
    eventName: event.name,
    studentName: user.name,
    userEmail: user.email
  });
  saveRegs(list);
  dashMessage(`Registered successfully for ${event.name}.`);
  renderDashboard();
  alert("Registered successfully.");
}

function deleteEvent(eventId) {
  const user = currentUser();
  const event = events().find((e) => e.id === eventId);
  if (!user || !event) return;
  if (!(isAdmin(user) || event.createdBy === user.email)) {
    dashMessage("Only admin or the event creator can delete this event.", true);
    alert("Only admin or the event creator can delete this event.");
    return;
  }
  if (!window.confirm(`Delete event "${event.name}"?`)) return;
  saveEvents(events().filter((e) => e.id !== eventId));
  saveRegs(regs().filter((r) => r.eventId !== eventId));
  dashMessage("Event deleted successfully.");
  renderDashboard();
  alert("Event deleted successfully.");
}

function editEvent(eventId) {
  const user = currentUser();
  const event = events().find((e) => e.id === eventId);
  if (!user || !event || !isAdmin(user)) {
    dashMessage("Only admin can edit events.", true);
    alert("Only admin can edit events.");
    return;
  }
  byId("editingEventId").value = event.id;
  byId("eventName").value = event.name;
  byId("eventDate").value = event.date;
  byId("eventVenue").value = event.venue;
  byId("eventCategory").value = event.category;
  byId("eventCapacity").value = event.capacity;
  byId("eventDescription").value = event.description;
  if (byId("addEventButton")) byId("addEventButton").textContent = "Update Event";
  dashMessage(`Editing ${event.name}. Update the form and submit.`);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function downloadParticipants(eventId) {
  const user = currentUser();
  const event = events().find((e) => e.id === eventId);
  if (!user || !event) return;
  if (!(isAdmin(user) || event.createdBy === user.email)) {
    dashMessage("Only admin or the event creator can download participants.", true);
    return;
  }
  const eventRegs = registrationsForEvent(eventId);
  const lines = [
    `Event: ${event.name}`,
    `Date: ${formatDate(event.date)}`,
    `Venue: ${event.venue}`,
    "",
    ...eventRegs.map((reg, index) => `${index + 1}. ${reg.studentName} - ${reg.userEmail}`)
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${event.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}_participants.txt`;
  link.click();
  URL.revokeObjectURL(url);
}

function renderHeader(user) {
  const allEvents = events();
  const allRegs = regs();
  const upcoming = allEvents.filter((e) => new Date(e.date) >= new Date(new Date().setHours(0, 0, 0, 0))).length;
  if (byId("userBadge")) byId("userBadge").textContent = `${user.name} (${user.email})`;
  if (byId("adminStatus")) byId("adminStatus").textContent = isAdmin(user) ? "Yes" : "User";
  if (byId("eventCount")) byId("eventCount").textContent = String(allEvents.length);
  if (byId("registrationCount")) byId("registrationCount").textContent = String(allRegs.length);
  if (byId("upcomingCount")) byId("upcomingCount").textContent = String(upcoming);
  if (byId("cloudStatus")) {
    byId("cloudStatus").textContent = "Local Demo Mode";
    byId("cloudStatus").className = "status-badge status-loading";
  }
}

function renderMyRegistrations(user) {
  const list = byId("registrationList");
  if (!list) return;
  const mine = regs().filter((r) => r.userEmail === user.email);
  list.innerHTML = mine.length ? mine.map((r) => `
    <li class="registration-item">
      <strong>${esc(r.eventName)}</strong>
      <p class="event-meta">${esc(r.studentName)}</p>
      <p class="event-meta">${esc(r.userEmail)}</p>
    </li>
  `).join("") : `<li class="empty-state">You have not registered for any events yet.</li>`;
}

function renderNotifications(user) {
  const list = byId("notificationList");
  if (!list) return;
  const mine = regs().filter((r) => r.userEmail === user.email).length;
  const notes = [
    `Logged in as ${user.name} (${user.email}).`,
    `${events().length} event(s) available in the portal.`,
    mine ? `You registered for ${mine} event(s).` : "You have not registered for any event yet.",
    isAdmin(user) ? "Admin can create and delete events." : "Students can register and participate online."
  ];
  list.innerHTML = notes.map((n) => `<li class="notification-item">${esc(n)}</li>`).join("");
}

function renderAnalytics(user) {
  const wrap = byId("analyticsCards");
  if (!wrap) return;
  const allEvents = events();
  const allRegs = regs();
  const mine = allRegs.filter((r) => r.userEmail === user.email).length;
  const upcoming = allEvents.filter((e) => new Date(e.date) >= new Date(new Date().setHours(0, 0, 0, 0))).length;
  const popular = allEvents.reduce((best, event) => {
    const count = registrationsForEvent(event.id).length;
    return count > best.count ? { name: event.name, count } : best;
  }, { name: "None", count: 0 });
  const filled = allEvents.reduce((sum, event) => sum + registrationsForEvent(event.id).length, 0);
  const totalCapacity = allEvents.reduce((sum, event) => sum + Number(event.capacity || 0), 0);
  const cards = [
    ["Published Events", allEvents.length, "Events visible to students"],
    ["Total Registrations", allRegs.length, "All student registrations"],
    ["My Registrations", mine, "Current user registrations"],
    ["Upcoming Events", upcoming, "Scheduled from today onward"],
    ["Most Popular", popular.name, `${popular.count} registration(s)`],
    ["Capacity Filled", `${filled}/${totalCapacity || 0}`, "Total seats filled vs capacity"]
  ];
  wrap.innerHTML = cards.map(([title, value, note]) => `
    <article class="analytics-card">
      <span class="muted-text">${esc(title)}</span>
      <strong>${esc(value)}</strong>
      <p class="event-meta">${esc(note)}</p>
    </article>
  `).join("");
}

function renderEventCards(targetId, list, user, allRegs) {
  const grid = byId(targetId);
  if (!grid) return;
  if (!list.length) {
    grid.innerHTML = `<div class="empty-state">No events in this section.</div>`;
    return;
  }
  grid.innerHTML = list.map((event) => {
    const eventRegs = allRegs.filter((r) => r.eventId === event.id);
    const isRegistered = eventRegs.some((r) => r.userEmail === user.email);
    const canDelete = isAdmin(user) || event.createdBy === user.email;
    const canEdit = isAdmin(user);
    const students = eventRegs.length ? eventRegs.map((r) => r.studentName).join(", ") : "No registrations yet";
    const isFull = eventRegs.length >= Number(event.capacity || 0);
    return `
      <article class="event-card">
        <p class="eyebrow">Event</p>
        <h3>${esc(event.name)}</h3>
        <p class="event-meta">${esc(formatDate(event.date))}</p>
        <p class="event-meta">${esc(event.venue)}</p>
        <p class="event-meta">Created by ${esc(event.createdByName || event.createdBy)}</p>
        <p class="event-meta">Registration Count: ${eventRegs.length}</p>
        <p class="event-meta">Students: ${esc(students)}</p>
        <div class="detail-chip-row">
          <span class="detail-chip">${esc(event.category)}</span>
          <span class="detail-chip">Capacity ${esc(event.capacity)}</span>
        </div>
        <p>${esc(event.description)}</p>
        ${isRegistered ? `<span class="success-chip">Registered</span>` : ""}
        ${isFull ? `<span class="success-chip">Event Full</span>` : ""}
        <div class="event-actions">
          <button type="button" class="primary-button" data-action="register" data-event-id="${esc(event.id)}" ${isRegistered || isFull ? "disabled" : ""}>${isRegistered ? "Registered" : isFull ? "Full" : "Register Now"}</button>
          ${canEdit ? `<button type="button" class="secondary-button" data-action="edit" data-event-id="${esc(event.id)}">Edit Event</button>` : ""}
          ${canDelete ? `<button type="button" class="secondary-button delete-button" data-action="delete" data-event-id="${esc(event.id)}">Delete Event</button>` : ""}
          ${(canDelete || canEdit) ? `<button type="button" class="ghost-button" data-action="download" data-event-id="${esc(event.id)}">Download Participants</button>` : ""}
        </div>
      </article>
    `;
  }).join("");
}

function renderEvents(user) {
  const allEvents = events().sort((a, b) => new Date(a.date) - new Date(b.date));
  const allRegs = regs();
  const search = byId("searchInput")?.value.trim().toLowerCase() || "";
  const category = byId("categoryFilter")?.value || "";
  const categories = [...new Set(allEvents.map((event) => event.category).filter(Boolean))].sort();
  const filter = byId("categoryFilter");
  if (filter) {
    const current = filter.value;
    filter.innerHTML = `<option value="">All categories</option>${categories.map((item) => `<option value="${esc(item)}">${esc(item)}</option>`).join("")}`;
    filter.value = current;
  }
  const filtered = allEvents.filter((event) => {
    const matchesSearch = !search || event.name.toLowerCase().includes(search);
    const matchesCategory = !category || event.category === category;
    return matchesSearch && matchesCategory;
  });
  const upcoming = filtered.filter((event) => !isPastEvent(event));
  const past = filtered.filter((event) => isPastEvent(event));
  renderEventCards("upcomingEventList", upcoming, user, allRegs);
  renderEventCards("pastEventList", past, user, allRegs);
}

function renderDashboard() {
  const user = currentUser();
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  renderHeader(user);
  renderEvents(user);
  renderMyRegistrations(user);
  renderNotifications(user);
  renderAnalytics(user);
  const formPanel = document.querySelector(".form-panel");
  if (byId("addEventButton")) {
    byId("addEventButton").disabled = !isAdmin(user);
    byId("addEventButton").style.opacity = isAdmin(user) ? "1" : "0.6";
  }
  if (formPanel) {
    formPanel.style.display = isAdmin(user) ? "block" : "none";
  }
  dashMessage(isAdmin(user) ? "Admin can create, edit, delete, filter, and monitor events." : "Student can view, search, filter, and register for events.");
}

function bindLoginPage() {
  byId("loginButton")?.addEventListener("click", login);
  byId("signupButton")?.addEventListener("click", signup);
  byId("password")?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") login();
  });
  authMessage("Students use their own account to register. Admin test login: admin@gmail.com / admin123");
}

function bindDashboardPage() {
  const eventsPanel = document.querySelector(".events-panel");
  byId("eventForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    addEvent();
  });
  byId("searchInput")?.addEventListener("input", renderDashboard);
  byId("categoryFilter")?.addEventListener("change", renderDashboard);
  eventsPanel?.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const action = button.dataset.action;
    const eventId = button.dataset.eventId;
    if (action === "register") registerEvent(eventId);
    if (action === "delete") deleteEvent(eventId);
    if (action === "edit") editEvent(eventId);
    if (action === "download") downloadParticipants(eventId);
  });
  byId("logoutButton")?.addEventListener("click", logout);
  renderDashboard();
}

document.addEventListener("DOMContentLoaded", () => {
  ensureAdmin();
  if (byId("loginButton")) bindLoginPage();
  if (byId("eventForm")) bindDashboardPage();
});

window.login = login;
window.signup = signup;
window.logout = logout;
window.editEvent = editEvent;
window.addEvent = addEvent;
window.registerEvent = registerEvent;
window.deleteEvent = deleteEvent;
