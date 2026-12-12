import { getLocalDateString } from "../queue/queueUtils";

export const DOCTORS = [
  { name: "Dr. Rahul Sharma", specialization: "General Physician" },
  { name: "Dr. Priya Mehta", specialization: "Dermatologist" },
  { name: "Dr. Amit Verma", specialization: "Cardiologist" },
  { name: "Dr. Neha Kapoor", specialization: "Pediatrician" },
  { name: "Dr. Arjun Singh", specialization: "Orthopedic" },
];

export const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
  "14:00", "14:30", "15:00", "15:30", "16:00", "16:30",
];

// Statuses that mean "still open" (patient can reschedule / cancel)
export const OPEN_STATUSES = ["Pending", "Confirmed", "Upcoming"];

/* ---------- Formatting ---------- */

export function formatDate(dateValue) {
  if (!dateValue) return "Date not selected";
  const date = new Date(`${dateValue}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateValue;
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function formatTime(timeValue) {
  if (!timeValue) return "";
  const [hour, minute] = timeValue.split(":").map(Number);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return timeValue;
  const date = new Date();
  date.setHours(hour, minute, 0, 0);
  return date.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

/* ---------- Tabs / categories ---------- */

export function isCompleted(appointment) {
  return appointment.status === "Completed";
}

// Open request whose date is today or later.
// (Date only, not time: the doctor works a queue, so a patient can still be seen after their slot.)
export function isUpcoming(appointment, today = getLocalDateString()) {
  return OPEN_STATUSES.includes(appointment.status) && (appointment.date || "") >= today;
}

// "upcoming" | "completed" | "closed" (cancelled, rejected, or open but the date has passed)
export function getAppointmentTab(appointment, today = getLocalDateString()) {
  if (isCompleted(appointment)) return "completed";
  if (isUpcoming(appointment, today)) return "upcoming";
  return "closed";
}

/* ---------- Dashboard statistics ---------- */

export function getAppointmentStats(appointments) {
  const today = getLocalDateString();
  const upcomingList = appointments
    .filter((item) => isUpcoming(item, today))
    .sort(
      (a, b) =>
        (a.date || "").localeCompare(b.date || "") ||
        (a.time || "").localeCompare(b.time || "")
    );

  return {
    total: appointments.length,
    upcoming: upcomingList.length,
    pending: appointments.filter((item) => item.status === "Pending").length,
    completed: appointments.filter(isCompleted).length,
    cancelled: appointments.filter((item) => item.status === "Cancelled").length,
    nextAppointment: upcomingList[0] || null,
  };
}

/* ---------- Search ---------- */

// Every word typed must appear somewhere in the appointment's searchable text.
export function matchesSearch(appointment, query) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;

  const haystack = [
    appointment.doctor,
    appointment.specialization,
    appointment.patientName,
    appointment.symptoms,
    appointment.mode,
    appointment.status,
    appointment.date,
    formatDate(appointment.date),
    formatTime(appointment.time),
    appointment.token != null ? `token ${appointment.token}` : "",
  ]
    .join(" ")
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

/* ---------- Validation ---------- */

function currentTimeString() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

// "past" | "booked" | null for one time slot
export function getSlotIssue(time, { doctor, date }, appointments, ignoreId = null) {
  if (date && date === getLocalDateString() && time < currentTimeString()) return "past";

  if (doctor && date) {
    const taken = appointments.some(
      (other) =>
        other.id !== ignoreId &&
        OPEN_STATUSES.includes(other.status) &&
        other.doctor === doctor &&
        other.date === date &&
        other.time === time
    );
    if (taken) return "booked";
  }
  return null;
}

// Validates date + time (+ doctor clash). Returns { date?, time? } error messages.
export function validateSlot({ doctor, date, time }, appointments, ignoreId = null) {
  const errors = {};

  if (!date) errors.date = "Please select a date.";
  else if (Number.isNaN(new Date(`${date}T00:00:00`).getTime())) errors.date = "Enter a valid date.";
  else if (date < getLocalDateString()) errors.date = "Date cannot be in the past.";

  if (!time) errors.time = "Please select a time slot.";
  else if (!TIME_SLOTS.includes(time)) errors.time = "Choose one of the available time slots.";

  if (!errors.date && !errors.time) {
    const issue = getSlotIssue(time, { doctor, date }, appointments, ignoreId);
    if (issue === "past") errors.time = "That time has already passed today. Pick a later slot.";
    if (issue === "booked") errors.time = "This doctor is already booked at that time. Pick another slot.";
  }

  return errors;
}

// Validates the whole booking form. Returns an errors object (empty = valid).
export function validateBooking(values, appointments) {
  const errors = {};
  const name = (values.patientName || "").trim();

  if (!name) errors.patientName = "Patient name is required.";
  else if (name.length < 2) errors.patientName = "Name must be at least 2 characters.";
  else if (!/^\p{L}[\p{L}\p{M}\s.'-]*$/u.test(name)) {
    errors.patientName = "Use letters, spaces, . ' or - only.";
  }

  if (!values.doctor) errors.doctor = "Please choose a doctor.";
  if (!values.mode) errors.mode = "Please choose a consultation mode.";

  if ((values.symptoms || "").length > 300) {
    errors.symptoms = "Keep this under 300 characters.";
  }

  return { ...errors, ...validateSlot(values, appointments) };
}