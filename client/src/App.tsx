import { useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useDispatch, useSelector } from "react-redux";
import { auth } from "./lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { setUser, clearUser } from "./store/authSlice";
import { queryClient } from "./lib/queryClient";

// Layout Components
import { AuthModal } from "./components/auth/AuthModal";
import Sidebar from "./components/layout/Sidebar";
import TopBar from "./components/layout/TopBar";

// Admin Pages
import AdminDashboard from "./pages/admin/Dashboard";
import DoctorManagement from "./pages/admin/DoctorManagement";
import AdminAppointments from "./pages/admin/Appointments";
import Patients from "./pages/admin/Patients";

// Doctor Pages
import DoctorDashboard from "./pages/doctor/Dashboard";
import DoctorAppointments from "./pages/doctor/Appointments";
import Schedule from "./pages/doctor/Schedule";
import DoctorProfile from "./pages/doctor/Profile";

// Patient Pages
import FindDoctor from "./pages/patient/FindDoctor";
import PatientAppointments from "./pages/patient/Appointments";
import PatientProfile from "./pages/patient/Profile";

// Other Pages
import NotFound from "@/pages/not-found";

function App() {
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [location, setLocation] = useLocation();
  
  // Firebase auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        // User is signed in
        dispatch(setUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
          photoURL: user.photoURL
        }));
      } else {
        // User is signed out
        dispatch(clearUser());
      }
    });
    
    return () => unsubscribe();
  }, [dispatch]);
  
  // Redirect based on auth state and user role
  useEffect(() => {
    if (!isAuthenticated && !location.startsWith('/auth')) {
      setLocation('/auth');
    } else if (isAuthenticated) {
      if (location === '/auth') {
        if (user?.role === 'admin') {
          setLocation('/admin');
        } else if (user?.role === 'doctor') {
          setLocation('/doctor');
        } else if (user?.role === 'patient') {
          setLocation('/patient');
        }
      }
    }
  }, [isAuthenticated, user, location, setLocation]);
  
  if (!isAuthenticated) {
    return (
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <AuthModal />
        </TooltipProvider>
      </QueryClientProvider>
    );
  }
  
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <div className="min-h-screen flex flex-col md:flex-row">
          <Sidebar />
          <main className="flex-1">
            <TopBar />
            <div className="p-6">
              <Switch>
                {/* Admin Routes */}
                <Route path="/admin" component={AdminDashboard} />
                <Route path="/admin/doctors" component={DoctorManagement} />
                <Route path="/admin/appointments" component={AdminAppointments} />
                <Route path="/admin/patients" component={Patients} />
                
                {/* Doctor Routes */}
                <Route path="/doctor" component={DoctorDashboard} />
                <Route path="/doctor/appointments" component={DoctorAppointments} />
                <Route path="/doctor/schedule" component={Schedule} />
                <Route path="/doctor/profile" component={DoctorProfile} />
                
                {/* Patient Routes */}
                <Route path="/patient" component={FindDoctor} />
                <Route path="/patient/find-doctor" component={FindDoctor} />
                <Route path="/patient/appointments" component={PatientAppointments} />
                <Route path="/patient/profile" component={PatientProfile} />
                
                {/* Fallback to 404 */}
                <Route component={NotFound} />
              </Switch>
            </div>
          </main>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
