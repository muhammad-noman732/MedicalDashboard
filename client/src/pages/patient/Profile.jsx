import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { updateUserProfile } from "../../store/authSlice";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  medicalHistory: z.string().optional().nullable()
});

const PatientProfile = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");

  // Fetch patient data
  const { data: patientData, isLoading } = useQuery({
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
  const { data: appointments } = useQuery({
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

  // Form setup
  const { register, handleSubmit, formState: { errors }, setValue } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.displayName || "",
      phone: "",
      address: "",
      medicalHistory: ""
    }
  });

  // Initialize form with patient data
  useEffect(() => {
    if (patientData) {
      setValue("name", user?.displayName || "");
      setValue("phone", patientData.phone || "");
      setValue("address", patientData.address || "");
      setValue("medicalHistory", patientData.medicalHistory || "");
    }
  }, [patientData, setValue, user]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      const res = await apiRequest("PATCH", `/api/patients/${patientData.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/patients/me"] });
      // Update display name in auth state
      dispatch(updateUserProfile({ displayName: getValues().name }));
      toast({
        title: "Success",
        description: "Profile updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update profile",
      });
    },
  });

  // Handle form submission
  const onSubmit = (data) => {
    updateProfileMutation.mutate(data);
  };

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  // Get recent appointments
  const recentAppointments = appointments?.slice(0, 5) || [];

  // Get total number of appointments by status
  const totalAppointments = appointments?.length || 0;
  const completedAppointments = appointments?.filter(a => a.status === "completed").length || 0;
  const cancelledAppointments = appointments?.filter(a => a.status === "cancelled").length || 0;
  const upcomingAppointments = appointments?.filter(a => {
    const appointmentDate = new Date(a.date);
    const now = new Date();
    return appointmentDate > now && (a.status === "pending" || a.status === "confirmed");
  }).length || 0;

  if (isLoading) {
    return <div className="p-6 text-center">Loading profile data...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="profile">Profile Information</TabsTrigger>
          <TabsTrigger value="history">Medical History</TabsTrigger>
          <TabsTrigger value="stats">Visit Statistics</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-2xl font-medium text-white">
                    {user?.displayName?.charAt(0) || "P"}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{user?.displayName}</h2>
                    <p className="text-gray-500">{user?.email}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" {...register("name")} />
                    {errors.name && (
                      <p className="text-xs text-red-500">{errors.name.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" {...register("phone")} />
                    {errors.phone && (
                      <p className="text-xs text-red-500">{errors.phone.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea id="address" {...register("address")} />
                  {errors.address && (
                    <p className="text-xs text-red-500">{errors.address.message}</p>
                  )}
                </div>
                
                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Medical History</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="medicalHistory">Medical History</Label>
                  <Textarea 
                    id="medicalHistory" 
                    {...register("medicalHistory")}
                    className="min-h-[200px]" 
                    placeholder="Include any chronic conditions, allergies, past surgeries, or other important medical information that doctors should know about."
                  />
                  {errors.medicalHistory && (
                    <p className="text-xs text-red-500">{errors.medicalHistory.message}</p>
                  )}
                </div>
                
                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="stats">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Appointment Statistics</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-primary">{totalAppointments}</p>
                    <p className="text-sm text-gray-600">Total Appointments</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-secondary">{completedAppointments}</p>
                    <p className="text-sm text-gray-600">Completed</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-yellow-500">{upcomingAppointments}</p>
                    <p className="text-sm text-gray-600">Upcoming</p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-lg text-center">
                    <p className="text-3xl font-bold text-error">{cancelledAppointments}</p>
                    <p className="text-sm text-gray-600">Cancelled</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Recent Appointments</CardTitle>
              </CardHeader>
              <CardContent>
                {recentAppointments.length > 0 ? (
                  <div className="space-y-4">
                    {recentAppointments.map((appointment) => (
                      <div key={appointment.id} className="flex items-center p-3 bg-gray-50 rounded-md">
                        <div className="h-10 w-10 rounded-full bg-primary bg-opacity-10 flex items-center justify-center text-primary mr-3">
                          <span className="material-icons text-sm">event_note</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Dr. {appointment.doctor?.name || "Doctor"}</p>
                          <p className="text-xs text-gray-500">{formatDate(appointment.date)}</p>
                        </div>
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full
                          ${appointment.status === "confirmed" ? "bg-secondary bg-opacity-10 text-secondary" : 
                            appointment.status === "pending" ? "bg-yellow-100 text-yellow-800" :
                            appointment.status === "completed" ? "bg-primary bg-opacity-10 text-primary" : 
                            "bg-error bg-opacity-10 text-error"}`}>
                          {appointment.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-6">
                    <p className="text-gray-500">No appointments yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientProfile;
