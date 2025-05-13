import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";

const DoctorDashboard = () => {
  const { user } = useSelector((state) => state.auth);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [viewPatientModal, setViewPatientModal] = useState(false);
  
  // Get doctor details
  const { data: doctorData, isLoading: doctorLoading } = useQuery({
    queryKey: ["/api/doctors/me"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/doctors/me", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch doctor data");
        return res.json();
      } catch (error) {
        console.error("Error fetching doctor data:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });
  
  // Get today's appointments
  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments", "doctor", "today"],
    queryFn: async () => {
      if (!doctorData) return [];
      
      try {
        // Get today's date in ISO format, but only the date part
        const today = new Date().toISOString().split('T')[0];
        
        const res = await fetch(`/api/appointments?doctorId=${doctorData.id}&date=${today}`, {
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
    enabled: !!doctorData && !!user?.uid,
  });
  
  // Get all appointments for statistics
  const { data: allAppointments, isLoading: allAppointmentsLoading } = useQuery({
    queryKey: ["/api/appointments", "doctor", "all"],
    queryFn: async () => {
      if (!doctorData) return [];
      
      try {
        const res = await fetch(`/api/appointments?doctorId=${doctorData.id}`, {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch all appointments");
        return res.json();
      } catch (error) {
        console.error("Error fetching all appointments:", error);
        throw error;
      }
    },
    enabled: !!doctorData && !!user?.uid,
  });
  
  // Get reviews
  const { data: reviews, isLoading: reviewsLoading } = useQuery({
    queryKey: ["/api/doctors", doctorData?.id, "reviews"],
    queryFn: async () => {
      if (!doctorData) return [];
      
      try {
        const res = await fetch(`/api/doctors/${doctorData.id}/reviews`, {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch reviews");
        return res.json();
      } catch (error) {
        console.error("Error fetching reviews:", error);
        throw error;
      }
    },
    enabled: !!doctorData && !!user?.uid,
  });
  
  // Calculate statistics
  const totalAppointments = allAppointments?.length || 0;
  const completedAppointments = allAppointments?.filter(a => a.status === "completed").length || 0;
  const cancelledAppointments = allAppointments?.filter(a => a.status === "cancelled").length || 0;
  const pendingAppointments = allAppointments?.filter(a => a.status === "pending").length || 0;
  const averageRating = reviews?.length 
    ? (reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(1) 
    : "N/A";
  
  // Format time for display
  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };
  
  // View patient details
  const handleViewPatient = (appointment) => {
    setSelectedAppointment(appointment);
    setViewPatientModal(true);
  };

  if (doctorLoading) {
    return <div className="p-6 text-center">Loading doctor data...</div>;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Doctor Dashboard</h1>
      
      {/* Doctor stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
        <Card className="dashboard-card transition-transform hover:translate-y-[-4px] hover:shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Total Appointments</p>
                <p className="text-2xl font-bold text-gray-800">
                  {allAppointmentsLoading ? "..." : totalAppointments}
                </p>
              </div>
              <div className="h-12 w-12 bg-primary bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-primary">event_note</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="dashboard-card transition-transform hover:translate-y-[-4px] hover:shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Completed</p>
                <p className="text-2xl font-bold text-gray-800">
                  {allAppointmentsLoading ? "..." : completedAppointments}
                </p>
              </div>
              <div className="h-12 w-12 bg-secondary bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-secondary">check_circle</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="dashboard-card transition-transform hover:translate-y-[-4px] hover:shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Pending</p>
                <p className="text-2xl font-bold text-gray-800">
                  {allAppointmentsLoading ? "..." : pendingAppointments}
                </p>
              </div>
              <div className="h-12 w-12 bg-yellow-100 rounded-full flex items-center justify-center">
                <span className="material-icons text-yellow-600">pending</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="dashboard-card transition-transform hover:translate-y-[-4px] hover:shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">Average Rating</p>
                <p className="text-2xl font-bold text-gray-800">
                  {reviewsLoading ? "..." : averageRating}
                </p>
              </div>
              <div className="h-12 w-12 bg-accent bg-opacity-10 rounded-full flex items-center justify-center">
                <span className="material-icons text-accent">star</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Today's appointments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b flex justify-between items-center">
            <h2 className="font-bold text-gray-800">Today's Appointments</h2>
            <Button variant="link" className="text-primary">
              View All
            </Button>
          </div>
          
          {appointmentsLoading ? (
            <div className="p-6 text-center">Loading appointments...</div>
          ) : appointments && appointments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Patient
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Reason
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
                  {appointments.map((appointment) => (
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
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{formatTime(appointment.date)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{appointment.reason || "Consultation"}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          appointment.status === "confirmed" 
                            ? "bg-secondary bg-opacity-10 text-secondary" 
                            : appointment.status === "pending"
                            ? "bg-yellow-100 text-yellow-800"
                            : appointment.status === "completed"
                            ? "bg-primary bg-opacity-10 text-primary"
                            : "bg-error bg-opacity-10 text-error"
                        }`}>
                          {appointment.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <button 
                          className="text-primary hover:text-primary-dark"
                          onClick={() => handleViewPatient(appointment)}
                        >
                          <span className="material-icons text-sm">visibility</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-center text-gray-500">
              No appointments scheduled for today
            </div>
          )}
        </div>
        
        {/* Recent Reviews */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="font-bold text-gray-800">Recent Reviews</h2>
          </div>
          
          {reviewsLoading ? (
            <div className="p-6 text-center">Loading reviews...</div>
          ) : reviews && reviews.length > 0 ? (
            <div className="p-4">
              {reviews.slice(0, 5).map((review) => (
                <div key={review.id} className="mb-4 pb-4 border-b last:border-0">
                  <div className="flex items-start">
                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600 mr-3">
                      {review.patient?.name?.charAt(0) || "P"}
                    </div>
                    <div>
                      <div className="flex items-center">
                        <p className="text-sm font-medium">{review.patient?.name || "Patient"}</p>
                        <div className="ml-2 flex">
                          {[...Array(5)].map((_, i) => (
                            <span key={i} className="material-icons text-yellow-400 text-sm">
                              {i < review.rating ? "star" : "star_outline"}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{formatDate(review.createdAt)}</p>
                      <p className="text-sm mt-2">{review.comment || "No comment provided."}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-6 text-center text-gray-500">
              No reviews yet
            </div>
          )}
        </div>
      </div>
      
      {/* Patient Details Modal */}
      <Dialog open={viewPatientModal} onOpenChange={setViewPatientModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Patient Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="py-4">
              <div className="flex items-center mb-6">
                <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center text-xl font-medium text-gray-600 mr-4">
                  {selectedAppointment.patient?.name?.charAt(0) || "P"}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{selectedAppointment.patient?.name || "Patient"}</h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Appointment Date</h4>
                  <p className="text-sm">{formatDate(selectedAppointment.date)}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Appointment Time</h4>
                  <p className="text-sm">{formatTime(selectedAppointment.date)}</p>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500">Reason for Visit</h4>
                <p className="text-sm">{selectedAppointment.reason || "Not specified"}</p>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500">Status</h4>
                <p className="text-sm">
                  <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    selectedAppointment.status === "confirmed" 
                      ? "bg-secondary bg-opacity-10 text-secondary" 
                      : selectedAppointment.status === "pending"
                      ? "bg-yellow-100 text-yellow-800"
                      : selectedAppointment.status === "completed"
                      ? "bg-primary bg-opacity-10 text-primary"
                      : "bg-error bg-opacity-10 text-error"
                  }`}>
                    {selectedAppointment.status}
                  </span>
                </p>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500">Notes</h4>
                <p className="text-sm">{selectedAppointment.notes || "No notes"}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewPatientModal(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorDashboard;
