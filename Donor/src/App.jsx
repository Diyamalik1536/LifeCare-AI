
import { lazy, Suspense } from 'react'

const BloodDonation = lazy(() => import('./pages/BloodDonation'))

function App() {
  return (
    <Suspense
      fallback={
        <div style={{ textAlign: 'center', padding: '40px' }}>
          Loading LifeCare AI...
        </div>
      }
    >
      <BloodDonation />
    </Suspense>
  )
}

export default App
