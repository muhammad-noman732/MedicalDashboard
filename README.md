# Doctor Management System

A comprehensive healthcare management platform built with React and Firebase that offers role-based access for admins, doctors, and patients. This application streamlines the healthcare process by providing an intuitive interface for appointment scheduling, doctor management, and patient care.

## Features

### For Patients
- Find and book appointments with doctors based on specialty, rating, and availability
- View and manage upcoming and past appointments
- Maintain personal health records and medical history
- Rate and review doctors after appointments

### For Doctors
- View and manage daily, weekly, and monthly schedule
- Set availability hours and consultation fees
- Review patient information and medical history
- Add notes and prescriptions to completed appointments
- Get real-time notifications for new bookings

### For Administrators
- Approve or reject doctor registrations
- Manage doctor and patient accounts
- View system statistics and analytics
- Monitor appointments across the platform

## Technology Stack

- **Frontend**: React with JavaScript, Redux Toolkit for state management
- **API Handling**: React Query for API calls, caching, and synchronization
- **Authentication**: Firebase Authentication with email/password and Google login
- **Database**: Firebase Firestore for storing user data and appointments
- **UI Framework**: TailwindCSS with Shadcn UI components
- **Toast Notifications**: Custom toast implementation

## Getting Started

1. Clone the repository
2. Install dependencies with `npm install`
3. Set up Firebase:
   - Create a Firebase project at https://console.firebase.google.com/
   - Add a web app to the project
   - Enable Authentication (Email/Password and Google sign-in methods)
   - Add your app's domain to the authorized domains in Authentication settings
   - Copy the Firebase config values to your environment variables:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_APP_ID`
4. Run the development server with `npm run dev`

## Project Structure

```
├── client/
│   ├── src/
│   │   ├── components/       # UI components and layout
│   │   ├── hooks/            # Custom React hooks
│   │   ├── lib/              # Firebase and API utilities
│   │   ├── pages/            # Role-specific page components
│   │   │   ├── admin/        # Admin dashboards and management
│   │   │   ├── doctor/       # Doctor schedule and appointments
│   │   │   └── patient/      # Patient booking and profiles
│   │   ├── store/            # Redux store configuration
│   │   └── App.tsx           # Main application component
├── server/                   # Express server for API endpoints
└── shared/                   # Shared types and utilities
```

## Security Rules

The application implements strict security rules to ensure that:
- Only administrators can approve or modify doctor accounts
- Doctors can only access their own appointments and patient data
- Patients can only access their own medical records and appointments

## License

This project is licensed under the MIT License - see the LICENSE file for details.