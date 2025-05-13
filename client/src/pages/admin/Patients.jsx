import { useState } from "react";
import { useSelector } from "react-redux";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter
} from "@/components/ui/dialog";

const Patients = () => {
  const { user } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [viewPatientModal, setViewPatientModal] = useState(false);
  const itemsPerPage = 10;

  // Fetch all patients
  const { data: patients, isLoading } = useQuery({
    queryKey: ["/api/patients"],
    queryFn: async () => {
      try {
        // Fetch users with patient role
        const res = await fetch("/api/users?role=patient", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        
        if (!res.ok) throw new Error("Failed to fetch patients");
        
        const users = await res.json();
        
        // For each user, fetch their patient data if available
        const patientsData = await Promise.all(
          users.map(async (user) => {
            try {
              const patientRes = await fetch(`/api/patients/${user.id}`, {
                headers: {
                  Authorization: user?.uid || "",
                },
              });
              
              if (patientRes.ok) {
                const patientData = await patientRes.json();
                return { ...user, ...patientData };
              }
              
              return user;
            } catch (error) {
              console.error(`Error fetching patient details for user ${user.id}:`, error);
              return user;
            }
          })
        );
        
        return patientsData;
      } catch (error) {
        console.error("Error fetching patients:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });

  // Fetch appointments for a specific patient
  const { data: patientAppointments, isFetching: appointmentsLoading } = useQuery({
    queryKey: ["/api/appointments", selectedPatient?.id],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/appointments?patientId=${selectedPatient.id}`, {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        
        if (!res.ok) throw new Error("Failed to fetch patient appointments");
        
        return res.json();
      } catch (error) {
        console.error("Error fetching patient appointments:", error);
        throw error;
      }
    },
    enabled: !!selectedPatient && !!user?.uid,
  });

  // Filter patients by search term
  const filteredPatients = patients?.filter(
    patient => 
      patient.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      patient.email?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  // Pagination
  const totalPages = Math.ceil(filteredPatients.length / itemsPerPage);
  const displayedPatients = filteredPatients.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // View patient details
  const handleViewPatient = (patient) => {
    setSelectedPatient(patient);
    setViewPatientModal(true);
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Patients</h1>
      </div>

      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="mb-4 sm:mb-0">
              <h2 className="font-bold text-gray-800">All Patients</h2>
            </div>
            <div className="relative w-full sm:w-64">
              <Input
                type="text"
                placeholder="Search patients..."
                className="pl-8 pr-4 py-2"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span className="material-icons text-gray-400 absolute left-2 top-2 text-sm">search</span>
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Patient
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registered On
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {isLoading ? (
                <tr>
                  <td colSpan="4" className="px-6 py-4 text-center">
                    Loading patients...
                  </td>
                </tr>
              ) : displayedPatients.length > 0 ? (
                displayedPatients.map((patient) => (
                  <tr key={patient.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-base font-medium text-gray-600">
                          {patient.name?.charAt(0) || "P"}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{patient.name}</div>
                          <div className="text-xs text-gray-500">{patient.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{patient.phone || "Not provided"}</div>
                      <div className="text-xs text-gray-500">{patient.address ? `${patient.address.slice(0, 20)}...` : "No address"}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{formatDate(patient.createdAt)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button 
                        className="text-primary hover:text-primary-dark"
                        onClick={() => handleViewPatient(patient)}
                      >
                        <span className="material-icons text-sm">visibility</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-4 text-center">
                    No patients found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {filteredPatients.length > itemsPerPage && (
          <div className="px-6 py-4 border-t">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-500">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-medium">
                  {Math.min(currentPage * itemsPerPage, filteredPatients.length)}
                </span>{" "}
                of <span className="font-medium">{filteredPatients.length}</span> patients
              </div>
              <div className="flex space-x-1">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(page => Math.max(page - 1, 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </Button>
                {[...Array(totalPages).keys()].map(page => (
                  <Button
                    key={page + 1}
                    variant={currentPage === page + 1 ? "default" : "outline"}
                    size="sm"
                    onClick={() => setCurrentPage(page + 1)}
                    className={currentPage === page + 1 ? "bg-primary text-white" : ""}
                  >
                    {page + 1}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(page => Math.min(page + 1, totalPages))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Patient Details Modal */}
      <Dialog open={viewPatientModal} onOpenChange={setViewPatientModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Patient Details</DialogTitle>
          </DialogHeader>
          {selectedPatient && (
            <div className="py-4">
              <div className="flex items-center mb-6">
                <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center text-xl font-medium text-gray-600 mr-4">
                  {selectedPatient.name?.charAt(0) || "P"}
                </div>
                <div>
                  <h3 className="text-lg font-semibold">{selectedPatient.name}</h3>
                  <p className="text-sm text-gray-500">{selectedPatient.email}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Phone</h4>
                  <p className="text-sm">{selectedPatient.phone || "Not provided"}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-gray-500">Registration Date</h4>
                  <p className="text-sm">{formatDate(selectedPatient.createdAt)}</p>
                </div>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500">Address</h4>
                <p className="text-sm">{selectedPatient.address || "Not provided"}</p>
              </div>

              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-500">Medical History</h4>
                <p className="text-sm">{selectedPatient.medicalHistory || "No medical history recorded"}</p>
              </div>

              <div>
                <h4 className="text-sm font-medium text-gray-500 mb-2">Recent Appointments</h4>
                {appointmentsLoading ? (
                  <p className="text-sm text-gray-500">Loading appointments...</p>
                ) : patientAppointments && patientAppointments.length > 0 ? (
                  <div className="max-h-48 overflow-y-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date
                          </th>
                          <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Doctor
                          </th>
                          <th scope="col" className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {patientAppointments.slice(0, 5).map((appointment) => (
                          <tr key={appointment.id}>
                            <td className="px-3 py-2 whitespace-nowrap text-xs">
                              {formatDate(appointment.date)}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-xs">
                              {appointment.doctor?.name || "Doctor"}
                            </td>
                            <td className="px-3 py-2 whitespace-nowrap text-xs">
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
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No appointments found</p>
                )}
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

export default Patients;
