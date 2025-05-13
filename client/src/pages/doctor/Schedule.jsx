import { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

const Schedule = () => {
  const { user } = useSelector((state) => state.auth);
  const [addSlotModalOpen, setAddSlotModalOpen] = useState(false);
  const [editSlotModalOpen, setEditSlotModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [newSlot, setNewSlot] = useState({
    dayOfWeek: "1",
    startTime: "09:00",
    endTime: "17:00"
  });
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

  // Fetch availability slots
  const { data: availabilitySlots, isLoading: slotsLoading } = useQuery({
    queryKey: ["/api/doctors", doctorData?.id, "availability"],
    queryFn: async () => {
      if (!doctorData) return [];
      
      try {
        const res = await fetch(`/api/doctors/${doctorData.id}/availability`, {
          headers: {
            Authorization: user?.uid || "",
          },
        });
        if (!res.ok) throw new Error("Failed to fetch availability");
        return res.json();
      } catch (error) {
        console.error("Error fetching availability:", error);
        throw error;
      }
    },
    enabled: !!doctorData && !!user?.uid,
  });

  // Create availability slot mutation
  const createSlotMutation = useMutation({
    mutationFn: async (slotData) => {
      const res = await apiRequest("POST", `/api/doctors/${doctorData.id}/availability`, slotData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors", doctorData?.id, "availability"] });
      setAddSlotModalOpen(false);
      setNewSlot({
        dayOfWeek: "1",
        startTime: "09:00",
        endTime: "17:00"
      });
      toast({
        title: "Success",
        description: "Availability slot added successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to add availability slot",
      });
    },
  });

  // Update availability slot mutation
  const updateSlotMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const res = await apiRequest("PATCH", `/api/doctors/${doctorData.id}/availability/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors", doctorData?.id, "availability"] });
      setEditSlotModalOpen(false);
      setSelectedSlot(null);
      toast({
        title: "Success",
        description: "Availability slot updated successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to update availability slot",
      });
    },
  });

  // Delete availability slot mutation
  const deleteSlotMutation = useMutation({
    mutationFn: async (id) => {
      const res = await apiRequest("DELETE", `/api/doctors/${doctorData.id}/availability/${id}`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/doctors", doctorData?.id, "availability"] });
      setDeleteConfirmOpen(false);
      setSelectedSlot(null);
      toast({
        title: "Success",
        description: "Availability slot deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to delete availability slot",
      });
    },
  });

  // Handle form input changes for new slot
  const handleNewSlotChange = (field, value) => {
    setNewSlot(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle form input changes for editing slot
  const handleEditSlotChange = (field, value) => {
    setSelectedSlot(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle form submission for new slot
  const handleAddSlot = () => {
    createSlotMutation.mutate(newSlot);
  };

  // Handle form submission for editing slot
  const handleUpdateSlot = () => {
    if (selectedSlot) {
      updateSlotMutation.mutate({
        id: selectedSlot.id,
        data: {
          dayOfWeek: selectedSlot.dayOfWeek,
          startTime: selectedSlot.startTime,
          endTime: selectedSlot.endTime
        }
      });
    }
  };

  // Handle delete slot
  const handleDeleteSlot = () => {
    if (selectedSlot) {
      deleteSlotMutation.mutate(selectedSlot.id);
    }
  };

  // Open edit modal and set selected slot
  const handleEditSlot = (slot) => {
    setSelectedSlot({ ...slot });
    setEditSlotModalOpen(true);
  };

  // Open delete confirmation dialog
  const handleDeleteConfirm = (slot) => {
    setSelectedSlot(slot);
    setDeleteConfirmOpen(true);
  };

  // Helper function to get day name from day of week
  const getDayName = (dayOfWeek) => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    return days[dayOfWeek] || `Day ${dayOfWeek}`;
  };

  // Group slots by day of week
  const slotsByDay = availabilitySlots?.reduce((acc, slot) => {
    const day = slot.dayOfWeek;
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(slot);
    return acc;
  }, {}) || {};

  if (doctorLoading) {
    return <div className="p-6 text-center">Loading doctor data...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">My Schedule</h1>
        <Button 
          onClick={() => setAddSlotModalOpen(true)}
          className="bg-primary hover:bg-primary-dark text-white flex items-center"
        >
          <span className="material-icons text-sm mr-1">add</span>
          Add Availability
        </Button>
      </div>

      {slotsLoading ? (
        <div className="text-center p-8">Loading availability slots...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Object.keys(slotsByDay).length > 0 ? (
            Object.entries(slotsByDay).map(([day, slots]) => (
              <Card key={day} className="shadow hover:shadow-md transition-shadow">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg">{getDayName(parseInt(day))}</CardTitle>
                </CardHeader>
                <CardContent>
                  {slots.map((slot) => (
                    <div key={slot.id} className="flex justify-between items-center mb-3 p-3 bg-gray-50 rounded-md">
                      <div>
                        <p className="text-sm font-medium">
                          {slot.startTime} - {slot.endTime}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <button 
                          className="text-primary hover:text-primary-dark"
                          onClick={() => handleEditSlot(slot)}
                        >
                          <span className="material-icons text-sm">edit</span>
                        </button>
                        <button 
                          className="text-error hover:text-error-dark"
                          onClick={() => handleDeleteConfirm(slot)}
                        >
                          <span className="material-icons text-sm">delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center p-8 bg-white rounded-lg shadow">
              <span className="material-icons text-4xl text-gray-400 mb-2">schedule</span>
              <h3 className="text-lg font-medium text-gray-800 mb-2">No Availability Set</h3>
              <p className="text-gray-500 mb-4">You haven't set up your availability schedule yet.</p>
              <Button onClick={() => setAddSlotModalOpen(true)}>Add Availability</Button>
            </div>
          )}
        </div>
      )}

      {/* Add Availability Slot Modal */}
      <Dialog open={addSlotModalOpen} onOpenChange={setAddSlotModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Availability Slot</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Day of Week</label>
              <Select 
                value={newSlot.dayOfWeek}
                onValueChange={(value) => handleNewSlotChange("dayOfWeek", value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select Day" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">Sunday</SelectItem>
                  <SelectItem value="1">Monday</SelectItem>
                  <SelectItem value="2">Tuesday</SelectItem>
                  <SelectItem value="3">Wednesday</SelectItem>
                  <SelectItem value="4">Thursday</SelectItem>
                  <SelectItem value="5">Friday</SelectItem>
                  <SelectItem value="6">Saturday</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Start Time</label>
                <Input 
                  type="time" 
                  value={newSlot.startTime}
                  onChange={(e) => handleNewSlotChange("startTime", e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">End Time</label>
                <Input 
                  type="time" 
                  value={newSlot.endTime}
                  onChange={(e) => handleNewSlotChange("endTime", e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setAddSlotModalOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAddSlot}
              disabled={createSlotMutation.isPending}
            >
              {createSlotMutation.isPending ? "Adding..." : "Add Slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Availability Slot Modal */}
      <Dialog open={editSlotModalOpen} onOpenChange={setEditSlotModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Availability Slot</DialogTitle>
          </DialogHeader>
          {selectedSlot && (
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Day of Week</label>
                <Select 
                  value={selectedSlot.dayOfWeek.toString()}
                  onValueChange={(value) => handleEditSlotChange("dayOfWeek", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select Day" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Sunday</SelectItem>
                    <SelectItem value="1">Monday</SelectItem>
                    <SelectItem value="2">Tuesday</SelectItem>
                    <SelectItem value="3">Wednesday</SelectItem>
                    <SelectItem value="4">Thursday</SelectItem>
                    <SelectItem value="5">Friday</SelectItem>
                    <SelectItem value="6">Saturday</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Start Time</label>
                  <Input 
                    type="time" 
                    value={selectedSlot.startTime}
                    onChange={(e) => handleEditSlotChange("startTime", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">End Time</label>
                  <Input 
                    type="time" 
                    value={selectedSlot.endTime}
                    onChange={(e) => handleEditSlotChange("endTime", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setEditSlotModalOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateSlot}
              disabled={updateSlotMutation.isPending}
            >
              {updateSlotMutation.isPending ? "Updating..." : "Update Slot"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Confirm Delete</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>Are you sure you want to delete this availability slot?</p>
            <p className="text-sm text-gray-500 mt-2">
              This will remove the time slot from {selectedSlot && getDayName(selectedSlot.dayOfWeek)}.
            </p>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={handleDeleteSlot}
              disabled={deleteSlotMutation.isPending}
            >
              {deleteSlotMutation.isPending ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Schedule;
