import { createSlice } from '@reduxjs/toolkit'
import type { RootState } from './store'

export interface RegistrationState {
  currentStep: number
  // Step 2
  firstName: string
  lastName: string
  phone: string
  phoneCode: string
  email: string
  // Step 3
  companyName: string
  industryId: number | null
  companyWebsite: string
  // Step 4
  companySize: string
  yearsInBusiness: string
  // Step 5
  primaryGoal: string
  // Step 6
  focusAreas: string[]
  // Step 7
  referralSource: string
}

const initialState: RegistrationState = {
  currentStep: 1,
  firstName: '',
  lastName: '',
  phone: '',
  phoneCode: '+20',
  email: '',
  companyName: '',
  industryId: null,
  companyWebsite: '',
  companySize: '',
  yearsInBusiness: '',
  primaryGoal: '',
  focusAreas: [],
  referralSource: '',
}

const registrationSlice = createSlice({
  name: 'registration',
  initialState,
  reducers: {
    setRegistrationData: (state, action: { payload: Partial<RegistrationState> }) => {
      return { ...state, ...action.payload }
    },
    setCurrentStep: (state, action: { payload: number }) => {
      state.currentStep = action.payload
    },
    resetRegistration: () => initialState,
  },
})

export const { setRegistrationData, setCurrentStep, resetRegistration } =
  registrationSlice.actions

export const getRegistration = (state: RootState) => state.registration

export default registrationSlice.reducer
