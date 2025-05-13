import { useState } from "react";
import { useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const PatientAppointments = () => {
  const { user } = useSelector((state) => state.auth);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewAppointmentModal, setViewAppointmentModal] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("upcoming");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch patient data
  const { data: patientData } = useQuery({
    queryKey: ["/api/patients/me"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/patients/me", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch patient data");
        return res.json();
      } catch (error) {
        console.error("Error fetching patient data:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });

  // Fetch appointments
  const { data: appointments, isLoading } = useQuery({
    queryKey: ["/api/appointments", "patient"],
    queryFn: async () => {
      if (!patientData) return [];
      
      try {
        const res = await fetch(`/api/appointments?patientId=${patientData.id}`, {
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
    enabled: !!patientData && !!user?.uid,
  });

  // Cancel appointment mutation
  const cancelAppointmentMutation = useMutation({
    mutationFn: async (id) => {
      const res = await apiRequest("PATCH", `/api/appointments/${id}`, { status: "cancelled" });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", "patient"] });
      setCancelConfirmOpen(false);
      setViewAppointmentModal(false);
      toast({
        title: "Success",
        description: "Appointment cancelled successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to cancel appointment",
      });
    },
  });

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Format time for display
  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Get upcoming appointments (future dates with status pending or confirmed)
  const upcomingAppointments = appointments?.filter(appointment => {
    const appointmentDate = new Date(appointment.date);
    const now = new Date();
    return (
      appointmentDate > now && 
      (appointment.status === "pending" || appointment.status === "confirmed")
    );
  }) || [];

  // Get past appointments (past dates or completed/cancelled)
  const pastAppointments = appointments?.filter(appointment => {
    const appointmentDate = new Date(appointment.date);
    const now = new Date();
    return (
      appointmentDate <= now || 
      appointment.status === "completed" || 
      appointment.status === "cancelled"
    );
  }) || [];

  // Filter appointments by selected date
  const appointmentsByDate = appointments?.filter(appointment => {
    const appointmentDate = new Date(appointment.date);
    return appointmentDate.toDateString() === selectedDate.toDateString();
  }) || [];

  // View appointment details
  const handleViewAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setViewAppointmentModal(true);
  };

  // Open cancel confirmation dialog
  const handleCancelConfirm = () => {
    setCancelConfirmOpen(true);
  };

  // Cancel appointment
  const handleCancelAppointment = () => {
    if (selectedAppointment) {
      cancelAppointmentMutation.mutate(selectedAppointment.id);
    }
  };

  // Check if appointment can be cancelled (only pending or confirmed appointments more than 24 hours away)
  const canCancelAppointment = (appointment) => {
    if (!appointment) return false;
    
    const appointmentDate = new Date(appointment.date);
    const now = new Date();
    const hoursUntilAppointment = (appointmentDate - now) / (1000 * 60 * 60);
    
    return (
      (appointment.status === "pending" || appointment.status === "confirmed") && 
      hoursUntilAppointment > 24
    );
  };

  // Get status badge class
  const getStatusBadgeClass = (status) => {
    switch (status) {
      case "confirmed":
        return "bg-secondary bg-opacity-10 text-secondary";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "completed":
        return "bg-primary bg-opacity-10 text-primary";
      case "cancelled":
        return "bg-error bg-opacity-10 text-error";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return <div className="p-6 text-center">Loading appointments...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Appointments</h1>
      
      <div className="bg-white rounded-lg shadow">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <div className="px-6 py-4 border-b">
            <TabsList className="grid w-full max-w-md grid-cols-3">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
            </TabsList>
          </div>
          
          <TabsContent value="upcoming" className="p-6">
            {upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <div 
                    key={appointment.id} 
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    onClick={() => handleViewAppointment(appointment)}
                  >
                    <div className="flex items-start mb-3 md:mb-0">
                      <div className="h-12 w-12 rounded-full bg-primary bg-opacity-10 flex items-center justify-center text-primary mr-4">
                        <span className="material-icons">event_note</span>
                      </div>
                      <div>
                        <p className="font-medium">Dr. {appointment.doctor?.name || "Doctor"}</p>
                        <p className="text-sm text-gray-600">
                          {formatDate(appointment.date)} at {formatTime(appointment.date)}
                        </p>
                        <p className="text-sm text-gray-500">{appointment.reason || "Consultation"}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(appointment.status)}`}>
                        {appointment.status}
                      </span>
                      <button className="ml-4 text-primary">
                        <span className="material-icons text-sm">arrow_forward_ios</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8">
                <span className="material-icons text-4xl text-gray-400 mb-2">event_busy</span>
                <h3 className="text-lg font-medium text-gray-800 mb-2">No Upcoming Appointments</h3>
                <p className="text-gray-500 mb-4">You don't have any upcoming appointments scheduled.</p>
                <Button onClick={() => window.location.href = "/patient/find-doctor"}>
                  Find a Doctor
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="past" className="p-6">
            {pastAppointments.length > 0 ? (
              <div className="space-y-4">
                {pastAppointments.map((appointment) => (
                  <div 
                    key={appointment.id} 
                    className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    onClick={() => handleViewAppointment(appointment)}
                  >
                    <div className="flex items-start mb-3 md:mb-0">
                      <div className="h-12 w-12 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 mr-4">
                        <span className="material-icons">event_note</span>
                      </div>
                      <div>
                        <p className="font-medium">Dr. {appointment.doctor?.name || "Doctor"}</p>
                        <p className="text-sm text-gray-600">
                          {formatDate(appointment.date)} at {formatTime(appointment.date)}
                        </p>
                        <p className="text-sm text-gray-500">{appointment.reason || "Consultation"}</p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(appointment.status)}`}>
                        {appointment.status}
                      </span>
                      <button className="ml-4 text-primary">
                        <span className="material-icons text-sm">arrow_forward_ios</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center p-8">
                <span className="material-icons text-4xl text-gray-400 mb-2">history</span>
                <h3 className="text-lg font-medium text-gray-800 mb-2">No Past Appointments</h3>
                <p className="text-gray-500">You don't have any past appointments.</p>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="calendar" className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border"
                />
              </div>
              <div className="md:col-span-2">
                <h3 className="font-medium text-gray-800 mb-4">
                  Appointments for {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                </h3>
                
                {appointmentsByDate.length > 0 ? (
                  <div className="space-y-4">
                    {appointmentsByDate.map((appointment) => (
                      <div 
                        key={appointment.id} 
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        onClick={() => handleViewAppointment(appointment)}
                      >
                        <div className="flex items-center">
                          <div className="h-10 w-10 rounded-full bg-primary bg-opacity-10 flex items-center justify-center text-primary mr-3">
                            <span className="material-icons text-sm">schedule</span>
                          </div>
                          <div>
                            <p className="font-medium">Dr. {appointment.doctor?.name || "Doctor"}</p>
                            <p className="text-xs text-gray-500">{formatTime(appointment.date)}</p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(appointment.status)}`}>
                          {appointment.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-8 bg-gray-50 rounded-lg">
                    <p className="text-gray-500">No appointments scheduled for this date</p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* View Appointment Modal */}
      <Dialog open={viewAppointmentModal} onOpenChange={setViewAppointmentModal}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="py-4">
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-full bg-primary bg-opacity-10 flex items-center justify-center text-primary mr-3">
                    <span className="material-icons">person</span>
                  </div>
                  <div>
                    <p className="font-medium">Dr. {selectedAppointment.doctor?.name || "Doctor"}</p>
                    <p className="text-sm text-gray-500">{selectedAppointment.doctor?.specialty || "Specialist"}</p>
                  </div>
                </div>
                <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusBadgeClass(selectedAppointment.status)}`}>
                  {selectedAppointment.status}
                </span>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Date</p>
                  <p className="text-sm">{formatDate(selectedAppointment.date)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Time</p>
                  <p className="text-sm">{formatTime(selectedAppointment.date)}</p>
                </div>
              </div>
              
              <div className="mb-6">
                <p className="text-sm text-gray-500 font-medium">Reason for Visit</p>
                <p className="text-sm">{selectedAppointment.reason || "Not specified"}</p>
              </div>
              
              {selectedAppointment.notes && (
                <div className="mb-6">
                  <p className="text-sm text-gray-500 font-medium">Doctor's Notes</p>
                  <p className="text-sm">{selectedAppointment.notes}</p>
                </div>
              )}
              
              <div className="flex justify-end space-x-3">
                <Button onClick={() => setViewAppointmentModal(false)}>
                  Close
                </Button>
                {canCancelAppointment(selectedAppointment) && (
                  <Button 
                    variant="destructive" 
                    onClick={handleCancelConfirm}
                  >
                    Cancel Appointment
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Cancel Confirmation Dialog */}
      <Dialog open={cancelConfirmOpen} onOpenChange={setCancelConfirmOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Cancellation</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>Are you sure you want to cancel this appointment?</p>
            <p className="text-sm text-gray-500 mt-2">
              This action cannot be undone.
            </p>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setCancelConfirmOpen(false)}
            >
              No, Keep It
            </Button>
            <Button 
              variant="destructive"
              onClick={handleCancelAppointment}
              disabled={cancelAppointmentMutation.isPending}
            >
              {cancelAppointmentMutation.isPending ? "Cancelling..." : "Yes, Cancel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PatientAppointments;
