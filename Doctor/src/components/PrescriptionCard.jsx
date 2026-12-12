
import '../styles/cards.css'

function PrescriptionCard({ prescription }) {
  return (
    <div className="prescription-card">
      <div className="prescription-header">
        <div className="prescription-header-left">
          <div className="prescription-avatar">
            {prescription.initials || 'NA'}
          </div>

          <div>
            <p className="prescription-name">
              {prescription.patient}
            </p>

            <p className="prescription-date">
              {prescription.date}
            </p>
          </div>
        </div>
      </div>

      <div className="prescription-body">
        <h4>Prescribed Medicines</h4>

        {Array.isArray(prescription.medicines) &&
          prescription.medicines.map((medicine, index) => (
            <div className="prescription-medicine" key={index}>
              <h5>
                {index + 1}. {medicine.name}
              </h5>

              <p>
                <strong>Dosage:</strong> {medicine.dosage || 'Not specified'}
              </p>

              <p>
                <strong>Frequency:</strong> {medicine.frequency || 'Not specified'}
              </p>

              <p>
                <strong>Duration:</strong> {medicine.duration || 'Not specified'}
              </p>

              {medicine.note && (
                <p>
                  <strong>Instructions:</strong> {medicine.note}
                </p>
              )}
            </div>
          ))}
      </div>
    </div>
  )
}

export default PrescriptionCard
