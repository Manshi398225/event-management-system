const firebaseConfig = {
  apiKey: "AIzaSyA2XLHXORnh9fFNz46pq9wVB0xV6Ttd_q4",
  authDomain: "event-management-system-3597e.firebaseapp.com",
  projectId: "event-management-system-3597e"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();
const ADMIN_EMAIL = "admin@gmail.com";

const byId = (id) => document.getElementById(id);

function setMessage(message, isError = false) {
  const messageBox = byId("authMessage");
  if (!messageBox) return;
  messageBox.textContent = message;
  messageBox.style.color = isError ? "#8c3f1f" : "#1f6c63";
}

function getAuthValues() {
  return {
    email: byId("email")?.value.trim() || "",
    password: byId("password")?.value || ""
  };
}

function signup() {
  const { email, password } = getAuthValues();
  if (!email || !password) {
    setMessage("Enter both email and password.", true);
    return;
  }

  auth.createUserWithEmailAndPassword(email, password)
    .then(() => {
      setMessage("Account created successfully. Redirecting...");
      window.location = "dashboard.html";
    })
    .catch((error) => setMessage(error.message, true));
}

function login() {
  const { email, password } = getAuthValues();
  if (!email || !password) {
    setMessage("Enter both email and password.", true);
    return;
  }

  auth.signInWithEmailAndPassword(email, password)
    .then(() => {
      setMessage("Login successful. Redirecting...");
      window.location = "dashboard.html";
    })
    .catch((error) => setMessage(error.message, true));
}

function logout() {
  auth.signOut().then(() => {
    window.location = "login.html";
  });
}

// ADD EVENT
function addEvent() {
if (!auth.currentUser || auth.currentUser.email !== ADMIN_EMAIL) {
alert("Only admin can add events!");
return;
}

db.collection("events").add({
name: eventName.value,
date: eventDate.value,
venue: eventVenue.value
}).then(() => {
alert("Event added successfully");
loadEvents();
});
}

// LOAD EVENTS
function loadEvents() {
const list = document.getElementById("eventList");
if (!list) return;

list.innerHTML = "";

db.collection("events").get().then(snapshot => {
snapshot.forEach(doc => {
const data = doc.data();

```
  const li = document.createElement("li");

  li.innerHTML =
    "<b>" + data.name + "</b><br>" +
    "📅 " + data.date + "<br>" +
    "📍 " + data.venue + "<br>" +
    "<button onclick=\"registerEvent('" + data.name + "')\">Register</button>";

  list.appendChild(li);
});
```

});
}

// REGISTER
function registerEvent(name) {
if (!auth.currentUser) {
alert("Please login first!");
return;
}

db.collection("registrations").add({
event: name,
user: auth.currentUser.email
}).then(() => alert("Registered successfully"));
}

// LOAD ON START
window.onload = loadEvents;
