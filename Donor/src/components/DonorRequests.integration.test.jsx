
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'

import DonorRequests from './DonorRequests'
import donorsReducer from '../store/donorsSlice'

describe('DonorRequests Integration Tests', () => {
  const createTestStore = () =>
    configureStore({
      reducer: {
        donors: donorsReducer,
      },
      preloadedState: {
        donors: {
          requests: [
            {
              id: 'DON-101',
              name: 'Rahul',
              bloodType: 'O+',
              age: 25,
              location: 'Delhi',
              contact: '9876543210',
              status: 'Pending',
              requestedAt: 1000,
              reviewedAt: null,
            },
          ],
        },
      },
    })

  test('Approve button should update Redux state and registration history', () => {
    const store = createTestStore()

    render(
      <Provider store={store}>
        <DonorRequests />
      </Provider>
    )

    fireEvent.click(
      screen.getByRole('button', { name: /approve/i })
    )

    // Redux state should update
    expect(store.getState().donors.requests[0].status).toBe('Approved')

    // Review date should be saved
    expect(
      store.getState().donors.requests[0].reviewedAt
    ).not.toBeNull()

    // Updated status should appear in history
    expect(screen.getByText('Approved')).toBeInTheDocument()
  })

  test('Reject button should update Redux state and registration history', () => {
    const store = createTestStore()

    render(
      <Provider store={store}>
        <DonorRequests />
      </Provider>
    )

    fireEvent.click(
      screen.getByRole('button', { name: /reject/i })
    )

    // Redux state should update
    expect(store.getState().donors.requests[0].status).toBe('Rejected')

    // Review date should be saved
    expect(
      store.getState().donors.requests[0].reviewedAt
    ).not.toBeNull()

    // Updated status should appear in history
    expect(screen.getByText('Rejected')).toBeInTheDocument()
  })
})
