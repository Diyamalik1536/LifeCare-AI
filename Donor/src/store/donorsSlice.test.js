
import donorsReducer, {
  addDonorRequest,
  updateDonorStatus,
} from './donorsSlice'

describe('Donor Redux Tests', () => {
  test('new donor registration should have Pending status', () => {
    const initialState = { requests: [] }

    const newState = donorsReducer(
      initialState,
      addDonorRequest({
        name: 'Rahul',
        bloodGroup: 'O+',
      })
    )

    expect(newState.requests).toHaveLength(1)
    expect(newState.requests[0].name).toBe('Rahul')
    expect(newState.requests[0].status).toBe('Pending')
    expect(newState.requests[0].reviewedAt).toBeNull()
  })

  test('donor request should be Approved', () => {
    const initialState = {
      requests: [
        {
          id: 'DON-1',
          status: 'Pending',
          reviewedAt: null,
        },
      ],
    }

    const newState = donorsReducer(
      initialState,
      updateDonorStatus({
        id: 'DON-1',
        newStatus: 'Approved',
      })
    )

    expect(newState.requests[0].status).toBe('Approved')
    expect(newState.requests[0].reviewedAt).not.toBeNull()
  })

  test('donor request should be Rejected', () => {
    const initialState = {
      requests: [
        {
          id: 'DON-2',
          status: 'Pending',
          reviewedAt: null,
        },
      ],
    }

    const newState = donorsReducer(
      initialState,
      updateDonorStatus({
        id: 'DON-2',
        newStatus: 'Rejected',
      })
    )

    expect(newState.requests[0].status).toBe('Rejected')
    expect(newState.requests[0].reviewedAt).not.toBeNull()
  })
})
