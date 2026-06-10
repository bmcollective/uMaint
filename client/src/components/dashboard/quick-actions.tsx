import { useState, useEffect } from "react";
import { useMutation, useQueryClient, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Wrench, Loader2, Calendar, DollarSign, Clock } from "lucide-react";
import type { Property, EquipmentCategory, Equipment } from "@shared/schema";

interface GeneratedMaintenanceTask {
  title: string;
  description: string;
  instructions: string;
  frequency: number;
  priority: "low" | "medium" | "high";
  estimatedDurationHours: number;
  estimatedCostDIY: string;
  estimatedCostContractor: string;
}

// Form schemas
const taskFormSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  categoryId: z.string().optional(),
  equipmentId: z.string().optional(),
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  instructions: z.string().min(1, "Instructions are required"),
  frequencyNumber: z.coerce.number().min(1, "Frequency must be at least 1"),
  frequencyUnit: z.enum(["days", "weeks", "months", "years"]),
  priority: z.enum(["low", "medium", "high"]).optional(),
  category: z.string().optional(),
  dueDate: z.string().min(1, "Due date is required"),
});

const equipmentFormSchema = z.object({
  propertyId: z.string().min(1, "Property is required"),
  categoryId: z.string().min(1, "Category is required"),
  name: z.string().min(1, "Equipment name is required"),
  make: z.string().optional(),
  model: z.string().optional(),
  serialNumber: z.string().optional(),
  installationDate: z.string().optional(),
  notes: z.string().optional(),
});

