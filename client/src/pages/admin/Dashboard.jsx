import { useQuery } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { Card } from "@/components/ui/card";

const AdminDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  
  // Fetch dashboard statistics
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/stats"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/stats", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch statistics");
        return res.json();
      } catch (error) {
        console.error("Error fetching statistics:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });
  
  // Fetch recent appointments
  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/appointments", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch appointments");
        return res.json();
      } catch (error) {
        console.error("Error fetching appointments:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });
  
  // Fetch pending doctor requests
  const { data: pendingDoctors, isLoading: doctorsLoading } = useQuery({
    queryKey: ["/api/doctors", "pending"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/doctors?status=pending", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch pending doctors");
        return res.json();
      } catch (error) {
        console.error("Error fetching pending doctors:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });
  
  // Mock recent activities for now
  const recentActivities = [
    {
      id: 1,
      type: "doctor_registered",
      title: "New doctor registered",
      description: "Dr. Sarah Johnson (Cardiologist) registered and awaiting approval.",
      time: "2 hours ago",
      icon: "add_circle",
      iconBg: "bg-primary",
    },
    {
      id: 2,
      type: "appointment_booked",
      title: "New appointment booked",
      description: "Michael Brown booked an appointment with Dr. Roberts for tomorrow at 2:30 PM.",
      time: "3 hours ago",
      icon: "calendar_today",
      iconBg: "bg-accent",
    },
    {
      id: 3,
      type: "doctor_approved",
      title: "Doctor approved",
      description: "Dr. David Miller (Neurologist) has been approved and can now login.",
      time: "5 hours ago",
      icon: "check_circle",
      iconBg: "bg-secondary",
    },
    {
      id: 4,
      type: "appointment_cancelled",
      title: "Appointment cancelled",
      description: "Appointment #12458 with Dr. Thompson has been cancelled by the patient.",
      time: "Yesterday",
      icon: "cancel",
      iconBg: "bg-error",
    },
  ];
  
  // Handle doctor approval
  const handleApproveDoctor = async (doctorId) => {
    try {
      const res = await fetch(`/api/doctors/${doctorId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: user?.uid || "",
        },
        body: JSON.stringify({ status: "approved" }),
      });
      
      if (!res.ok) throw new Error("Failed to approve doctor");
      
      // Refetch pending doctors
      // We can use React Query's invalidation to trigger a refetch
    } catch (error) {
      console.error("Error approving doctor:", error);
    }
  };
  
  const handleRejectDoctor = async (doctorId) => {
    try {
      const res = await fetch(`/api/doctors/${doctorId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: user?.uid || "",
        },
        body: JSON.stringify({ status: "rejected" }),
      });
      
      if (!res.ok) throw new Error("Failed to reject doctor");
      
      // Refetch pending doctors
    } catch (error) {
      console.error("Error rejecting doctor:", error);
    }
  };
  
  return (
    <div id="admin-dashboard">
      {/* Dashboard Overview */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Dashboard Overview</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Total Doctors Card */}
          <div className="dashboard-card bg-white rounded-lg shadow p-6 transition-transform hover:translate-y-[-4px] hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Doctors</p>
                <p className="text-2xl font-bold text-gray-800">
                  {statsLoading ? "..." : stats?.totalDoctors || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-primary bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-primary">person</span>
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-sm text-secondary flex items-center">
                <span className="material-icons text-xs mr-1">arrow_upward</span>
                8.2%
              </span>
              <span className="text-sm text-gray-500 ml-2">Since last month</span>
            </div>
          </div>
          
          {/* Total Appointments Card */}
          <div className="dashboard-card bg-white rounded-lg shadow p-6 transition-transform hover:translate-y-[-4px] hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Appointments</p>
                <p className="text-2xl font-bold text-gray-800">
                  {appointmentsLoading ? "..." : appointments?.length || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-accent bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-accent">event_note</span>
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-sm text-secondary flex items-center">
                <span className="material-icons text-xs mr-1">arrow_upward</span>
                12.5%
              </span>
              <span className="text-sm text-gray-500 ml-2">Since last month</span>
            </div>
          </div>
          
          {/* Patients Card */}
          <div className="dashboard-card bg-white rounded-lg shadow p-6 transition-transform hover:translate-y-[-4px] hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Patients</p>
                <p className="text-2xl font-bold text-gray-800">
                  {statsLoading ? "..." : stats?.totalPatients || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-secondary">groups</span>
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-sm text-secondary flex items-center">
                <span className="material-icons text-xs mr-1">arrow_upward</span>
                5.7%
              </span>
              <span className="text-sm text-gray-500 ml-2">Since last month</span>
            </div>
          </div>
          
          {/* Pending Requests Card */}
          <div className="dashboard-card bg-white rounded-lg shadow p-6 transition-transform hover:translate-y-[-4px] hover:shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Pending Requests</p>
                <p className="text-2xl font-bold text-gray-800">
                  {doctorsLoading ? "..." : pendingDoctors?.length || 0}
                </p>
              </div>
              <div className="h-12 w-12 bg-error bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-error">pending_actions</span>
              </div>
            </div>
            <div className="mt-4 flex items-center">
              <span className="text-sm text-error flex items-center">
                <span className="material-icons text-xs mr-1">arrow_upward</span>
                {pendingDoctors?.length || 0}
              </span>
              <span className="text-sm text-gray-500 ml-2">New today</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Recent Activity & Appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="font-bold text-gray-800">Recent Activity</h2>
          </div>
          <div className="p-6">
            <ul className="space-y-4">
              {recentActivities.map((activity) => (
                <li key={activity.id} className="flex items-start">
                  <div className={`h-10 w-10 rounded-full ${activity.iconBg} bg-opacity-10 flex items-center justify-center mr-3 mt-1`}>
                    <span className={`material-icons text-sm ${activity.iconBg.replace('bg-', 'text-')}`}>
                      {activity.icon}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{activity.title}</p>
                    <p className="text-xs text-gray-500">{activity.description}</p>
                    <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        
        {/* Upcoming Appointments */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b flex justify-between items-center">
            <h2 className="font-bold text-gray-800">Today's Appointments</h2>
            <a href="#all-appointments" className="text-sm text-primary hover:text-primary-dark">
              View All
            </a>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Patient
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Doctor
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {appointmentsLoading ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center">
                      Loading appointments...
                    </td>
                  </tr>
                ) : appointments && appointments.length > 0 ? (
                  appointments.slice(0, 3).map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                            {appointment.patient?.name?.charAt(0) || "P"}
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900">
                              {appointment.patient?.name || "Patient"}
                            </div>
                            <div className="text-xs text-gray-500">
                              {appointment.reason || "Consultation"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {appointment.doctor?.name || "Doctor"}
                        </div>
                        <div className="text-xs text-gray-500">
                          {appointment.specialty || "General"}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(appointment.date).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          appointment.status === "confirmed" 
                            ? "bg-secondary bg-opacity-10 text-secondary" 
                            : appointment.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : "bg-error bg-opacity-10 text-error"
                        }`}>
                          {appointment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <button className="text-primary hover:text-primary-dark mr-3">
                          <span className="material-icons text-sm">visibility</span>
                        </button>
                        <button className="text-error hover:text-error-dark">
                          <span className="material-icons text-sm">cancel</span>
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center">
                      No appointments found for today
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      
      {/* Doctor Approval Requests */}
      <div className="mt-6 bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b">
          <h2 className="font-bold text-gray-800">Doctor Approval Requests</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Doctor
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Specialization
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Experience
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {doctorsLoading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center">
                    Loading doctor requests...
                  </td>
                </tr>
              ) : pendingDoctors && pendingDoctors.length > 0 ? (
                pendingDoctors.map((doctor) => (
                  <tr key={doctor.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-base font-medium text-gray-600">
                          {doctor.name?.split(' ').map(n => n[0]).join('') || "DR"}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">
                            {doctor.name || `Dr. ${doctor.id}`}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {doctor.specialty}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {doctor.experience} years
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {doctor.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-yellow-100 text-yellow-800">
                        Pending
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button 
                        className="bg-secondary hover:bg-secondary-dark text-white py-1 px-3 rounded-md text-xs mr-2"
                        onClick={() => handleApproveDoctor(doctor.id)}
                      >
                        Approve
                      </button>
                      <button 
                        className="bg-error hover:bg-error-dark text-white py-1 px-3 rounded-md text-xs"
                        onClick={() => handleRejectDoctor(doctor.id)}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center">
                    No pending doctor requests
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
