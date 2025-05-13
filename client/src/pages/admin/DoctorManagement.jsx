import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle,
  DialogFooter 
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";

const DoctorManagement = () => {
  const { user } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("");
  const [isAddDoctorModalOpen, setIsAddDoctorModalOpen] = useState(false);
  const [isEditDoctorModalOpen, setIsEditDoctorModalOpen] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const itemsPerPage = 10;

  // Fetch all doctors
  const { data: doctors, isLoading } = useQuery({
    queryKey: ["/api/doctors"],
    queryFn: async () => {
      try {
        const res = await fetch("/api/doctors", {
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

  // Fetch specialties for select dropdown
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

  // Doctor form validation schema
  const doctorSchema = z.object({
    userId: z.number().optional(),
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Valid email is required"),
    specialtyId: z.coerce.number().min(1, "Specialty is required"),
    experience: z.coerce.number().min(0, "Experience must be a positive number"),
    qualification: z.string().min(2, "Qualification is required"),
    bio: z.string().optional(),
    phone: z.string().optional(),
    consultationFee: z.coerce.number().min(0, "Fee must be a positive number"),
    status: z.string().optional()
  });

  // Form for adding or editing doctors
  const { register, handleSubmit, reset, formState: { errors }, setValue } = useForm({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      name: "",
      email: "",
      specialtyId: "",
      experience: "",
      qualification: "",
      bio: "",
      phone: "",
      consultationFee: ""
    }
  });

  // Update form values when editing a doctor
  useEffect(() => {
    if (selectedDoctor) {
      setValue("name", selectedDoctor.name || "");
      setValue("email", selectedDoctor.email || "");
      setValue("specialtyId", selectedDoctor.specialtyId || "");
      setValue("experience", selectedDoctor.experience || "");
      setValue("qualification", selectedDoctor.qualification || "");
      setValue("bio", selectedDoctor.bio || "");
      setValue("phone", selectedDoctor.phone || "");
      setValue("consultationFee", selectedDoctor.consultationFee || "");
      setValue("userId", selectedDoctor.userId || "");
    }
  }, [selectedDoctor, setValue]);

  // Add doctor mutation
  const addDoctorMutation = useMutation({
    mutationFn: async (doctorData) => {
      const response = await apiRequest("POST", "/api/doctors", doctorData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      setIsAddDoctorModalOpen(false);
      reset();
      toast({
        title: "Success",
        description: "Doctor added successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add doctor",
      });
    }
  });

  // Update doctor mutation
  const updateDoctorMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await apiRequest("PATCH", `/api/doctors/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      setIsEditDoctorModalOpen(false);
      setSelectedDoctor(null);
      reset();
      toast({
        title: "Success",
        description: "Doctor updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update doctor",
      });
    }
  });

  // Delete doctor mutation
  const deleteDoctorMutation = useMutation({
    mutationFn: async (id) => {
      const response = await apiRequest("DELETE", `/api/doctors/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors"] });
      setIsDeleteConfirmOpen(false);
      setSelectedDoctor(null);
      toast({
        title: "Success",
        description: "Doctor deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete doctor",
      });
    }
  });

  const onSubmitAddDoctor = (data) => {
    addDoctorMutation.mutate(data);
  };

  const onSubmitEditDoctor = (data) => {
    updateDoctorMutation.mutate({
      id: selectedDoctor.id,
      data
    });
  };

  const handleDeleteDoctor = () => {
    if (selectedDoctor) {
      deleteDoctorMutation.mutate(selectedDoctor.id);
    }
  };

  const openEditModal = (doctor) => {
    setSelectedDoctor(doctor);
    setIsEditDoctorModalOpen(true);
  };

  const openDeleteConfirm = (doctor) => {
    setSelectedDoctor(doctor);
    setIsDeleteConfirmOpen(true);
  };

  // Filter and search doctors
  const filteredDoctors = doctors?.filter(doctor => {
    const matchesSearch = doctor.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doctor.email?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSpecialty = specialtyFilter ? 
      doctor.specialtyId === parseInt(specialtyFilter) : true;
    
    return matchesSearch && matchesSpecialty;
  }) || [];

  // Pagination
  const totalPages = Math.ceil(filteredDoctors.length / itemsPerPage);
  const displayedDoctors = filteredDoctors.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  return (
    <div id="admin-doctors">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Doctor Management</h1>
        <Button
          className="bg-primary hover:bg-primary-dark text-white flex items-center"
          onClick={() => {
            reset();
            setIsAddDoctorModalOpen(true);
          }}
        >
          <span className="material-icons text-sm mr-1">add</span>
          Add Doctor
        </Button>
      </div>
      
      <div className="bg-white rounded-lg shadow mb-6">
        <div className="p-4 border-b">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div className="mb-4 md:mb-0">
              <h2 className="font-bold text-gray-800">All Doctors</h2>
            </div>
            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
              <div className="relative">
                <Input
                  type="text"
                  placeholder="Search doctors..."
                  className="pl-8 pr-4 py-2"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <span className="material-icons text-gray-400 absolute left-2 top-2 text-sm">search</span>
              </div>
              <Select value={specialtyFilter} onValueChange={setSpecialtyFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Specialties" />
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
          </div>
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
                  Rating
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
              {isLoading ? (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center">
                    Loading doctors...
                  </td>
                </tr>
              ) : displayedDoctors.length > 0 ? (
                displayedDoctors.map((doctor) => (
                  <tr key={doctor.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-base font-medium text-gray-600">
                          {doctor.name?.split(' ').map(n => n[0]).join('') || "DR"}
                        </div>
                        <div className="ml-3">
                          <div className="text-sm font-medium text-gray-900">{doctor.name}</div>
                          <div className="text-xs text-gray-500">{doctor.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{doctor.specialty}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">{doctor.experience} years</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        {[...Array(5)].map((_, i) => (
                          <span key={i} className="material-icons text-yellow-400 text-sm">
                            {i < Math.floor(doctor.rating || 0) ? 'star' : 
                              i === Math.floor(doctor.rating || 0) && (doctor.rating || 0) % 1 >= 0.5 ? 'star_half' : 
                              'star_outline'}
                          </span>
                        ))}
                        <span className="ml-1">{doctor.rating || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        doctor.status === "approved" 
                          ? "bg-secondary bg-opacity-10 text-secondary" 
                          : doctor.status === "pending"
                          ? "bg-yellow-100 text-yellow-800"
                          : "bg-error bg-opacity-10 text-error"
                      }`}>
                        {doctor.status || "inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <button 
                        className="text-primary hover:text-primary-dark mr-3"
                        onClick={() => openEditModal(doctor)}
                      >
                        <span className="material-icons text-sm">edit</span>
                      </button>
                      <button 
                        className="text-error hover:text-error-dark"
                        onClick={() => openDeleteConfirm(doctor)}
                      >
                        <span className="material-icons text-sm">delete</span>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="px-6 py-4 text-center">
                    No doctors found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {filteredDoctors.length > itemsPerPage && (
          <div className="px-6 py-4 border-t">
            <div className="flex justify-between items-center">
              <div className="text-sm text-gray-500">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to{" "}
                <span className="font-medium">
                  {Math.min(currentPage * itemsPerPage, filteredDoctors.length)}
                </span>{" "}
                of <span className="font-medium">{filteredDoctors.length}</span> doctors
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

      {/* Add Doctor Modal */}
      <Dialog open={isAddDoctorModalOpen} onOpenChange={setIsAddDoctorModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Doctor</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmitAddDoctor)}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input {...register("name")} />
                  {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input {...register("email")} />
                  {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Specialty</label>
                  <Select 
                    onValueChange={(value) => setValue("specialtyId", value)}
                    defaultValue=""
                  >
                    <SelectTrigger>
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
                  {errors.specialtyId && <p className="text-xs text-red-500">{errors.specialtyId.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Experience (years)</label>
                  <Input type="number" {...register("experience")} />
                  {errors.experience && <p className="text-xs text-red-500">{errors.experience.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Qualification</label>
                  <Input {...register("qualification")} />
                  {errors.qualification && <p className="text-xs text-red-500">{errors.qualification.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone</label>
                  <Input {...register("phone")} />
                  {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Consultation Fee ($)</label>
                  <Input type="number" {...register("consultationFee")} />
                  {errors.consultationFee && <p className="text-xs text-red-500">{errors.consultationFee.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select 
                    onValueChange={(value) => setValue("status", value)}
                    defaultValue="pending"
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bio</label>
                <textarea 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows="3"
                  {...register("bio")}
                ></textarea>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  reset();
                  setIsAddDoctorModalOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={addDoctorMutation.isPending}>
                {addDoctorMutation.isPending ? "Adding..." : "Add Doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Doctor Modal */}
      <Dialog open={isEditDoctorModalOpen} onOpenChange={setIsEditDoctorModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Edit Doctor</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmitEditDoctor)}>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Name</label>
                  <Input {...register("name")} />
                  {errors.name && <p className="text-xs text-red-500">{errors.name.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input {...register("email")} />
                  {errors.email && <p className="text-xs text-red-500">{errors.email.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Specialty</label>
                  <Select 
                    value={selectedDoctor?.specialtyId?.toString()}
                    onValueChange={(value) => setValue("specialtyId", value)}
                  >
                    <SelectTrigger>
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
                  {errors.specialtyId && <p className="text-xs text-red-500">{errors.specialtyId.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Experience (years)</label>
                  <Input type="number" {...register("experience")} />
                  {errors.experience && <p className="text-xs text-red-500">{errors.experience.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Qualification</label>
                  <Input {...register("qualification")} />
                  {errors.qualification && <p className="text-xs text-red-500">{errors.qualification.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Phone</label>
                  <Input {...register("phone")} />
                  {errors.phone && <p className="text-xs text-red-500">{errors.phone.message}</p>}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Consultation Fee ($)</label>
                  <Input type="number" {...register("consultationFee")} />
                  {errors.consultationFee && <p className="text-xs text-red-500">{errors.consultationFee.message}</p>}
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select 
                    value={selectedDoctor?.status}
                    onValueChange={(value) => setValue("status", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="approved">Approved</SelectItem>
                      <SelectItem value="rejected">Rejected</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Bio</label>
                <textarea 
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
                  rows="3"
                  {...register("bio")}
                ></textarea>
              </div>
            </div>
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => {
                  setSelectedDoctor(null);
                  setIsEditDoctorModalOpen(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateDoctorMutation.isPending}>
                {updateDoctorMutation.isPending ? "Updating..." : "Update Doctor"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteConfirmOpen} onOpenChange={setIsDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>Are you sure you want to delete {selectedDoctor?.name}?</p>
            <p className="text-sm text-gray-500 mt-2">This action cannot be undone.</p>
          </div>
          <DialogFooter>
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => {
                setSelectedDoctor(null);
                setIsDeleteConfirmOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button 
              type="button" 
              variant="destructive" 
              onClick={handleDeleteDoctor}
              disabled={deleteDoctorMutation.isPending}
            >
              {deleteDoctorMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DoctorManagement;