export default function QuickActions() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isTaskDialogOpen, setIsTaskDialogOpen] = useState(false);
  const [isEquipmentDialogOpen, setIsEquipmentDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [createdEquipment, setCreatedEquipment] = useState<Equipment | null>(null);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState<GeneratedMaintenanceTask[]>([]);
  const [selectedTasks, setSelectedTasks] = useState<Set<number>>(new Set());
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);

  // Listen for custom events from other pages
  useEffect(() => {
    const handleOpenTaskDialog = () => setIsTaskDialogOpen(true);
    const handleOpenEquipmentDialog = () => setIsEquipmentDialogOpen(true);
    
    window.addEventListener('openTaskDialog', handleOpenTaskDialog);
    window.addEventListener('openEquipmentDialog', handleOpenEquipmentDialog);
    
    return () => {
      window.removeEventListener('openTaskDialog', handleOpenTaskDialog);
      window.removeEventListener('openEquipmentDialog', handleOpenEquipmentDialog);
    };
  }, []);

  // Get active property for tasks/equipment
  const { data: properties } = useQuery<Property[]>({
    queryKey: ["/api/properties"],
    retry: false,
  });
  const activeProperty = properties?.find(p => p.isActive);

  // Get equipment categories for equipment form
  const { data: categories } = useQuery<EquipmentCategory[]>({
    queryKey: ["/api/equipment-categories"],
    retry: false,
  });

  // Task form
  const taskForm = useForm<z.infer<typeof taskFormSchema>>({
    resolver: zodResolver(taskFormSchema),
    defaultValues: {
      propertyId: "",
      categoryId: "",
      equipmentId: "",
      title: "",
      description: "",
      instructions: "",
      frequencyNumber: 1,
      frequencyUnit: "days",
      priority: "medium",
      category: "",
      dueDate: "",
    },
  });



  // Get equipment for the selected property in task form
  const selectedPropertyId = taskForm.watch("propertyId");
  const selectedCategoryId = taskForm.watch("categoryId");
  const selectedEquipmentId = taskForm.watch("equipmentId");
  
  const { data: propertyEquipment } = useQuery<Equipment[]>({
    queryKey: ["/api/properties", selectedPropertyId, "equipment"],
    retry: false,
    enabled: !!selectedPropertyId,
  });

  // Filter equipment by selected category
  const filteredEquipment = propertyEquipment ? 
    selectedCategoryId && selectedCategoryId !== 'all' ? 
      propertyEquipment.filter(eq => eq.categoryId === selectedCategoryId) :
      propertyEquipment 
    : [];

  // Auto-set category when equipment is selected
  useEffect(() => {
    if (selectedEquipmentId && propertyEquipment) {
      const selectedEquipment = propertyEquipment.find(eq => eq.id === selectedEquipmentId);
      if (selectedEquipment && selectedEquipment.categoryId !== selectedCategoryId) {
        taskForm.setValue("categoryId", selectedEquipment.categoryId);
      }
    }
  }, [selectedEquipmentId, propertyEquipment, selectedCategoryId, taskForm]);

  // Clear equipment selection when category changes
  useEffect(() => {
    if (selectedCategoryId && selectedCategoryId !== 'all' && selectedEquipmentId && selectedEquipmentId !== 'none' && propertyEquipment) {
      const selectedEquipment = propertyEquipment.find(eq => eq.id === selectedEquipmentId);
      if (selectedEquipment && selectedEquipment.categoryId !== selectedCategoryId) {
        taskForm.setValue("equipmentId", "none");
      }
    }
  }, [selectedCategoryId, selectedEquipmentId, propertyEquipment, taskForm]);

  // Equipment form  
  const equipmentForm = useForm<z.infer<typeof equipmentFormSchema>>({
    resolver: zodResolver(equipmentFormSchema),
    defaultValues: {
      propertyId: properties?.length === 1 ? properties[0].id : "",
      categoryId: "",
      name: "",
      make: "",
      model: "", 
      serialNumber: "",
      installationDate: "",
      notes: "",
    },
  });

  // Task mutation
  const createTaskMutation = useMutation({
    mutationFn: async (data: z.infer<typeof taskFormSchema>) => {
      // Convert frequency to days
      const frequencyInDays = data.frequencyUnit === "days" ? data.frequencyNumber :
                             data.frequencyUnit === "weeks" ? data.frequencyNumber * 7 :
                             data.frequencyUnit === "months" ? data.frequencyNumber * 30 :
                             data.frequencyNumber * 365;
      
      await apiRequest("POST", "/api/tasks", {
        propertyId: data.propertyId,
        equipmentId: data.equipmentId && data.equipmentId !== 'none' ? data.equipmentId : null,
        title: data.title,
        description: data.description,
        instructions: data.instructions,
        frequency: frequencyInDays,
        priority: data.priority,
        category: data.category,
        dueDate: data.dueDate,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      setIsTaskDialogOpen(false);
      taskForm.reset();
      setEditingTask(null);
      toast({
        title: "Success",
        description: "Task created successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: `Failed to create task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Update task mutation
  const updateTaskMutation = useMutation({
    mutationFn: async (data: z.infer<typeof taskFormSchema>) => {
      if (!editingTask) throw new Error("No task to update");
      
      // Convert frequency to days
      const frequencyInDays = data.frequencyUnit === "days" ? data.frequencyNumber :
                             data.frequencyUnit === "weeks" ? data.frequencyNumber * 7 :
                             data.frequencyUnit === "months" ? data.frequencyNumber * 30 :
                             data.frequencyNumber * 365;
      
      await apiRequest("PATCH", `/api/tasks/${editingTask.id}`, {
        propertyId: data.propertyId,
        equipmentId: data.equipmentId && data.equipmentId !== 'none' ? data.equipmentId : null,
        title: data.title,
        description: data.description,
        instructions: data.instructions,
        frequency: frequencyInDays,
        priority: data.priority,
        category: data.category,
        dueDate: data.dueDate,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      setIsTaskDialogOpen(false);
      taskForm.reset();
      setEditingTask(null);
      toast({
        title: "Success",
        description: "Task updated successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: `Failed to update task: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Equipment mutation
  const createEquipmentMutation = useMutation({
    mutationFn: async (data: z.infer<typeof equipmentFormSchema>): Promise<Equipment> => {
      const response = await apiRequest("POST", "/api/equipment", data);
      const equipment = await response.json();
      return equipment as Equipment;
    },
    onSuccess: (equipment: Equipment) => {
      queryClient.invalidateQueries({ queryKey: ["/api/properties"] });
      setIsEquipmentDialogOpen(false);
      equipmentForm.reset();
      
      console.log("Equipment created:", equipment);
      setCreatedEquipment(equipment);
      setShowScheduleDialog(true);
      
      toast({
        title: "Success", 
        description: "Equipment added successfully",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: `Failed to add equipment: ${error.message}`,
        variant: "destructive",
      });
    },
  });

  // Listen for task edit events
  useEffect(() => {
    const handleOpenTaskDialog = (event: any) => {
      const editTask = event.detail?.editTask;
      if (editTask) {
        setEditingTask(editTask);
        // Convert frequency back to number and unit
        const frequencyInDays = editTask.frequency;
        let frequencyNumber = 1;
        let frequencyUnit = "months";
        
        if (frequencyInDays % 365 === 0) {
          frequencyNumber = frequencyInDays / 365;
          frequencyUnit = "years";
        } else if (frequencyInDays % 30 === 0) {
          frequencyNumber = frequencyInDays / 30;
          frequencyUnit = "months";
        } else if (frequencyInDays % 7 === 0) {
          frequencyNumber = frequencyInDays / 7;
          frequencyUnit = "weeks";
        } else {
          frequencyNumber = frequencyInDays;
          frequencyUnit = "days";
        }

        taskForm.reset({
          propertyId: editTask.propertyId,
          categoryId: editTask.equipmentId ? propertyEquipment?.find(eq => eq.id === editTask.equipmentId)?.categoryId || "" : "",
          equipmentId: editTask.equipmentId || "none",
          title: editTask.title,
          description: editTask.description || "",
          instructions: editTask.instructions || "",
          frequencyNumber,
          frequencyUnit: frequencyUnit as "days" | "weeks" | "months" | "years",
          priority: editTask.priority as "low" | "medium" | "high",
          category: editTask.category || "",
          dueDate: editTask.dueDate,
        });
      } else {
        setEditingTask(null);
        // Reset form for new task
        const activeProperty = properties?.find(p => p.isActive);
        taskForm.reset({
          propertyId: activeProperty?.id || "",
          categoryId: "",
          equipmentId: "",
          title: "",
          description: "",
          instructions: "",
          frequencyNumber: 1,
          frequencyUnit: "days",
          priority: "medium",
          category: "",
          dueDate: "",
        });
      }
      setIsTaskDialogOpen(true);
    };

    window.addEventListener('openTaskDialog', handleOpenTaskDialog);
    return () => window.removeEventListener('openTaskDialog', handleOpenTaskDialog);
  }, [properties, propertyEquipment, taskForm]);

  const onTaskSubmit = (data: z.infer<typeof taskFormSchema>) => {
    if (editingTask) {
      updateTaskMutation.mutate(data);
    } else {
      createTaskMutation.mutate(data);
    }
  };

  const onEquipmentSubmit = (data: z.infer<typeof equipmentFormSchema>) => {
    createEquipmentMutation.mutate(data);
  };

  const handleGenerateSchedule = async () => {
    if (!createdEquipment) {
      console.error("No equipment to generate schedule for");
      return;
    }
    
    console.log("Generating schedule for equipment:", createdEquipment.id);
    setIsGeneratingSchedule(true);
    try {
      const response = await apiRequest("POST", `/api/equipment/${createdEquipment.id}/generate-maintenance-schedule`, {});
      const tasks = await response.json() as GeneratedMaintenanceTask[];
      setGeneratedTasks(tasks);
      const allTaskIndices = new Set(tasks.map((_: GeneratedMaintenanceTask, i: number) => i));
      setSelectedTasks(allTaskIndices);
    } catch (error) {
      console.error("Error generating schedule:", error);
      toast({
        title: "Error",
        description: "Failed to generate maintenance schedule. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingSchedule(false);
    }
  };

  const handleSaveTasks = async () => {
    if (!createdEquipment || generatedTasks.length === 0) return;

    const tasksToSave = Array.from(selectedTasks).map(index => {
      const task = generatedTasks[index];
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + 7);
      
      return {
        propertyId: createdEquipment.propertyId,
        equipmentId: createdEquipment.id,
        title: task.title,
        description: task.description,
        instructions: task.instructions,
        frequency: task.frequency,
        priority: task.priority,
        dueDate: dueDate.toISOString().split('T')[0],
        estimatedCostDIY: task.estimatedCostDIY,
        estimatedCostContractor: task.estimatedCostContractor,
        estimatedDurationHours: task.estimatedDurationHours,
      };
    });

    try {
      await apiRequest("POST", "/api/tasks/batch", { tasks: tasksToSave });
      // Invalidate all property-related queries including nested task queries
      queryClient.invalidateQueries({ queryKey: ["/api/properties"], exact: false });
      setShowScheduleDialog(false);
      setCreatedEquipment(null);
      setGeneratedTasks([]);
      setSelectedTasks(new Set());
      toast({
        title: "Success",
        description: `${tasksToSave.length} maintenance tasks created successfully`,
      });
    } catch (error) {
      console.error("Failed to create tasks:", error);
      toast({
        title: "Error",
        description: "Failed to create maintenance tasks",
        variant: "destructive",
      });
    }
  };

  const handleSkipSchedule = () => {
    setShowScheduleDialog(false);
    setCreatedEquipment(null);
    setGeneratedTasks([]);
    setSelectedTasks(new Set());
  };

  const toggleTaskSelection = (index: number) => {
    const newSelected = new Set(selectedTasks);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedTasks(newSelected);
  };

  return (
    <>
      {/* Add Task Dialog */}
      <Dialog open={isTaskDialogOpen} onOpenChange={setIsTaskDialogOpen}>
        <DialogContent className="max-w-md mx-auto max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTask ? "Edit Task" : "Add New Task"}</DialogTitle>
          </DialogHeader>
          <Form {...taskForm}>
            <form onSubmit={taskForm.handleSubmit(onTaskSubmit)} className="space-y-4">
              <FormField
                control={taskForm.control}
                name="propertyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Property</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select property" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {properties?.map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories?.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="equipmentId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Equipment (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select equipment (optional)" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">No Equipment</SelectItem>
                        {!selectedPropertyId ? (
                          <SelectItem value="no-property" disabled>
                            Select a property first
                          </SelectItem>
                        ) : filteredEquipment && filteredEquipment.length > 0 ? (
                          filteredEquipment.map((equipment) => (
                            <SelectItem key={equipment.id} value={equipment.id}>
                              {equipment.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no-equipment" disabled>
                            {selectedCategoryId ? "No equipment in this category" : "No equipment available for this property"}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Task Title</FormLabel>
                    <FormControl>
                      <Input placeholder="Change air filter" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Replace HVAC air filter..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="instructions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Instructions</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="Step-by-step instructions for completing this task..." 
                        className="min-h-[100px]"
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-3">
                <FormField
                  control={taskForm.control}
                  name="frequencyNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="1" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={taskForm.control}
                  name="frequencyUnit"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Unit</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select unit" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="days">Days</SelectItem>
                          <SelectItem value="weeks">Weeks</SelectItem>
                          <SelectItem value="months">Months</SelectItem>
                          <SelectItem value="years">Years</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={taskForm.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select priority" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={taskForm.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsTaskDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-primary/90 text-white font-medium"
                  disabled={createTaskMutation.isPending}
                >
                  {createTaskMutation.isPending ? "Creating..." : "Create Task"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
      {/* Add Equipment Dialog */}
      <Dialog open={isEquipmentDialogOpen} onOpenChange={setIsEquipmentDialogOpen}>
        <DialogContent className="max-w-md mx-auto max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Equipment</DialogTitle>
          </DialogHeader>
          <Form {...equipmentForm}>
            <form onSubmit={equipmentForm.handleSubmit(onEquipmentSubmit)} className="space-y-4">
              <FormField
                control={equipmentForm.control}
                name="propertyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Property</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select property" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {properties?.map((property) => (
                          <SelectItem key={property.id} value={property.id}>
                            {property.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="categoryId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {categories?.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Equipment Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Central Air Conditioner" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="make"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Make (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Carrier" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Model (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="24ABC6" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="serialNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Serial Number (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="123456789" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={equipmentForm.control}
                name="installationDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Installation Date (Optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex space-x-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setIsEquipmentDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1 bg-primary hover:bg-primary/90 text-white font-medium"
                  disabled={createEquipmentMutation.isPending}
                >
                  {createEquipmentMutation.isPending ? "Adding..." : "Add Equipment"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* AI Maintenance Schedule Generation Dialog */}
      <AlertDialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <AlertDialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
          <AlertDialogHeader>
            <AlertDialogTitle>Generate Maintenance Schedule?</AlertDialogTitle>
            <AlertDialogDescription>
              Would you like AI to generate a maintenance schedule for {createdEquipment?.name}?
            </AlertDialogDescription>
          </AlertDialogHeader>

          {generatedTasks.length === 0 ? (
            <div className="py-8 flex flex-col items-center space-y-4">
              {isGeneratingSchedule ? (
                <>
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                  <p className="text-sm text-gray-600">Generating maintenance schedule...</p>
                </>
              ) : (
                <Button onClick={handleGenerateSchedule} data-testid="button-generate-schedule">
                  <Wrench className="w-4 h-4 mr-2" />
                  Generate Maintenance Tasks
                </Button>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-3 py-4">
              <p className="text-sm text-gray-600 mb-3">
                Select the tasks you want to add ({selectedTasks.size} of {generatedTasks.length} selected):
              </p>
              {generatedTasks.map((task, index) => (
                <Card 
                  key={index} 
                  className={`transition-all ${selectedTasks.has(index) ? 'ring-2 ring-primary' : ''}`}
                  data-testid={`task-${index}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start space-x-3">
                      <Checkbox
                        checked={selectedTasks.has(index)}
                        onCheckedChange={() => toggleTaskSelection(index)}
                        className="mt-1"
                        data-testid={`checkbox-task-${index}`}
                      />
                      <div className="flex-1 space-y-2">
                        <div className="flex items-start justify-between">
                          <h4 className="font-semibold text-gray-900">{task.title}</h4>
                          <span className={`text-xs px-2 py-1 rounded ${
                            task.priority === 'high' ? 'bg-red-100 text-red-800' :
                            task.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {task.priority}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600">{task.description}</p>
                        
                        <div className="grid grid-cols-3 gap-3 pt-2 text-xs text-gray-600">
                          <div className="flex items-center space-x-1">
                            <Calendar className="w-3 h-3" />
                            <span>Every {task.frequency} days</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{task.estimatedDurationHours}h</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <DollarSign className="w-3 h-3" />
                            <span>{task.estimatedCostDIY}</span>
                          </div>
                        </div>

                        <details className="text-xs">
                          <summary className="cursor-pointer text-primary hover:underline">View details</summary>
                          <div className="mt-2 space-y-2 pl-4 border-l-2 border-gray-200">
                            <div>
                              <span className="font-medium">Instructions:</span>
                              <p className="whitespace-pre-wrap text-gray-600 mt-1">{task.instructions}</p>
                            </div>
                            <div>
                              <span className="font-medium">Cost Estimates:</span>
                              <p className="text-gray-600 mt-1">DIY: {task.estimatedCostDIY}</p>
                              <p className="text-gray-600">Contractor: {task.estimatedCostContractor}</p>
                            </div>
                          </div>
                        </details>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel onClick={handleSkipSchedule} data-testid="button-skip-schedule">
              {generatedTasks.length > 0 ? 'Skip' : 'No Thanks'}
            </AlertDialogCancel>
            {generatedTasks.length > 0 && (
              <AlertDialogAction 
                onClick={handleSaveTasks}
                disabled={selectedTasks.size === 0}
                data-testid="button-save-tasks"
              >
                Create {selectedTasks.size} Task{selectedTasks.size !== 1 ? 's' : ''}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
