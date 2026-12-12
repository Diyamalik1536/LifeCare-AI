
import { useEffect, useState } from "react";
import Header from "../shared/Header";
import Sidebar from "../shared/Sidebar";
import {
  getSharedData,
  setSharedData,
} from "../sharedStorage";
import "./HealthRecords.css";

const INITIAL_RECORDS = [
  {
    id: 1,
    title: "Complete Blood Count (CBC)",
    type: "Lab Report",
    date: "02 Aug 2026",
    doctor: "Dr. Rahul Sharma",
    icon: "🧪",
  },
  {
    id: 2,
    title: "Chest X-Ray",
    type: "Imaging",
    date: "22 Jul 2026",
    doctor: "Dr. Amit Verma",
    icon: "🩻",
  },
  {
    id: 3,
    title: "Skin Allergy Test",
    type: "Lab Report",
    date: "10 Jul 2026",
    doctor: "Dr. Priya Mehta",
    icon: "🧪",
  },
  {
    id: 4,
    title: "ECG Report",
    type: "Cardiac",
    date: "28 Jun 2026",
    doctor: "Dr. Amit Verma",
    icon: "💓",
  },
  {
    id: 5,
    title: "General Checkup Summary",
    type: "Consultation Note",
    date: "15 Jun 2026",
    doctor: "Dr. Rahul Sharma",
    icon: "📝",
  },
];

function HealthRecords() {
  const [records, setRecords] = useState(INITIAL_RECORDS);
  const [prescriptions, setPrescriptions] = useState([]);
  const [sharedReports, setSharedReports] = useState([]);
  const [reportTitle, setReportTitle] = useState("");
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [customDoctor, setCustomDoctor] = useState("");

  // Receive shared data
  useEffect(() => {
    getSharedData("doctorPrescriptions", (data) => {
      setPrescriptions(Array.isArray(data) ? data : []);
    });

    getSharedData("patientReports", (data) => {
      const reports = Array.isArray(data) ? data : [];
      setSharedReports(reports);
    });
  }, []);

  // Add and share a new report
  const addReport = () => {
    const doctorName =
      selectedDoctor === "Other"
        ? customDoctor.trim()
        : selectedDoctor;

    if (!reportTitle.trim()) {
      alert("Please enter a report name.");
      return;
    }

    if (!doctorName) {
      alert("Please select or enter a doctor.");
      return;
    }

    const newReport = {
      id: Date.now(),
      title: reportTitle.trim(),
      type: "Lab Report",
      date: new Date().toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      doctor: doctorName,
      icon: "🧪",
    };

    const updatedRecords = [newReport, ...records];
    const updatedSharedReports = [...sharedReports, newReport];

    setRecords(updatedRecords);
    setSharedReports(updatedSharedReports);

    setSharedData("patientReports", updatedSharedReports);

    setReportTitle("");
    setSelectedDoctor("");
    setCustomDoctor("");
  };

  return (
    <div className="app-layout">
      <Sidebar />

      <main className="main-content">
        <Header title="Health Records" />

        <section className="records-page">

          {/* Page heading */}
          <div className="page-header">
            <h1>Health Records</h1>
            <p>
              All your medical reports and history in one place
            </p>
          </div>

          {/* Filter */}
          <div className="filter-row">
            <button className="filter-chip active">
              All
            </button>
          </div>

          {/* Add report form */}
          <div className="add-report-form">
            <input
              type="text"
              placeholder="Enter medical report name"
              value={reportTitle}
              onChange={(e) => setReportTitle(e.target.value)}
            />

            <select
              value={selectedDoctor}
              onChange={(e) => {
                setSelectedDoctor(e.target.value);
                setCustomDoctor("");
              }}
            >
              <option value="">Select Doctor</option>
              <option value="Dr. Rahul Sharma">
                Dr. Rahul Sharma
              </option>
              <option value="Dr. Amit Verma">
                Dr. Amit Verma
              </option>
              <option value="Dr. Priya Mehta">
                Dr. Priya Mehta
              </option>
              <option value="Other">
                Other (Enter manually)
              </option>
            </select>

            {selectedDoctor === "Other" && (
              <input
                type="text"
                placeholder="Enter doctor's name"
                value={customDoctor}
                onChange={(e) => setCustomDoctor(e.target.value)}
              />
            )}

            <button
              className="btn btn-primary add-report-btn"
              onClick={addReport}
            >
              + Add Report
            </button>
          </div>

          {/* Medical records */}
          <div className="records-list">
            {records.map((record) => (
              <div
                className="surface-card record-card"
                key={record.id}
              >
                <div className="record-icon">
                  {record.icon}
                </div>

                <div className="record-info">
                  <h3>{record.title}</h3>
                  <p>
                    {record.type} · {record.doctor}
                  </p>
                </div>

                <div className="record-date">
                  {record.date}
                </div>

                <button className="btn btn-secondary">
                  View
                </button>
              </div>
            ))}

            {records.length === 0 && (
              <p className="records-empty">
                No records available.
              </p>
            )}
          </div>

          {/* Prescriptions from Doctor Portal */}
          <div className="prescriptions-section">
            <h2>My Prescriptions</h2>

            {prescriptions.length === 0 ? (
              <p>No prescriptions available.</p>
            ) : (
              prescriptions.map((prescription) => (
                <div
                  className="surface-card record-card"
                  key={prescription.id}
                >
                  <div className="record-icon">
                    💊
                  </div>

                  <div className="record-info">
                    <h3>{prescription.patient}</h3>

                    <p>
                      Prescription · {prescription.date}
                    </p>

                    {prescription.medicines?.map(
                      (medicine, index) => (
                        <p key={index}>
                          {medicine.name} — {medicine.dosage}
                          {medicine.frequency
                            ? ` · ${medicine.frequency}`
                            : ""}
                          {medicine.duration
                            ? ` · ${medicine.duration}`
                            : ""}
                        </p>
                      )
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

        </section>
      </main>
    </div>
  );
}

export default HealthRecords;
