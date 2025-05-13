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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { updateUserProfile } from "../../store/authSlice";

const profileSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  phone: z.string().optional(),
  bio: z.string().optional(),
  qualification: z.string().min(2, "Qualification is required"),
  experience: z.coerce.number().min(0, "Experience must be a positive number"),
  consultationFee: z.coerce.number().min(0, "Fee must be a positive number"),
  specialtyId: z.coerce.number().min(1, "Specialty is required")
});

const DoctorProfile = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("profile");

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

  // Fetch reviews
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

  // Form setup
  const { register, handleSubmit, formState: { errors }, setValue, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.displayName || "",
      phone: "",
      bio: "",
      qualification: "",
      experience: "",
      consultationFee: "",
      specialtyId: ""
    }
  });

  // Initialize form with doctor data
  useEffect(() => {
    if (doctorData) {
      setValue("name", user?.displayName || "");
      setValue("phone", doctorData.phone || "");
      setValue("bio", doctorData.bio || "");
      setValue("qualification", doctorData.qualification || "");
      setValue("experience", doctorData.experience || "");
      setValue("consultationFee", doctorData.consultationFee || "");
      setValue("specialtyId", doctorData.specialtyId?.toString() || "");
    }
  }, [doctorData, setValue, user]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      const res = await apiRequest("PATCH", `/api/doctors/${doctorData.id}`, data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors/me"] });
      // Update display name in auth state
      dispatch(updateUserProfile({ displayName: data.name }));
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

  if (doctorLoading) {
    return <div className="p-6 text-center">Loading doctor data...</div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">My Profile</h1>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-6">
          <TabsTrigger value="profile">Profile Information</TabsTrigger>
          <TabsTrigger value="reviews">Patient Reviews</TabsTrigger>
        </TabsList>
        
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Doctor Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                <div className="flex items-center space-x-4 mb-6">
                  <div className="h-20 w-20 rounded-full bg-primary flex items-center justify-center text-2xl font-medium text-white">
                    {user?.displayName?.charAt(0) || "D"}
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
                  
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Specialty</Label>
                    <Select 
                      onValueChange={(value) => setValue("specialtyId", value)}
                      defaultValue={doctorData?.specialtyId?.toString()}
                    >
                      <SelectTrigger id="specialty">
                        <SelectValue placeholder="Select Specialty" />
                      </SelectTrigger>
                      <SelectContent>
                        {specialties?.map((specialty) => (
                          <SelectItem key={specialty.id} value={specialty.id.toString()}>
                            {specialty.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {errors.specialtyId && (
                      <p className="text-xs text-red-500">{errors.specialtyId.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="experience">Years of Experience</Label>
                    <Input id="experience" type="number" {...register("experience")} />
                    {errors.experience && (
                      <p className="text-xs text-red-500">{errors.experience.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="qualification">Qualifications</Label>
                    <Input id="qualification" {...register("qualification")} />
                    {errors.qualification && (
                      <p className="text-xs text-red-500">{errors.qualification.message}</p>
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="consultationFee">Consultation Fee ($)</Label>
                    <Input id="consultationFee" type="number" {...register("consultationFee")} />
                    {errors.consultationFee && (
                      <p className="text-xs text-red-500">{errors.consultationFee.message}</p>
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="bio">Professional Bio</Label>
                  <Textarea 
                    id="bio" 
                    {...register("bio")} 
                    placeholder="Tell patients about your professional background, specializations, and approach to patient care"
                    className="min-h-[120px]"
                  />
                  {errors.bio && (
                    <p className="text-xs text-red-500">{errors.bio.message}</p>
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
        
        <TabsContent value="reviews">
          <Card>
            <CardHeader>
              <CardTitle>Patient Reviews</CardTitle>
            </CardHeader>
            <CardContent>
              {reviewsLoading ? (
                <div className="text-center p-6">Loading reviews...</div>
              ) : reviews && reviews.length > 0 ? (
                <div className="space-y-6">
                  {reviews.map((review) => (
                    <div key={review.id} className="border-b pb-6 last:border-0">
                      <div className="flex items-start">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600 mr-3">
                          {review.patient?.name?.charAt(0) || "P"}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium">{review.patient?.name || "Patient"}</h3>
                            <p className="text-xs text-gray-500">{formatDate(review.createdAt)}</p>
                          </div>
                          <div className="flex mt-1 mb-2">
                            {[...Array(5)].map((_, i) => (
                              <span key={i} className="material-icons text-yellow-400 text-sm">
                                {i < review.rating ? "star" : "star_outline"}
                              </span>
                            ))}
                          </div>
                          <p className="text-sm text-gray-700">{review.comment || "No comment provided."}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center p-8">
                  <span className="material-icons text-4xl text-gray-400 mb-2">rate_review</span>
                  <h3 className="text-lg font-medium text-gray-800 mb-2">No Reviews Yet</h3>
                  <p className="text-gray-500">You haven't received any patient reviews yet.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DoctorProfile;
