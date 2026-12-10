import { useState, useEffect, useMemo, useRef } from "react";
import Header from "../components/Header.jsx";
import "../styles/smartQueue.css";
import {
  getDoctorQueue,
  getLocalDateString,
  mergeQueues,
} from "../queue/queueUtils";

import {
  loadLocalQueue,
  saveLocalQueue,
  connectBridge,
} from "../queue/sharedStorage";

const DOCTORS = [
  "Dr. Rahul Sharma",
  "Dr. Priya Mehta",
  "Dr. Amit Verma",
  "Dr. Neha Kapoor",
  "Dr. Arjun Singh",
];

function SmartQueue() {
  const [appointments, setAppointments] = useState(loadLocalQueue);
  const [doctor, setDoctor] = useState(DOCTORS[0]);
  const [date, setDate] = useState(getLocalDateString);
  const bridgeRef = useRef(null);

  // Connect with shared storage
  useEffect(() => {
    if (!bridgeRef.current) {
      bridgeRef.current = connectBridge((remoteItems) => {
        setAppointments((previous) =>
          mergeQueues(previous, remoteItems)
        );
      });

      bridgeRef.current.push(loadLocalQueue());
    }
  }, []);

  // Save appointments locally
  useEffect(() => {
    saveLocalQueue(appointments);
  }, [appointments]);

  // Filter appointments by doctor and date
  const dailyAppointments = useMemo(() => {
    return appointments.filter(
      (item) => item.doctor === doctor && item.date === date
    );
  }, [appointments, doctor, date]);

  // FIFO queue
  const queue = useMemo(() => {
    return getDoctorQueue(appointments, doctor, date);
  }, [appointments, doctor, date]);

  // Waiting patients
  const waiting = useMemo(() => {
    return queue.filter(
      (item) => item.queueStatus === "Waiting"
    );
  }, [queue]);

  // Current patient
  const serving = queue.find(
    (item) => item.queueStatus === "In Consultation"
  );

  // Completed patients
  const completed = dailyAppointments.filter(
    (item) => item.status === "Completed"
  );

  // Update appointment and synchronize
  function updatePatient(id, changes) {
    const updated = appointments.map((item) =>
      item.id === id
        ? {
            ...item,
            ...changes,
            updatedAt: Date.now(),
          }
        : item
    );

    setAppointments(updated);
    saveLocalQueue(updated);
    bridgeRef.current?.push(updated);
  }

  // Start next patient according to FIFO
  function startConsultation() {
    if (serving || waiting.length === 0) return;

    const nextPatient = waiting[0];

    updatePatient(nextPatient.id, {
      status: "Confirmed",
      queueStatus: "In Consultation",
    });
  }

  // Complete current consultation
  function completeConsultation() {
    if (!serving) return;

    updatePatient(serving.id, {
      status: "Completed",
      queueStatus: "Completed",
    });
  }

  return (
    <div>
      <Header pageTitle="Smart Queue" />

      <div className="page-inner">
        <p className="eyebrow-text">PATIENT MANAGEMENT</p>

        <h1 className="page-heading">Smart Queue</h1>

        <p className="page-subheading">
          Manage patient tokens and consultations in FIFO order.
        </p>

        {/* Doctor and date selection */}
        <div className="sq-filters">
          <div>
            <label>Select Doctor</label>

            <select
              value={doctor}
              onChange={(e) => setDoctor(e.target.value)}
            >
              {DOCTORS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Select Date</label>

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
        </div>

        {/* Statistics */}
        <div className="sq-stats">
          <div className="sq-stat">
            <p>Total Patients</p>
            <h2>{dailyAppointments.length}</h2>
          </div>

          <div className="sq-stat sq-waiting">
            <p>Waiting</p>
            <h2>{waiting.length}</h2>
          </div>

          <div className="sq-stat sq-serving">
            <p>In Consultation</p>
            <h2>{serving ? 1 : 0}</h2>
          </div>

          <div className="sq-stat sq-completed">
            <p>Completed</p>
            <h2>{completed.length}</h2>
          </div>
        </div>

        {/* Current consultation */}
        <div className="sq-card">
          <h2>Now Serving</h2>

          {serving ? (
            <div className="sq-current">
              <div className="sq-token">
                #{serving.token}
              </div>

              <div className="sq-patient-info">
                <h3>{serving.patientName || "Patient"}</h3>
                <p>{serving.symptoms || "General consultation"}</p>
                <span className="sq-badge serving">
                  In Consultation
                </span>
              </div>

              <button
                className="sq-btn sq-btn-success"
                onClick={completeConsultation}
              >
                Complete Consultation
              </button>
            </div>
          ) : (
            <div className="sq-empty">
              No consultation in progress.
            </div>
          )}
        </div>

        {/* Waiting queue */}
        <div className="sq-card">
          <div className="sq-card-header">
            <div>
              <h2>Patient Queue</h2>
              <p>First Come, First Served</p>
            </div>

            <button
              className="sq-btn sq-btn-primary"
              onClick={startConsultation}
              disabled={Boolean(serving) || waiting.length === 0}
            >
              Start Next Consultation
            </button>
          </div>

          {waiting.length === 0 ? (
            <div className="sq-empty">
              No patients waiting in the queue.
            </div>
          ) : (
            waiting.map((patient, index) => (
              <div className="sq-patient-row" key={patient.id}>
                <div className="sq-token">
                  #{patient.token}
                </div>

                <div className="sq-patient-info">
                  <h3>{patient.patientName || "Patient"}</h3>

                  <p>
                    {patient.symptoms || "General consultation"}
                  </p>

                  <p>Appointment time: {patient.time}</p>
                </div>

                <span>Position {index + 1}</span>

                <span className="sq-badge waiting">
                  Waiting
                </span>
              </div>
            ))
          )}
        </div>

        {/* Completed consultations */}
        <div className="sq-card">
          <h2>Completed Consultations</h2>

          {completed.length === 0 ? (
            <div className="sq-empty">
              No completed consultations yet.
            </div>
          ) : (
            completed.map((patient) => (
              <div className="sq-patient-row" key={patient.id}>
                <div className="sq-token">
                  #{patient.token}
                </div>

                <div className="sq-patient-info">
                  <h3>{patient.patientName || "Patient"}</h3>
                </div>

                <span className="sq-badge completed">
                  Completed
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export default SmartQueue;