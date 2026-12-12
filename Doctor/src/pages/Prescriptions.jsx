
import { useEffect, useState } from 'react'
import { AiOutlinePlus } from 'react-icons/ai'
import Header from '../components/Header.jsx'
import PrescriptionCard from '../components/PrescriptionCard.jsx'
import { prescriptions as initialPrescriptions } from '../data/prescriptions.js'
import { patients } from '../data/patients.js'
import { searchMedicines } from '../services/medicineApi'
import { setSharedData } from '../sharedStorage'
import '../styles/prescriptions.css'

const STORAGE_KEY = 'doctorPrescriptions'
const MEDICINES_PER_PAGE = 8

const emptyMedicine = () => ({
  name: '',
  dosage: '',
  frequency: '',
  duration: '',
  note: '',
})

function loadPrescriptions() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (saved !== null) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed)) return parsed
    }
  } catch (error) {
    console.error('Could not load prescriptions:', error)
  }

  return initialPrescriptions
}

function Prescriptions() {
  const [prescriptions, setPrescriptions] = useState(loadPrescriptions)
  const [showForm, setShowForm] = useState(false)

  const [formData, setFormData] = useState({
    patient: '',
    medicines: [emptyMedicine()],
  })

  const [activeMedicineIndex, setActiveMedicineIndex] = useState(0)
  const [medicineResults, setMedicineResults] = useState([])
  const [medicineLoading, setMedicineLoading] = useState(false)
  const [medicineError, setMedicineError] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const [medicinePage, setMedicinePage] = useState(1)

  const activeMedicine = formData.medicines[activeMedicineIndex]
  const medicineQuery = activeMedicine?.name || ''

  const totalMedicinePages = Math.ceil(
    medicineResults.length / MEDICINES_PER_PAGE
  )

  const displayedMedicines = medicineResults.slice(
    (medicinePage - 1) * MEDICINES_PER_PAGE,
    medicinePage * MEDICINES_PER_PAGE
  )

  // Save prescriptions locally
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(prescriptions)
      )
    } catch (error) {
      console.error('Could not save prescriptions:', error)
    }
  }, [prescriptions])

  // RxNorm medicine search with debounce and error handling
  useEffect(() => {
    const query = medicineQuery.trim()

    setMedicinePage(1)

    if (!showForm || query.length < 2) {
      setMedicineResults([])
      setMedicineLoading(false)
      setMedicineError('')
      return
    }

    let cancelled = false

    const timer = setTimeout(async () => {
      try {
        setMedicineLoading(true)
        setMedicineError('')
        setMedicineResults([])

        const results = await searchMedicines(query)

        if (!cancelled) {
          setMedicineResults(results)
        }
      } catch (error) {
        console.error('Medicine search failed:', error)

        if (!cancelled) {
          setMedicineResults([])
          setMedicineError(
           'Unable to load medicine suggestions. Please try again.'
          )
        }
      } finally {
        if (!cancelled) {
          setMedicineLoading(false)
        }
      }
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [
    medicineQuery,
    showForm,
    activeMedicineIndex,
    retryCount,
  ])

  // Retry medicine search
  function retryMedicineSearch() {
    setMedicineError('')
    setMedicineResults([])
    setRetryCount((previous) => previous + 1)
  }

  // Update a specific medicine
  function updateMedicineFor(index, field, value) {
    setFormData((previous) => ({
      ...previous,
      medicines: previous.medicines.map((medicine, i) =>
        i === index
          ? { ...medicine, [field]: value }
          : medicine
      ),
    }))
  }

  // Add another medicine
  function addMedicine() {
    const newIndex = formData.medicines.length

    setFormData((previous) => ({
      ...previous,
      medicines: [...previous.medicines, emptyMedicine()],
    }))

    setActiveMedicineIndex(newIndex)
    setMedicineResults([])
    setMedicineError('')
    setMedicinePage(1)
  }

  // Remove medicine
  function removeMedicine(index) {
    if (formData.medicines.length === 1) {
      alert('At least one medicine is required.')
      return
    }

    setFormData((previous) => ({
      ...previous,
      medicines: previous.medicines.filter(
        (_, i) => i !== index
      ),
    }))

    setActiveMedicineIndex((current) =>
      current >= index
        ? Math.max(0, current - 1)
        : current
    )

    setMedicineResults([])
    setMedicineError('')
    setMedicinePage(1)
  }

  // Select medicine from RxNorm suggestions
  function selectMedicine(index, medicine) {
    updateMedicineFor(index, 'name', medicine.name)
    setMedicineResults([])
    setMedicineError('')
    setMedicinePage(1)
  }

  // Reset form
  function resetForm() {
    setFormData({
      patient: '',
      medicines: [emptyMedicine()],
    })

    setActiveMedicineIndex(0)
    setMedicineResults([])
    setMedicineError('')
    setMedicineLoading(false)
    setMedicinePage(1)
  }

  // Save prescription
  function handleSavePrescription() {
    const validMedicines = formData.medicines.filter(
      (medicine) =>
        medicine.name.trim() &&
        medicine.dosage.trim()
    )

    if (
      !formData.patient.trim() ||
      validMedicines.length !== formData.medicines.length
    ) {
      alert(
        'Please enter a patient, medicine name, and dosage for every medicine.'
      )
      return
    }

    const selectedPatient = patients.find(
      (patient) => patient.name === formData.patient
    )

    const newPrescription = {
      id: Date.now(),
      initials: selectedPatient?.initials || 'NA',
      patient: formData.patient,
      date: new Date().toLocaleDateString('en-IN'),
      medicines: validMedicines.map((medicine) => ({
        ...medicine,
      })),
    }

    const updatedPrescriptions = [
      newPrescription,
      ...prescriptions,
    ]

    // Share prescriptions through the common bridge
    try {
      setSharedData(
        'doctorPrescriptions',
        updatedPrescriptions
      )
    } catch (error) {
      console.error(
        'Could not share prescriptions:',
        error
      )
    }

    setPrescriptions(updatedPrescriptions)

    resetForm()
    setShowForm(false)
  }

  // Cancel form
  function handleCancel() {
    resetForm()
    setShowForm(false)
  }

  return (
    <div>
      <Header pageTitle="Prescriptions" />

      <div className="page-inner">
        <div className="prescriptions-top">
          <div>
            <p className="eyebrow-text">
              MEDICATION MANAGEMENT
            </p>

            <h1 className="page-heading">
              Prescriptions
            </h1>

            <p className="page-subheading">
              Create and review patient prescriptions.
            </p>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => setShowForm(true)}
          >
            <AiOutlinePlus className="btn-icon" />
            Create Prescription
          </button>
        </div>

        {showForm && (
          <div className="prescription-form">
            <h3>Create New Prescription</h3>

            {/* Patient Selection */}
            <div className="form-group">
              <label>Patient</label>

              <select
                value={formData.patient}
                onChange={(e) =>
                  setFormData((previous) => ({
                    ...previous,
                    patient: e.target.value,
                  }))
                }
              >
                <option value="">Select Patient</option>

                {patients.map((patient) => (
                  <option
                    key={patient.id}
                    value={patient.name}
                  >
                    {patient.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Medicine List */}
            {formData.medicines.map((medicine, index) => (
              <div
                key={index}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: '8px',
                  padding: '15px',
                  marginBottom: '15px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <h4>Medicine {index + 1}</h4>

                  {formData.medicines.length > 1 && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => removeMedicine(index)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                {/* Medicine Name */}
                <div className="form-group">
                  <label>Medicine Name</label>

                  <input
                    type="text"
                    placeholder="Type at least 2 characters..."
                    value={medicine.name}
                    autoComplete="off"
                    onFocus={() => {
                      setActiveMedicineIndex(index)
                    }}
                    onChange={(e) => {
                      setActiveMedicineIndex(index)
                      updateMedicineFor(
                        index,
                        'name',
                        e.target.value
                      )
                    }}
                  />

                  {activeMedicineIndex === index &&
                    medicineLoading && (
                      <p role="status">
                        Searching medicines...
                      </p>
                    )}

                  {activeMedicineIndex === index && medicineError && (
  <div
    style={{
      marginTop: '10px',
      padding: '12px',
      border: '1px solid #dc3545',
      borderRadius: '8px',
      background: '#fff5f5',
    }}
  >
    <p role="alert" style={{ color: '#dc3545' }}>
      {medicineError}
    </p>

    <button
      type="button"
      onClick={retryMedicineSearch}
      style={{
        padding: '8px 16px',
        background: '#2563eb',
        color: 'white',
        border: 'none',
        borderRadius: '6px',
        cursor: 'pointer',
      }}
    >
      Retry Search
    </button>
  </div>
)}

                  {activeMedicineIndex === index &&
                    medicineResults.length > 0 && (
                      <>
                        <div className="medicine-suggestions">
                          {displayedMedicines.map((result) => (
                            <button
                              type="button"
                              key={result.id}
                              onClick={() =>
                                selectMedicine(index, result)
                              }
                              style={{
                                display: 'block',
                                width: '100%',
                                padding: '10px',
                                textAlign: 'left',
                                background: 'white',
                                border: 'none',
                                borderBottom: '1px solid #eee',
                                cursor: 'pointer',
                              }}
                            >
                              {result.name}
                            </button>
                          ))}
                        </div>

                        {/* Pagination */}
                        {totalMedicinePages > 1 && (
                          <div
                            className="medicine-pagination"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '15px',
                              marginTop: '12px',
                            }}
                          >
                            <button
                              type="button"
                              className="btn btn-secondary"
                              disabled={medicinePage === 1}
                              onClick={() =>
                                setMedicinePage((page) =>
                                  Math.max(1, page - 1)
                                )
                              }
                            >
                              Previous
                            </button>

                            <span>
                              Page {medicinePage} of {totalMedicinePages}
                            </span>

                            <button
                              type="button"
                              className="btn btn-secondary"
                              disabled={
                                medicinePage === totalMedicinePages
                              }
                              onClick={() =>
                                setMedicinePage((page) =>
                                  Math.min(
                                    totalMedicinePages,
                                    page + 1
                                  )
                                )
                              }
                            >
                              Next
                            </button>
                          </div>
                        )}
                      </>
                    )}

                  {activeMedicineIndex === index &&
                    medicineQuery.trim().length >= 2 &&
                    !medicineLoading &&
                    !medicineError &&
                    medicineResults.length === 0 && (
                      <p>No medicine suggestions found.</p>
                    )}
                </div>

                {/* Dosage, Frequency, Duration, Instructions */}
                {[
                  ['dosage', 'Dosage', "Enter doctor's prescribed dosage"],
                  ['frequency', 'Frequency', "Enter doctor's instructions"],
                  ['duration', 'Duration', 'Enter prescribed duration'],
                  ['note', 'Instructions', "Enter doctor's instructions"],
                ].map(([field, label, placeholder]) => (
                  <div className="form-group" key={field}>
                    <label>{label}</label>

                    {field === 'note' ? (
                      <textarea
                        rows="3"
                        value={medicine[field]}
                        placeholder={placeholder}
                        onChange={(e) =>
                          updateMedicineFor(
                            index,
                            field,
                            e.target.value
                          )
                        }
                      />
                    ) : (
                      <input
                        type="text"
                        value={medicine[field]}
                        placeholder={placeholder}
                        onChange={(e) =>
                          updateMedicineFor(
                            index,
                            field,
                            e.target.value
                          )
                        }
                      />
                    )}
                  </div>
                ))}
              </div>
            ))}

            {/* Add Medicine */}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={addMedicine}
            >
              <AiOutlinePlus />
              Add Another Medicine
            </button>

            {/* Form Buttons */}
            <div
              className="form-buttons"
              style={{ marginTop: '20px' }}
            >
              <button
                className="btn btn-primary"
                onClick={handleSavePrescription}
              >
                Save Prescription
              </button>

              <button
                className="btn btn-secondary"
                onClick={handleCancel}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Previous Prescriptions */}
        <div className="prescriptions-card">
          <h3 className="card-title">
            Previous Prescriptions
          </h3>

          <p className="card-subtitle">
            Recently created patient prescriptions.
          </p>

          <div className="prescriptions-list">
            {prescriptions.map((item) => (
              <PrescriptionCard
                key={item.id}
                prescription={item}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Prescriptions
