import { useMemo, useState } from "react";
import Header from "../shared/Header";
import Sidebar from "../shared/Sidebar";
import Modal from "../shared/Modal";
import ConfirmModal from "../shared/ConfirmModal";
import { useToast } from "../shared/Toast";
import { getQueueInfo, getLocalDateString, sortQueue } from "../queue/queueUtils";
import {
  DOCTORS,
  TIME_SLOTS,
  OPEN_STATUSES,
  formatDate,
  formatTime,
  getAppointmentTab,
  getSlotIssue,
  matchesSearch,
  validateBooking,
  validateSlot,
} from "./appointmentUtils";
import "./Appointments.css";

const TABS = [
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "closed", label: "Cancelled / Missed" },
];

const EMPTY_FORM = {
  patientName: "",
  doctor: "",
  specialization: "",
  date: "",
  time: "",
  mode: "Hospital Visit",
  symptoms: "",
};

function QueueBadge({ item, info }) {
  if (item.token == null) return null;
  let text = `Queue token #${item.token}`;
  let cls = "queue-badge";
  if (info) {
    if (info.inConsultation) {
      text += " · It's your turn — in consultation now";
      cls += " serving";
    } else if (info.ahead === 0) {
      text += " · You are next";
      cls += " next";
    } else {
      text += ` · ${info.ahead} patient${info.ahead === 1 ? "" : "s"} ahead of you`;
    }
    if (info.nowServing && !info.inConsultation) text += ` · Now serving #${info.nowServing}`;
  } else if (item.status === "Completed") text += " · Consultation done";
  else if (item.status === "Cancelled") text += " · Left the queue";
  return <p className={cls}>🎟️ {text}</p>;
}

// Position of a pending request in the doctor's queue (first come, first served)
function getQueuePosition(appointment, appointments) {
  return appointments.filter(
    (item) =>
      item.status === "Pending" &&
      item.doctor === appointment.doctor &&
      (item.requestedAt || 0) <= (appointment.requestedAt || 0)
  ).length;
}

function FieldError({ message }) {
  return message ? <span className="field-error" role="alert">{message}</span> : null;
}

function slotLabel(time, issue) {
  if (issue === "booked") return `${formatTime(time)} — booked`;
  if (issue === "past") return `${formatTime(time)} — passed`;
  return formatTime(time);
}

