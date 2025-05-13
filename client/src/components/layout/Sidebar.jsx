import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useSelector } from "react-redux";

const Sidebar = () => {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user } = useSelector((state) => state.auth);
  
  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };
  
  const isActive = (path) => {
    return location === path || location.startsWith(path);
  };
  
  const linkClasses = (path) => {
    return `flex items-center py-2 px-4 rounded-md ${
      isActive(path)
        ? "text-primary bg-primary bg-opacity-10"
        : "text-gray-700 hover:text-primary hover:bg-primary hover:bg-opacity-10"
    }`;
  };
  
  return (
    <aside className="w-full md:w-64 bg-white shadow-md md:min-h-screen">
      <div className="p-4 border-b">
        <div className="flex items-center justify-center md:justify-start">
          <span className="material-icons text-primary text-3xl mr-2">medical_services</span>
          <h1 className="text-xl font-bold text-gray-800">MediConnect</h1>
        </div>
      </div>
      
      <div className="p-4 border-b md:hidden">
        <button 
          className="flex items-center justify-between w-full"
          onClick={toggleMobileMenu}
        >
          <span className="font-medium">Menu</span>
          <span className="material-icons">menu</span>
        </button>
      </div>
      
      <nav className={`${mobileMenuOpen ? 'block' : 'hidden'} md:block`}>
        {/* Admin Navigation */}
        {user?.role === "admin" && (
          <div className="px-4 py-2 border-b">
            <p className="text-xs uppercase font-medium text-gray-500">Admin Panel</p>
            <ul>
              <li>
                <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/admin")}>
                    <span className="material-icons mr-3 text-sm">dashboard</span>
                    Dashboard
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/admin/doctors" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/admin/doctors")}>
                    <span className="material-icons mr-3 text-sm">people</span>
                    Doctor Management
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/admin/appointments" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/admin/appointments")}>
                    <span className="material-icons mr-3 text-sm">event</span>
                    Appointments
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/admin/patients" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/admin/patients")}>
                    <span className="material-icons mr-3 text-sm">supervisor_account</span>
                    Patients
                  </a>
                </Link>
              </li>
            </ul>
          </div>
        )}
        
        {/* Doctor Navigation */}
        {user?.role === "doctor" && (
          <div className="px-4 py-2 border-b">
            <p className="text-xs uppercase font-medium text-gray-500">Doctor Portal</p>
            <ul>
              <li>
                <Link href="/doctor" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/doctor")}>
                    <span className="material-icons mr-3 text-sm">dashboard</span>
                    Dashboard
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/doctor/appointments" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/doctor/appointments")}>
                    <span className="material-icons mr-3 text-sm">event_note</span>
                    My Appointments
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/doctor/schedule" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/doctor/schedule")}>
                    <span className="material-icons mr-3 text-sm">schedule</span>
                    Schedule
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/doctor/profile" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/doctor/profile")}>
                    <span className="material-icons mr-3 text-sm">account_circle</span>
                    My Profile
                  </a>
                </Link>
              </li>
            </ul>
          </div>
        )}
        
        {/* Patient Navigation */}
        {user?.role === "patient" && (
          <div className="px-4 py-2 border-b">
            <p className="text-xs uppercase font-medium text-gray-500">Patient Portal</p>
            <ul>
              <li>
                <Link href="/patient/find-doctor" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/patient/find-doctor")}>
                    <span className="material-icons mr-3 text-sm">search</span>
                    Find Doctor
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/patient/appointments" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/patient/appointments")}>
                    <span className="material-icons mr-3 text-sm">event_note</span>
                    My Appointments
                  </a>
                </Link>
              </li>
              <li>
                <Link href="/patient/profile" onClick={() => setMobileMenuOpen(false)}>
                  <a className={linkClasses("/patient/profile")}>
                    <span className="material-icons mr-3 text-sm">account_circle</span>
                    My Profile
                  </a>
                </Link>
              </li>
            </ul>
          </div>
        )}
        
        {/* General Navigation */}
        <div className="px-4 py-2">
          <p className="text-xs uppercase font-medium text-gray-500">General</p>
          <ul>
            <li>
              <Link href="/settings" onClick={() => setMobileMenuOpen(false)}>
                <a className={linkClasses("/settings")}>
                  <span className="material-icons mr-3 text-sm">settings</span>
                  Settings
                </a>
              </Link>
            </li>
            <li>
              <Link href="/help" onClick={() => setMobileMenuOpen(false)}>
                <a className={linkClasses("/help")}>
                  <span className="material-icons mr-3 text-sm">help</span>
                  Help & Support
                </a>
              </Link>
            </li>
          </ul>
        </div>
      </nav>
    </aside>
  );
};

export default Sidebar;
