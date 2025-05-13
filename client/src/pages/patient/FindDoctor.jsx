import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import { Calendar } from "@/components/ui/calendar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const FindDoctor = () => {
  const { user } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [appointmentDate, setAppointmentDate] = useState(new Date());
  const [viewDoctorModal, setViewDoctorModal] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedTimeSlot, setSelectedTimeSlot] = useState("");
  const [appointmentReason, setAppointmentReason] = useState("");
  const [bookingStep, setBookingStep] = useState(1);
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

  // Fetch all doctors
  const { data: doctors, isLoading } = useQuery({
    queryKey: ["/api/doctors"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/doctors?status=approved", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch doctors");
        return res.json();
      } catch (error) {
        console.error("Error fetching doctors:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });

  // Fetch specialties
  const { data: specialties } = useQuery({
    queryKey: ["/api/specialties"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/specialties", {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch specialties");
        return res.json();
      } catch (error) {
        console.error("Error fetching specialties:", error);
        throw error;
      }
    },
    enabled: !!user?.uid,
  });

  // Fetch doctor details when selected
  const { data: doctorDetails, isLoading: doctorDetailsLoading } = useQuery({
    queryKey: ["/api/doctors", selectedDoctor?.id],
    queryFn: async () => {
      try {
        const res = await fetch(`/api/doctors/${selectedDoctor.id}`, {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch doctor details");
        return res.json();
      } catch (error) {
        console.error("Error fetching doctor details:", error);
        throw error;
      }
    },
    enabled: !!selectedDoctor && !!user?.uid,
  });

  // Book appointment mutation
  const bookAppointmentMutation = useMutation({
    mutationFn: async (appointmentData) => {
      const res = await apiRequest("POST", "/api/appointments", appointmentData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Success",
        description: "Appointment booked successfully",
      });
      setViewDoctorModal(false);
      setSelectedDoctor(null);
      setSelectedTimeSlot("");
      setAppointmentReason("");
      setBookingStep(1);
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to book appointment",
      });
    },
  });

  // Filter doctors by search term and specialty
  const filteredDoctors = doctors?.filter(doctor => {
    const matchesSearch = 
      doctor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.specialty?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSpecialty = specialtyFilter 
      ? doctor.specialtyId === parseInt(specialtyFilter)
      : true;
    
    return matchesSearch && matchesSpecialty;
  }) || [];

  // View doctor profile and availability
  const handleViewDoctor = (doctor) => {
    setSelectedDoctor(doctor);
    setViewDoctorModal(true);
    setBookingStep(1);
  };

  // Handle booking appointment
  const handleBookAppointment = () => {
    if (!selectedTimeSlot) {
      toast({
        variant: "destructive",
        title: "Time slot required",
        description: "Please select a time slot for your appointment",
      });
      return;
    }

    // Combine date and time
    const [hours, minutes] = selectedTimeSlot.split(":");
    const appointmentDateTime = new Date(appointmentDate);
    appointmentDateTime.setHours(parseInt(hours, 10));
    appointmentDateTime.setMinutes(parseInt(minutes, 10));

    // Book appointment
    bookAppointmentMutation.mutate({
      doctorId: selectedDoctor.id,
      patientId: patientData.id,
      date: appointmentDateTime.toISOString(),
      reason: appointmentReason,
      status: "pending"
    });
  };

  // Generate time slots based on doctor availability
  const getAvailableTimeSlots = () => {
    if (!doctorDetails?.availability) return [];

    // Get day of week for selected date (0 = Sunday, 1 = Monday, etc.)
    const dayOfWeek = appointmentDate.getDay();
    
    // Find availability for the selected day
    const dayAvailability = doctorDetails.availability.filter(
      slot => parseInt(slot.dayOfWeek) === dayOfWeek
    );

    if (dayAvailability.length === 0) return [];

    // Generate time slots in 30-minute intervals within the available hours
    const timeSlots = [];
    
    dayAvailability.forEach(availability => {
      const [startHour, startMinute] = availability.startTime.split(":").map(Number);
      const [endHour, endMinute] = availability.endTime.split(":").map(Number);
      
      let currentHour = startHour;
      let currentMinute = startMinute;
      
      while (
        currentHour < endHour || 
        (currentHour === endHour && currentMinute < endMinute)
      ) {
        timeSlots.push(
          `${currentHour.toString().padStart(2, "0")}:${currentMinute.toString().padStart(2, "0")}`
        );
        
        currentMinute += 30;
        if (currentMinute >= 60) {
          currentHour += 1;
          currentMinute = 0;
        }
      }
    });

    return timeSlots;
  };

  // Format rating display
  const renderRatingStars = (rating) => {
    return (
      <div className="flex">
        {[...Array(5)].map((_, i) => (
          <span key={i} className="material-icons text-yellow-400 text-sm">
            {i < Math.floor(rating || 0) ? 'star' : 
              i === Math.floor(rating || 0) && (rating || 0) % 1 >= 0.5 ? 'star_half' : 
              'star_outline'}
          </span>
        ))}
        <span className="ml-1 text-sm text-gray-600">{rating?.toFixed(1) || "N/A"}</span>
      </div>
    );
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-800 mb-6">Find a Doctor</h1>
      
      {/* Search and Filter Section */}
      <div className="bg-white rounded-lg shadow mb-6 p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Input 
              type="text" 
              placeholder="Search by name or keyword" 
              className="pl-8 pr-4 py-2"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <span className="material-icons text-gray-400 absolute left-2 top-2 text-sm">search</span>
          </div>
          
          <div>
            <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Select Specialty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Specialties</SelectItem>
                {specialties?.map((specialty) => (
                  <SelectItem key={specialty.id} value={specialty.id.toString()}>
                    {specialty.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Input 
              type="date" 
              value={appointmentDate.toISOString().split('T')[0]}
              onChange={(e) => setAppointmentDate(new Date(e.target.value))}
            />
          </div>
        </div>
        
        <div className="mt-4 flex justify-end">
          <Button className="bg-primary hover:bg-primary-dark text-white">
            Search Doctors
          </Button>
        </div>
      </div>
      
      {/* Doctor Listing */}
      {isLoading ? (
        <div className="text-center p-8">Loading doctors...</div>
      ) : filteredDoctors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDoctors.map((doctor) => (
            <Card key={doctor.id} className="hover:shadow-lg transition-shadow">
              <CardContent className="p-0">
                <div className="p-4 border-b">
                  <div className="flex items-start">
                    <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center text-xl font-medium text-gray-600 mr-4">
                      {doctor.name?.charAt(0) || "D"}
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-800">{doctor.name}</h3>
                      <p className="text-sm text-gray-600">{doctor.specialty}</p>
                      <div className="flex items-center mt-1">
                        {renderRatingStars(doctor.rating)}
                        <span className="text-sm text-gray-600 ml-1">
                          ({doctor.reviews?.length || 0} reviews)
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="p-4">
                  <p className="text-sm text-gray-600 mb-4">
                    <span className="font-medium">Experience:</span> {doctor.experience} years
                  </p>
                  <p className="text-sm text-gray-600 mb-4">
                    <span className="font-medium">Consultation Fee:</span> ${doctor.consultationFee || "N/A"}
                  </p>
                  
                  <Button 
                    className="w-full mt-4 bg-primary hover:bg-primary-dark text-white"
                    onClick={() => handleViewDoctor(doctor)}
                  >
                    View Profile & Book
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center bg-white rounded-lg shadow p-8">
          <span className="material-icons text-4xl text-gray-400 mb-2">search_off</span>
          <h3 className="text-lg font-medium text-gray-800 mb-2">No Doctors Found</h3>
          <p className="text-gray-500">
            {searchTerm || specialtyFilter ? 
              "No doctors match your search criteria. Try adjusting your filters." : 
              "There are no doctors available at the moment."}
          </p>
        </div>
      )}
      
      {/* Doctor Profile & Booking Modal */}
      <Dialog open={viewDoctorModal} onOpenChange={setViewDoctorModal}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>
              {bookingStep === 1 ? "Doctor Profile" : "Book Appointment"}
            </DialogTitle>
          </DialogHeader>
          
          {doctorDetailsLoading ? (
            <div className="py-6 text-center">Loading doctor details...</div>
          ) : bookingStep === 1 && selectedDoctor ? (
            <div className="py-4">
              <div className="flex items-start mb-6">
                <div className="h-16 w-16 rounded-full bg-gray-200 flex items-center justify-center text-xl font-medium text-gray-600 mr-4">
                  {selectedDoctor.name?.charAt(0) || "D"}
                </div>
                <div>
                  <h3 className="font-bold text-gray-800">{selectedDoctor.name}</h3>
                  <p className="text-sm text-gray-600">{selectedDoctor.specialty}</p>
                  <div className="flex items-center mt-1">
                    {renderRatingStars(selectedDoctor.rating)}
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div>
                  <p className="text-sm text-gray-500 font-medium">Experience</p>
                  <p className="text-sm">{selectedDoctor.experience} years</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Consultation Fee</p>
                  <p className="text-sm">${selectedDoctor.consultationFee || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Qualification</p>
                  <p className="text-sm">{doctorDetails?.qualification || "N/A"}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 font-medium">Phone</p>
                  <p className="text-sm">{doctorDetails?.phone || "N/A"}</p>
                </div>
              </div>
              
              {doctorDetails?.bio && (
                <div className="mb-6">
                  <p className="text-sm text-gray-500 font-medium">About</p>
                  <p className="text-sm text-gray-700">{doctorDetails.bio}</p>
                </div>
              )}
              
              {doctorDetails?.reviews?.length > 0 && (
                <div className="mb-6">
                  <p className="text-sm text-gray-500 font-medium mb-2">Patient Reviews</p>
                  <div className="max-h-40 overflow-y-auto space-y-3">
                    {doctorDetails.reviews.slice(0, 3).map((review) => (
                      <div key={review.id} className="border-b pb-2">
                        <div className="flex">
                          {[...Array(5)].map((_, i) => (
                            <span key={i} className="material-icons text-yellow-400 text-xs">
                              {i < review.rating ? "star" : "star_outline"}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-gray-700 mt-1">{review.comment || "No comment provided."}</p>
                        <p className="text-xs text-gray-500 mt-1">{review.patient?.name || "Patient"}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              <Button 
                className="w-full bg-primary hover:bg-primary-dark text-white"
                onClick={() => setBookingStep(2)}
              >
                Book Appointment
              </Button>
            </div>
          ) : bookingStep === 2 && selectedDoctor ? (
            <div className="py-4">
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Select Date</p>
                <Calendar
                  mode="single"
                  selected={appointmentDate}
                  onSelect={setAppointmentDate}
                  className="rounded-md border"
                  disabled={(date) => {
                    // Disable past dates
                    return date < new Date(new Date().setHours(0, 0, 0, 0));
                  }}
                />
              </div>
              
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Available Time Slots</p>
                {getAvailableTimeSlots().length > 0 ? (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {getAvailableTimeSlots().map((timeSlot) => (
                      <button
                        key={timeSlot}
                        className={`px-3 py-2 text-sm border rounded-md transition-colors ${
                          selectedTimeSlot === timeSlot
                            ? "border-primary bg-primary text-white"
                            : "border-primary text-primary hover:bg-primary hover:text-white"
                        }`}
                        onClick={() => setSelectedTimeSlot(timeSlot)}
                      >
                        {timeSlot}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No available slots for this day</p>
                )}
              </div>
              
              <div className="mb-6">
                <p className="text-sm font-medium text-gray-700 mb-2">Reason for Visit</p>
                <Textarea
                  placeholder="Briefly describe your symptoms or reason for the appointment"
                  value={appointmentReason}
                  onChange={(e) => setAppointmentReason(e.target.value)}
                  className="resize-none"
                  rows={4}
                />
              </div>
              
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setBookingStep(1)}
                >
                  Back
                </Button>
                <Button
                  className="flex-1 bg-primary hover:bg-primary-dark text-white"
                  onClick={handleBookAppointment}
                  disabled={!selectedTimeSlot || bookAppointmentMutation.isPending}
                >
                  {bookAppointmentMutation.isPending ? "Booking..." : "Confirm Booking"}
                </Button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default FindDoctor;