function Appointments({ appointments, addAppointment, rescheduleAppointment, cancelAppointment }) {
  const toast = useToast();

  // list controls
  const [activeTab, setActiveTab] = useState("upcoming");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modeFilter, setModeFilter] = useState("All");

  // booking
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [pendingBooking, setPendingBooking] = useState(null);

  // reschedule / cancel
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [editForm, setEditForm] = useState({ date: "", time: "" });
  const [editErrors, setEditErrors] = useState({});
  const [cancelTarget, setCancelTarget] = useState(null);

  /* ---------- derived list ---------- */

  const today = getLocalDateString();

  const tabCounts = useMemo(() => {
    const counts = { upcoming: 0, completed: 0, closed: 0 };
    appointments.forEach((item) => {
      counts[getAppointmentTab(item, today)] += 1;
    });
    return counts;
  }, [appointments, today]);

  const tabItems = useMemo(
    () => appointments.filter((item) => getAppointmentTab(item, today) === activeTab),
    [appointments, activeTab, today]
  );

  const statusOptions = useMemo(
    () => ["All", ...Array.from(new Set(tabItems.map((item) => item.status)))],
    [tabItems]
  );
  // if the chosen status no longer exists in this tab (e.g. last one was cancelled), fall back to All
  const effectiveStatus = statusOptions.includes(statusFilter) ? statusFilter : "All";

  const visibleAppointments = useMemo(() => {
    const filtered = tabItems.filter(
      (item) =>
        (effectiveStatus === "All" || item.status === effectiveStatus) &&
        (modeFilter === "All" || (item.mode || "Hospital Visit") === modeFilter) &&
        matchesSearch(item, search)
    );
    const sorted = sortQueue(filtered); // date, then queue token (oldest first)
    return activeTab === "upcoming" ? sorted : sorted.reverse(); // history: newest first
  }, [tabItems, effectiveStatus, modeFilter, search, activeTab]);

  const hasActiveFilters = search.trim() !== "" || effectiveStatus !== "All" || modeFilter !== "All";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setModeFilter("All");
  };

  const changeTab = (tab) => {
    setActiveTab(tab);
    setStatusFilter("All");
  };

  /* ---------- booking ---------- */

  const setField = (field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "doctor") {
        next.specialization = DOCTORS.find((doctor) => doctor.name === value)?.specialization || "";
      }
      return next;
    });
    // clear this field's error as soon as the user edits it (slot errors depend on doctor/date too)
    setFormErrors((current) => {
      if (!current[field] && !current.time) return current;
      const next = { ...current, [field]: undefined };
      if (field === "doctor" || field === "date") next.time = undefined;
      return next;
    });
  };

  const handleBookSubmit = (event) => {
    event.preventDefault();
    const errors = validateBooking(form, appointments);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setPendingBooking({ ...form, patientName: form.patientName.trim() });
  };

  const confirmBooking = () => {
    // re-check: the shared queue may have changed while the dialog was open
    const errors = validateSlot(pendingBooking, appointments);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      setPendingBooking(null);
      toast.error(errors.time || errors.date);
      return;
    }

    addAppointment(pendingBooking);
    setPendingBooking(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setShowBookingForm(false);
    changeTab("upcoming");
    clearFilters();
    toast.success(`Request sent to ${pendingBooking.doctor}. You have joined the queue.`);
  };

  const toggleBookingForm = () => {
    setShowBookingForm((current) => !current);
    setFormErrors({});
  };

  /* ---------- reschedule ---------- */

  const openReschedule = (appointment) => {
    setRescheduleTarget(appointment);
    // default to today if the old date has passed
    setEditForm({
      date: appointment.date < today ? today : appointment.date,
      time: appointment.time,
    });
    setEditErrors({});
  };

  const closeReschedule = () => {
    setRescheduleTarget(null);
    setEditErrors({});
  };

  const confirmReschedule = () => {
    const errors = validateSlot(
      { doctor: rescheduleTarget.doctor, ...editForm },
      appointments,
      rescheduleTarget.id
    );

    if (
      !errors.date &&
      !errors.time &&
      editForm.date === rescheduleTarget.date &&
      editForm.time === rescheduleTarget.time
    ) {
      errors.time = "Choose a different date or time to reschedule.";
    }

    if (Object.keys(errors).length > 0) {
      setEditErrors(errors);
      return;
    }

    rescheduleAppointment(rescheduleTarget.id, editForm.date, editForm.time);
    toast.success(
      `Rescheduled to ${formatDate(editForm.date)} at ${formatTime(editForm.time)}. Waiting for the doctor to confirm.`
    );
    closeReschedule();
    changeTab("upcoming");
  };

  /* ---------- cancel ---------- */

  const confirmCancel = () => {
    cancelAppointment(cancelTarget.id);
    toast.success(`Appointment with ${cancelTarget.doctor} cancelled.`);
    setCancelTarget(null);
  };

  /* ---------- render ---------- */

  const emptyTitle = {
    upcoming: "No upcoming appointments",
    completed: "No completed appointments yet",
    closed: "No cancelled or missed appointments",
  }[activeTab];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Header title="Appointments" />

        <section className="appointments-page">
          <div className="page-header appt-page-header">
            <div>
              <h1>Smart Appointment Booking</h1>
              <p>Book, view, reschedule and manage your doctor appointments.</p>
            </div>
            <button className="btn btn-primary" type="button" onClick={toggleBookingForm}>
              {showBookingForm ? "Close Form" : "+ Book Appointment"}
            </button>
          </div>

          {showBookingForm && (
            <form className="surface-card book-form" onSubmit={handleBookSubmit} noValidate>
              <div className="form-heading">
                <div>
                  <h2>Book a new appointment</h2>
                  <p>You will be added to the end of the doctor's queue for that day.</p>
                </div>
                <span className="form-step">NEW BOOKING</span>
              </div>

              <div className="booking-grid">
                <label className={formErrors.patientName ? "has-error" : ""}>
                  Patient name <span className="required-mark">*</span>
                  <input
                    type="text"
                    value={form.patientName}
                    onChange={(event) => setField("patientName", event.target.value)}
                    placeholder="Enter patient name"
                    maxLength={80}
                    aria-invalid={Boolean(formErrors.patientName)}
                  />
                  <FieldError message={formErrors.patientName} />
                </label>

                <label className={formErrors.doctor ? "has-error" : ""}>
                  Select doctor <span className="required-mark">*</span>
                  <select
                    value={form.doctor}
                    onChange={(event) => setField("doctor", event.target.value)}
                    aria-invalid={Boolean(formErrors.doctor)}
                  >
                    <option value="">Choose a doctor</option>
                    {DOCTORS.map((doctor) => (
                      <option key={doctor.name} value={doctor.name}>
                        {doctor.name} — {doctor.specialization}
                      </option>
                    ))}
                  </select>
                  <FieldError message={formErrors.doctor} />
                </label>

                <label className={formErrors.date ? "has-error" : ""}>
                  Appointment date <span className="required-mark">*</span>
                  <input
                    type="date"
                    value={form.date}
                    min={today}
                    onChange={(event) => setField("date", event.target.value)}
                    aria-invalid={Boolean(formErrors.date)}
                  />
                  <FieldError message={formErrors.date} />
                </label>

                <label className={formErrors.time ? "has-error" : ""}>
                  Time slot <span className="required-mark">*</span>
                  <select
                    value={form.time}
                    onChange={(event) => setField("time", event.target.value)}
                    aria-invalid={Boolean(formErrors.time)}
                  >
                    <option value="">Choose a time</option>
                    {TIME_SLOTS.map((time) => {
                      const issue = getSlotIssue(time, form, appointments);
                      return (
                        <option key={time} value={time} disabled={Boolean(issue)}>
                          {slotLabel(time, issue)}
                        </option>
                      );
                    })}
                  </select>
                  <FieldError message={formErrors.time} />
                </label>

                <label className={`booking-mode-field ${formErrors.mode ? "has-error" : ""}`}>
                  Consultation mode <span className="required-mark">*</span>
                  <select value={form.mode} onChange={(event) => setField("mode", event.target.value)}>
                    <option>Hospital Visit</option>
                    <option>Online Consultation</option>
                  </select>
                  <FieldError message={formErrors.mode} />
                </label>
              </div>

              <label className={`booking-mode-field ${formErrors.symptoms ? "has-error" : ""}`}>
                Reason / symptoms (shown to the doctor)
                <textarea
                  value={form.symptoms}
                  onChange={(event) => setField("symptoms", event.target.value)}
                  placeholder="e.g. fever since 2 days, headache"
                  rows={2}
                  maxLength={300}
                />
                <span className="field-hint">{form.symptoms.length}/300</span>
                <FieldError message={formErrors.symptoms} />
              </label>

              <div className="booking-form-footer">
                <p><span className="required-mark">*</span> Required fields</p>
                <button className="btn btn-primary" type="submit">Review &amp; Book</button>
              </div>
            </form>
          )}

          <div className="appointment-summary-row">
            <div>
              <h2>Your appointments</h2>
              <p>{appointments.length} appointment{appointments.length === 1 ? "" : "s"} saved</p>
            </div>
          </div>

          <div className="appt-tabs" role="tablist" aria-label="Appointment categories">
            {TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.key}
                className={`appt-tab ${activeTab === tab.key ? "active" : ""}`}
                onClick={() => changeTab(tab.key)}
              >
                {tab.label}
                <span className="appt-tab-count">{tabCounts[tab.key]}</span>
              </button>
            ))}
          </div>

          <div className="appt-toolbar">
            <div className="appt-search">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by doctor, specialty, patient, symptoms, date…"
                aria-label="Search appointments"
              />
            </div>
            <select
              value={effectiveStatus}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter by status"
            >
              {statusOptions.map((status) => (
                <option key={status} value={status}>
                  {status === "All" ? "All statuses" : status}
                </option>
              ))}
            </select>
            <select
              value={modeFilter}
              onChange={(event) => setModeFilter(event.target.value)}
              aria-label="Filter by consultation mode"
            >
              <option value="All">All modes</option>
              <option value="Hospital Visit">Hospital Visit</option>
              <option value="Online Consultation">Online Consultation</option>
            </select>
            {hasActiveFilters && (
              <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>

          {hasActiveFilters && (
            <p className="appt-result-count" role="status">
              Showing {visibleAppointments.length} of {tabItems.length}
            </p>
          )}

          <div className="appointments-list">
            {visibleAppointments.map((appointment) => {
              const isOpen = OPEN_STATUSES.includes(appointment.status);
              const datePassed = isOpen && appointment.date < today;

              return (
                <article className="surface-card appt-card" key={appointment.id}>
                  <div className="appt-main">
                    <div className="doctor-icon" aria-hidden="true">👨‍⚕️</div>
                    <div className="appt-info">
                      <h3>{appointment.doctor}</h3>
                      <p>{appointment.specialization || "General Consultation"}</p>
                      <div className="appt-meta">
                        <span>📅 {formatDate(appointment.date)}</span>
                        <span>🕒 {formatTime(appointment.time)}</span>
                        <span>📍 {appointment.mode || "Hospital Visit"}</span>
                      </div>
                      {appointment.status === "Pending" && !datePassed && (
                        <p className="queue-note">
                          ⏳ Waiting for the doctor · Queue position #{getQueuePosition(appointment, appointments)}
                        </p>
                      )}
                      {datePassed && (
                        <p className="queue-note rejected">
                          This appointment date has passed. Reschedule it or cancel it.
                        </p>
                      )}
                      {appointment.status === "Rejected" && (
                        <p className="queue-note rejected">
                          The doctor could not accept this request. Please book another slot.
                        </p>
                      )}
                      <QueueBadge item={appointment} info={getQueueInfo(appointments, appointment)} />
                      {appointment.patientName && appointment.patientName !== "User" && (
                        <p className="patient-name">Patient: {appointment.patientName}</p>
                      )}
                    </div>
                    <span className={`status-pill ${String(appointment.status).toLowerCase()}`}>
                      {appointment.status}
                    </span>
                  </div>

                  {isOpen && (
                    <div className="appt-actions">
                      <button type="button" className="btn btn-secondary" onClick={() => openReschedule(appointment)}>
                        Reschedule
                      </button>
                      <button type="button" className="btn btn-danger" onClick={() => setCancelTarget(appointment)}>
                        Cancel Appointment
                      </button>
                    </div>
                  )}
                </article>
              );
            })}

            {visibleAppointments.length === 0 && (
              <div className="surface-card appt-empty">
                <div className="empty-calendar">📅</div>
                {hasActiveFilters ? (
                  <>
                    <h3>No appointments match your search</h3>
                    <p>Try a different keyword or clear the filters.</p>
                    <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                      Clear filters
                    </button>
                  </>
                ) : (
                  <>
                    <h3>{emptyTitle}</h3>
                    <p>
                      {activeTab === "upcoming"
                        ? "Book an appointment with a doctor to see it listed here."
                        : "Appointments will appear here once they move to this list."}
                    </p>
                    {activeTab === "upcoming" && (
                      <button type="button" className="btn btn-primary" onClick={() => setShowBookingForm(true)}>
                        Book Appointment
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Confirm booking */}
      <ConfirmModal
        open={Boolean(pendingBooking)}
        title="Confirm your booking"
        message="Please check the details below. The request goes to the doctor and you join the end of their queue."
        confirmLabel="Confirm Booking"
        cancelLabel="Edit Details"
        onConfirm={confirmBooking}
        onCancel={() => setPendingBooking(null)}
      >
        {pendingBooking && (
          <dl className="lc-modal-summary">
            <dt>Patient</dt><dd>{pendingBooking.patientName}</dd>
            <dt>Doctor</dt><dd>{pendingBooking.doctor} ({pendingBooking.specialization})</dd>
            <dt>Date</dt><dd>{formatDate(pendingBooking.date)}</dd>
            <dt>Time</dt><dd>{formatTime(pendingBooking.time)}</dd>
            <dt>Mode</dt><dd>{pendingBooking.mode}</dd>
            {pendingBooking.symptoms.trim() && (<><dt>Reason</dt><dd>{pendingBooking.symptoms.trim()}</dd></>)}
          </dl>
        )}
      </ConfirmModal>

      {/* Reschedule */}
      <Modal
        open={Boolean(rescheduleTarget)}
        title="Reschedule appointment"
        onClose={closeReschedule}
        footer={
          <>
            <button type="button" className="lc-btn lc-btn-secondary" onClick={closeReschedule}>
              Keep Current
            </button>
            <button type="button" className="lc-btn lc-btn-primary" onClick={confirmReschedule}>
              Confirm Reschedule
            </button>
          </>
        }
      >
        {rescheduleTarget && (
          <>
            <p className="lc-modal-text">
              {rescheduleTarget.doctor} · currently {formatDate(rescheduleTarget.date)} at{" "}
              {formatTime(rescheduleTarget.time)}. After rescheduling, the doctor must confirm
              again and you join the end of the queue for the new date.
            </p>
            <div className="lc-modal-form">
              <label className={editErrors.date ? "has-error" : ""}>
                New date
                <input
                  type="date"
                  min={today}
                  value={editForm.date}
                  onChange={(event) => {
                    setEditForm((current) => ({ ...current, date: event.target.value }));
                    setEditErrors({});
                  }}
                />
                <FieldError message={editErrors.date} />
              </label>
              <label className={editErrors.time ? "has-error" : ""}>
                New time
                <select
                  value={editForm.time}
                  onChange={(event) => {
                    setEditForm((current) => ({ ...current, time: event.target.value }));
                    setEditErrors({});
                  }}
                >
                  {TIME_SLOTS.map((time) => {
                    const issue = getSlotIssue(
                      time,
                      { doctor: rescheduleTarget.doctor, date: editForm.date },
                      appointments,
                      rescheduleTarget.id
                    );
                    return (
                      <option key={time} value={time} disabled={Boolean(issue)}>
                        {slotLabel(time, issue)}
                      </option>
                    );
                  })}
                </select>
                <FieldError message={editErrors.time} />
              </label>
            </div>
          </>
        )}
      </Modal>

      {/* Cancel */}
      <ConfirmModal
        open={Boolean(cancelTarget)}
        title="Cancel this appointment?"
        message={
          cancelTarget
            ? `Your appointment with ${cancelTarget.doctor} on ${formatDate(cancelTarget.date)} at ${formatTime(cancelTarget.time)} will be cancelled and you will leave the queue. This cannot be undone.`
            : ""
        }
        confirmLabel="Yes, Cancel Appointment"
        cancelLabel="Keep Appointment"
        tone="danger"
        onConfirm={confirmCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
}

export default Appointments;