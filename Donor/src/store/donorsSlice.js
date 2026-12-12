
import { createSlice } from '@reduxjs/toolkit'

// Donor registration queue
const donorsSlice = createSlice({
  name: 'donors',

  initialState: {
    requests: [],
  },

  reducers: {
    // Update requests from shared storage
    setDonorRequests: (state, action) => {
      state.requests = action.payload
    },

    // Add a new donor registration
    addDonorRequest: (state, action) => {
      state.requests.push({
        ...action.payload,
        id: `DON-${Date.now()}`,
        status: 'Pending',
        requestedAt: Date.now(),
        reviewedAt: null,
      })
    },

    // Approve or reject donor registration
    updateDonorStatus: (state, action) => {
      const { id, newStatus } = action.payload

      const request = state.requests.find(
        (item) => item.id === id
      )

      if (
        request &&
        ['Pending', 'Approved', 'Rejected'].includes(newStatus)
      ) {
        request.status = newStatus

        // Save review date when application is reviewed
        request.reviewedAt =
          newStatus === 'Pending' ? null : Date.now()
      }
    },
  },
})

export const {
  setDonorRequests,
  addDonorRequest,
  updateDonorStatus,
} = donorsSlice.actions

export default donorsSlice.reducer
