
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'

import DonorRequests from './DonorRequests'
import donorsReducer from '../store/donorsSlice'

describe('DonorRequests UI Tests', () => {
  const renderComponent = () => {
    const store = configureStore({
      reducer: {
        donors: donorsReducer,
      },
      preloadedState: {
        donors: {
          requests: [],
        },
      },
    })

    render(
      <Provider store={store}>
        <DonorRequests />
      </Provider>
    )

    return store
  }

  test('DonorRequests component renders without crashing', () => {
    renderComponent()

    expect(
      screen.getByText('Donor Registration')
    ).toBeInTheDocument()
  })

  test('Blood group filter should be visible', () => {
    renderComponent()

    expect(
      screen.getByLabelText(/filter by blood group/i)
    ).toBeInTheDocument()
  })

  test('Blood group filter should change selection', () => {
    renderComponent()

    const filter = screen.getByLabelText(/filter by blood group/i)

    fireEvent.change(filter, {
      target: { value: 'O+' },
    })

    expect(filter).toHaveValue('O+')
  })

  test('Registration history section should be visible', () => {
    renderComponent()

    expect(
      screen.getByText('Registration History')
    ).toBeInTheDocument()
  })
})
