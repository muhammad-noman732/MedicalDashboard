import { useState } from "react";
import { useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const DoctorAppointments = () => {
  const { user } = useSelector((state) => state.auth);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [statusFilter, setStatusFilter] = useState("");
  const [viewAppointmentModalOpen, setViewAppointmentModalOpen] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [appointmentNotes, setAppointmentNotes] = useState("");
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Fetch doctor data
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

  // Fetch appointments
  const { data: appointments, isLoading: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments", "doctor"],
    queryFn: async () => {
      if (!doctorData) return [];
      
      try {
        const res = await fetch(`/api/appointments?doctorId=${doctorData.id}`, {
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

  // Update appointment mutation
  const updateAppointmentMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await apiRequest("PATCH", `/api/appointments/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments", "doctor"] });
      setViewAppointmentModalOpen(false);
      toast({
        title: "Success",
        description: "Appointment updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update appointment",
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

  // Filter appointments by selected date and status
  const filteredAppointments = appointments?.filter(appointment => {
    const appointmentDate = new Date(appointment.date);
    const selectedDateStr = selectedDate.toDateString();
    const appointmentDateStr = appointmentDate.toDateString();
    
    const matchesDate = selectedDateStr === appointmentDateStr;
    const matchesStatus = statusFilter ? appointment.status === statusFilter : true;
    
    return matchesDate && matchesStatus;
  }) || [];

  // View appointment details
  const handleViewAppointment = (appointment) => {
    setSelectedAppointment(appointment);
    setAppointmentNotes(appointment.notes || "");
    setViewAppointmentModalOpen(true);
  };

  // Update appointment status
  const handleUpdateStatus = (status) => {
    if (selectedAppointment) {
      updateAppointmentMutation.mutate({
        id: selectedAppointment.id,
        data: { 
          status,
          notes: appointmentNotes 
        }
      });
    }
  };

  // Save notes
  const handleSaveNotes = () => {
    if (selectedAppointment) {
      updateAppointmentMutation.mutate({
        id: selectedAppointment.id,
        data: { notes: appointmentNotes }
      });
    }
  };

  if (doctorLoading) {
    return <div className="p-6 text-center">Loading doctor data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">My Appointments</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Calendar and Filters */}
        <div className="lg:col-span-1 bg-white rounded-lg shadow p-4">
          <div className="mb-4">
            <h2 className="font-medium text-gray-800 mb-2">Select Date</h2>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
            />
          </div>
          <div className="mb-4">
            <h2 className="font-medium text-gray-800 mb-2">Filter by Status</h2>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <h2 className="font-medium text-gray-800 mb-2">Summary</h2>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Total Appointments:</span>
                <span className="text-sm font-medium">{filteredAppointments.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Confirmed:</span>
                <span className="text-sm font-medium">
                  {filteredAppointments.filter(a => a.status === 'confirmed').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Pending:</span>
                <span className="text-sm font-medium">
                  {filteredAppointments.filter(a => a.status === 'pending').length}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Completed:</span>
                <span className="text-sm font-medium">
                  {filteredAppointments.filter(a => a.status === 'completed').length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Appointments List */}
        <div className="lg:col-span-3 bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b">
            <h2 className="font-bold text-gray-800">
              Appointments for {selectedDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
          </div>
          
          {appointmentsLoading ? (
            <div className="p-6 text-center">Loading appointments...</div>
          ) : filteredAppointments.length > 0 ? (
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
                  {filteredAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
                            {appointment.patient?.name?.[0] || "P"}
                          </div>
                          <div className="ml-3">
                            <div className="text-sm font-medium text-gray-900">
                              {appointment.patient?.name || "Patient"}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {formatTime(appointment.date)}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {appointment.reason || "Consultation"}
                        </div>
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
                          onClick={() => handleViewAppointment(appointment)}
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
              No appointments found for this date
            </div>
          )}
        </div>
      </div>

      {/* View Appointment Modal */}
      <Dialog open={viewAppointmentModalOpen} onOpenChange={setViewAppointmentModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Appointment Details</DialogTitle>
          </DialogHeader>
          {selectedAppointment && (
            <div className="py-4">
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Patient</h3>
                  <p className="text-sm font-medium">{selectedAppointment.patient?.name || "Patient"}</p>
                </div>
                <div>
                  <h3 className="text-sm font-medium text-gray-500">Date & Time</h3>
                  <p className="text-sm font-medium">
                    {formatDate(selectedAppointment.date)} at {formatTime(selectedAppointment.date)}
                  </p>
                </div>
              </div>
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-500">Reason</h3>
                <p className="text-sm">{selectedAppointment.reason || "Not specified"}</p>
              </div>
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-500">Status</h3>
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
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-500">Notes</h3>
                <Textarea 
                  value={appointmentNotes} 
                  onChange={(e) => setAppointmentNotes(e.target.value)}
                  placeholder="Add appointment notes here..."
                  className="mt-2"
                  rows={4}
                />
                <Button 
                  size="sm" 
                  className="mt-2"
                  onClick={handleSaveNotes}
                  disabled={updateAppointmentMutation.isPending}
                >
                  Save Notes
                </Button>
              </div>
              <div className="mb-4">
                <h3 className="text-sm font-medium text-gray-500">Update Status</h3>
                <div className="flex gap-2 mt-2">
                  <Button
                    size="sm"
                    variant={selectedAppointment.status === "confirmed" ? "default" : "outline"}
                    className={selectedAppointment.status === "confirmed" ? "bg-secondary hover:bg-secondary-dark" : ""}
                    onClick={() => handleUpdateStatus("confirmed")}
                    disabled={updateAppointmentMutation.isPending}
                  >
                    Confirm
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedAppointment.status === "completed" ? "default" : "outline"}
                    className={selectedAppointment.status === "completed" ? "bg-primary hover:bg-primary-dark" : ""}
                    onClick={() => handleUpdateStatus("completed")}
                    disabled={updateAppointmentMutation.isPending}
                  >
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant={selectedAppointment.status === "cancelled" ? "default" : "outline"}
                    className={selectedAppointment.status === "cancelled" ? "bg-error hover:bg-error-dark" : ""}
                    onClick={() => handleUpdateStatus("cancelled")}
                    disabled={updateAppointmentMutation.isPending}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewAppointmentModalOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorAppointments;
