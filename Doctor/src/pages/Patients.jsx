
import { useEffect, useState } from 'react'
import Header from '../components/Header.jsx'
import PatientCard from '../components/PatientCard.jsx'
import { patients } from '../data/patients.js'
import { getSharedData } from '../sharedStorage.js'
import '../styles/patients.css'

function Patients() {
  const [patientReports, setPatientReports] = useState([])

  useEffect(() => {
    getSharedData('patientReports', (data) => {
      try {
        const parsed =
          typeof data === 'string' ? JSON.parse(data) : data

        setPatientReports(Array.isArray(parsed) ? parsed : [])
      } catch (error) {
        console.error('Could not read patient reports:', error)
      }
    })
  }, [])

  return (
    <div>
      <Header pageTitle="Patients" />

      <div className="page-inner">
        <div className="patients-top">
          <div>
            <p className="eyebrow-text">PATIENT MANAGEMENT</p>
            <h1 className="page-heading">Patients</h1>
            <p className="page-subheading">
              View and manage patient information and medical history.
            </p>
          </div>

          <p className="total-patients-text">
            <span className="total-patients-number">{patients.length}</span>{' '}
            Total Patients
          </p>
        </div>

        <div className="patients-records-card">
          <div className="patients-records-header">
            <div>
              <h3 className="card-title">Patient Records</h3>
              <p className="card-subtitle">
                View patient details and medical history.
              </p>
            </div>
          </div>

          <div className="patients-grid">
            {patients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
              />
            ))}
          </div>
        </div>

        {/* Reports shared from Patient Portal */}
        <div className="patients-records-card" style={{ marginTop: '24px' }}>
          <div className="patients-records-header">
            <div>
              <h3 className="card-title">Reports Received</h3>
              <p className="card-subtitle">
                Medical reports shared from Patient Portal.
              </p>
            </div>
          </div>

          {patientReports.length === 0 ? (
            <p className="card-subtitle">
              No reports received yet.
            </p>
          ) : (
            patientReports.map((report) => (
              <div
                key={report.id}
                className="surface-card record-card"
                style={{ margin: '12px 0', padding: '16px' }}
              >
                <div className="record-icon">
                  {report.icon || '📄'}
                </div>

                <div className="record-info">
                  <h3>{report.title}</h3>
                  <p>
                    {report.type} · {report.doctor}
                  </p>
                </div>

                <div className="record-date">
                  {report.date}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export default Patients
