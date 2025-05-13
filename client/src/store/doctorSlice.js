import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../lib/queryClient';

// Async thunks
export const fetchDoctors = createAsyncThunk(
  'doctors/fetchDoctors',
  async (params, { rejectWithValue }) => {
    try {
      const queryParams = params ? `?${new URLSearchParams(params).toString()}` : '';
      const response = await apiRequest('GET', `/api/doctors${queryParams}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const fetchDoctorById = createAsyncThunk(
  'doctors/fetchDoctorById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await apiRequest('GET', `/api/doctors/${id}`);
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const createDoctor = createAsyncThunk(
  'doctors/createDoctor',
  async (doctorData, { rejectWithValue }) => {
    try {
      const response = await apiRequest('POST', '/api/doctors', doctorData);
      const data = await response.json();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

export const updateDoctor = createAsyncThunk(
  'doctors/updateDoctor',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await apiRequest('PATCH', `/api/doctors/${id}`, data);
      const responseData = await response.json();
      return responseData;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  }
);

// Define initial state
const initialState = {
  doctors: [],
  currentDoctor: null,
  pendingDoctors: [],
  loading: false,
  error: null,
};

// Create slice
const doctorSlice = createSlice({
  name: 'doctors',
  initialState,
  reducers: {
    clearCurrentDoctor: (state) => {
      state.currentDoctor = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchDoctors
      .addCase(fetchDoctors.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDoctors.fulfilled, (state, action) => {
        state.loading = false;
        state.doctors = action.payload;
        state.pendingDoctors = action.payload.filter(doctor => doctor.status === 'pending');
      })
      .addCase(fetchDoctors.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // fetchDoctorById
      .addCase(fetchDoctorById.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDoctorById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentDoctor = action.payload;
      })
      .addCase(fetchDoctorById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // createDoctor
      .addCase(createDoctor.pending, (state) => {
        state.loading = true;
      })
      .addCase(createDoctor.fulfilled, (state, action) => {
        state.loading = false;
        state.doctors.push(action.payload);
      })
      .addCase(createDoctor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // updateDoctor
      .addCase(updateDoctor.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateDoctor.fulfilled, (state, action) => {
        state.loading = false;
        
        // Update in doctors array
        const index = state.doctors.findIndex(doc => doc.id === action.payload.id);
        if (index !== -1) {
          state.doctors[index] = action.payload;
        }
        
        // Update currentDoctor if it's the same doctor
        if (state.currentDoctor && state.currentDoctor.id === action.payload.id) {
          state.currentDoctor = action.payload;
        }
        
        // Update pending doctors list
        state.pendingDoctors = state.doctors.filter(doctor => doctor.status === 'pending');
      })
      .addCase(updateDoctor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCurrentDoctor, clearError } = doctorSlice.actions;

export default doctorSlice.reducer;
