import { useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useLocation } from "wouter";
import { clearUser } from "../../store/authSlice";
import { auth } from "../../lib/firebase";
import { signOut } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";

const TopBar = () => {
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const toggleProfileDropdown = () => {
    setProfileDropdownOpen(!profileDropdownOpen);
  };
  
  const handleLogout = async () => {
    try {
      await signOut(auth);
      dispatch(clearUser());
      setLocation('/auth');
      toast({
        title: "Logged out",
        description: "You have been successfully logged out",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Logout failed",
        description: "There was a problem logging out. Please try again.",
      });
    }
  };
  
  const getPageTitle = () => {
    const location = window.location.pathname;
    
    if (location === '/admin') return 'Admin Dashboard';
    if (location === '/admin/doctors') return 'Doctor Management';
    if (location === '/admin/appointments') return 'Appointments';
    if (location === '/admin/patients') return 'Patients';
    
    if (location === '/doctor') return 'Doctor Dashboard';
    if (location === '/doctor/appointments') return 'My Appointments';
    if (location === '/doctor/schedule') return 'Schedule';
    if (location === '/doctor/profile') return 'My Profile';
    
    if (location === '/patient' || location === '/patient/find-doctor') return 'Find Doctor';
    if (location === '/patient/appointments') return 'My Appointments';
    if (location === '/patient/profile') return 'My Profile';
    
    return 'Dashboard';
  };
  
  const getUserInitials = () => {
    if (!user?.displayName) return "U";
    return user.displayName
      .split(' ')
      .map(name => name[0])
      .join('')
      .toUpperCase();
  };
  
  return (
    <header className="bg-white shadow-sm">
      <div className="px-4 py-2 flex justify-between items-center">
        <div className="flex items-center">
          <h2 className="text-xl font-semibold text-gray-800">{getPageTitle()}</h2>
        </div>
        
        <div className="flex items-center space-x-4">
          <button className="relative p-1 rounded-full text-gray-500 hover:text-primary focus:outline-none">
            <span className="material-icons">notifications</span>
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-error rounded-full">
              2
            </span>
          </button>
          
          <div className="relative">
            <button 
              className="flex items-center text-sm rounded-full focus:outline-none"
              onClick={toggleProfileDropdown}
            >
              <div className="h-8 w-8 rounded-full bg-primary text-white flex items-center justify-center">
                <span>{getUserInitials()}</span>
              </div>
              <span className="ml-2 hidden md:block font-medium text-gray-700">
                {user?.displayName || "User"}
              </span>
              <span className="material-icons text-gray-500 text-sm ml-1">arrow_drop_down</span>
            </button>
            
            {profileDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 z-50">
                <a 
                  href={`/${user?.role}/profile`} 
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  Your Profile
                </a>
                <a 
                  href="/settings" 
                  className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  onClick={() => setProfileDropdownOpen(false)}
                >
                  Settings
                </a>
                <div className="border-t border-gray-100"></div>
                <button 
                  className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  onClick={handleLogout}
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default TopBar;
