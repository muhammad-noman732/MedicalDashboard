import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../lib/queryClient';

// Async thunks
export const fetchAppointments = createAsyncThunk(
  'appointments/fetchAppointments',
  async (params, { rejectWithValue }) => {
    try {
      const queryParams = params ? `?${new URLSearchParams(params).toString()}` : '';
      const response = await apiRequest('GET', `/api/appointments${queryParams}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createAppointment = createAsyncThunk(
  'appointments/createAppointment',
  async (appointmentData, { rejectWithValue }) => {
    try {
      const response = await apiRequest('POST', '/api/appointments', appointmentData);
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateAppointment = createAsyncThunk(
  'appointments/updateAppointment',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await apiRequest('PATCH', `/api/appointments/${id}`, data);
      const responseData = await response.json();
      return responseData;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Define initial state
const initialState = {
  appointments: [],
  userAppointments: [],
  loading: false,
  error: null,
};

// Create slice
const appointmentSlice = createSlice({
  name: 'appointments',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    filterAppointmentsByDate: (state, action) => {
      const date = new Date(action.payload).toDateString();
      state.userAppointments = state.appointments.filter(
        appointment => new Date(appointment.date).toDateString() === date
      );
    },
    resetUserAppointments: (state) => {
      state.userAppointments = state.appointments;
    }
  },
  extraReducers: (builder) => {
    builder
      // fetchAppointments
      .addCase(fetchAppointments.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAppointments.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments = action.payload;
        state.userAppointments = action.payload;
      })
      .addCase(fetchAppointments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // createAppointment
      .addCase(createAppointment.pending, (state) => {
        state.loading = true;
      })
      .addCase(createAppointment.fulfilled, (state, action) => {
        state.loading = false;
        state.appointments.push(action.payload);
        state.userAppointments.push(action.payload);
      })
      .addCase(createAppointment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // updateAppointment
      .addCase(updateAppointment.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateAppointment.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in appointments array
        const index = state.appointments.findIndex(appt => appt.id === action.payload.id);
        if (index !== -1) {
          state.appointments[index] = action.payload;
        }
        
        // Update in userAppointments array
        const userIndex = state.userAppointments.findIndex(appt => appt.id === action.payload.id);
        if (userIndex !== -1) {
          state.userAppointments[userIndex] = action.payload;
        }
      })
      .addCase(updateAppointment.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, filterAppointmentsByDate, resetUserAppointments } = appointmentSlice.actions;

export default appointmentSlice.reducer;
