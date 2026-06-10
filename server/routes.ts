import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertPropertySchema, 
  insertEquipmentSchema, 
  insertMaintenanceTaskSchema,
  insertPropertyShareSchema 
} from "@shared/schema";
import { z } from "zod";
import { suggestEquipmentForProperty, generateMaintenanceSchedule, chatWithAgent, type ChatMessage } from "./aiService";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.put('/api/auth/user/theme', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { theme } = req.body;
      const validThemes = ['default', 'dark', 'warm', 'cool', 'vibrant'];
      if (!theme || !validThemes.includes(theme)) {
        return res.status(400).json({ message: "Invalid theme. Must be one of: " + validThemes.join(', ') });
      }
      const user = await storage.updateUserTheme(userId, theme);
      res.json(user);
    } catch (error) {
      console.error("Error updating theme:", error);
      res.status(500).json({ message: "Failed to update theme" });
    }
  });

  // Property routes
  app.get('/api/properties', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const properties = await storage.getUserProperties(userId);
      res.json(properties);
    } catch (error) {
      console.error("Error fetching properties:", error);
      res.status(500).json({ message: "Failed to fetch properties" });
    }
  });

  app.post('/api/properties', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { equipment: equipmentItems, ...propertyFields } = req.body;
      
      // Normalize state to uppercase for consistency
      if (propertyFields.state) {
        propertyFields.state = propertyFields.state.toUpperCase();
      }
      
      // Construct full address from individual fields
      const { street, unit, city, state, zipCode } = propertyFields;
      const addressParts = [street];
      if (unit) addressParts.push(unit);
      addressParts.push(`${city}, ${state} ${zipCode}`);
      const fullAddress = addressParts.join(", ");
      
      const propertyData = insertPropertySchema.parse({
        ...propertyFields,
        address: fullAddress,
        ownerId: userId
      });
      const property = await storage.createProperty(propertyData);
      
      // If equipment items are provided, create them and track IDs
      const createdEquipment = [];
      if (equipmentItems && Array.isArray(equipmentItems)) {
        const equipmentCategories = await storage.getEquipmentCategories();
        
        for (const item of equipmentItems) {
          const category = equipmentCategories.find(c => c.name === item.categoryName);
          if (category) {
            const equipment = await storage.createEquipment({
              propertyId: property.id,
              categoryId: category.id,
              name: item.name,
              notes: item.notes || null,
              make: null,
              model: null,
              serialNumber: null,
              installationDate: null,
            });
            createdEquipment.push(equipment);
          }
        }
      }
      
      res.json({ property, createdEquipment });
    } catch (error) {
      console.error("Error creating property:", error);
      res.status(400).json({ message: "Failed to create property" });
    }
  });

  app.put('/api/properties/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updateData = insertPropertySchema.partial().parse(req.body);
      const property = await storage.updateProperty(id, updateData);
      res.json(property);
    } catch (error) {
      console.error("Error updating property:", error);
      res.status(400).json({ message: "Failed to update property" });
    }
  });

  app.delete('/api/properties/:id', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteProperty(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting property:", error);
      res.status(500).json({ message: "Failed to delete property" });
    }
  });

  app.post('/api/properties/:id/activate', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      await storage.setActiveProperty(userId, id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error activating property:", error);
      res.status(500).json({ message: "Failed to activate property" });
    }
  });

  app.get('/api/properties/:id/insights', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const periodMonths = req.query.periodMonths 
        ? parseInt(req.query.periodMonths as string) 
        : 6;
      
      const insights = await storage.getPropertyInsights(id, periodMonths);
      res.json(insights);
    } catch (error) {
      console.error("Error fetching property insights:", error);
      res.status(500).json({ message: "Failed to fetch insights" });
    }
  });

  app.post('/api/properties/suggest-equipment', isAuthenticated, async (req, res) => {
    try {
      const { address, name } = req.body;
      if (!address) {
        return res.status(400).json({ message: "Address is required" });
      }
      
      const suggestions = await suggestEquipmentForProperty(address, name);
      res.json(suggestions);
    } catch (error) {
      console.error("Error suggesting equipment:", error);
      res.status(500).json({ message: "Failed to suggest equipment" });
    }
  });

  // Equipment routes
  app.get('/api/properties/:propertyId/equipment', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const equipment = await storage.getPropertyEquipment(propertyId);
      res.json(equipment);
    } catch (error) {
      console.error("Error fetching equipment:", error);
      res.status(500).json({ message: "Failed to fetch equipment" });
    }
  });

  app.post('/api/equipment', isAuthenticated, async (req, res) => {
    try {
      const rawData = req.body;
      // Convert empty string dates to null for PostgreSQL compatibility
      if (rawData.installationDate === "") {
        rawData.installationDate = null;
      }
      
      const equipmentData = insertEquipmentSchema.parse(rawData);
      const equipment = await storage.createEquipment(equipmentData);
      res.json(equipment);
    } catch (error) {
      console.error("Error creating equipment:", error);
      res.status(400).json({ message: "Failed to create equipment" });
    }
  });

  app.put('/api/equipment/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const rawData = req.body;
      // Convert empty string dates to null for PostgreSQL compatibility
      if (rawData.installationDate === "") {
        rawData.installationDate = null;
      }
      
      const updateData = insertEquipmentSchema.partial().parse(rawData);
      const equipment = await storage.updateEquipment(id, updateData);
      res.json(equipment);
    } catch (error) {
      console.error("Error updating equipment:", error);
      res.status(400).json({ message: "Failed to update equipment" });
    }
  });

  app.delete('/api/equipment/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteEquipment(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting equipment:", error);
      res.status(500).json({ message: "Failed to delete equipment" });
    }
  });

  // Individual equipment routes
  app.get('/api/equipment/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const equipment = await storage.getEquipment(id);
      if (!equipment) {
        return res.status(404).json({ message: "Equipment not found" });
      }
      res.json(equipment);
    } catch (error) {
      console.error("Error fetching equipment:", error);
      res.status(500).json({ message: "Failed to fetch equipment" });
    }
  });

  app.get('/api/equipment/:id/tasks', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const tasks = await storage.getEquipmentTasks(id);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching equipment tasks:", error);
      res.status(500).json({ message: "Failed to fetch equipment tasks" });
    }
  });

  app.post('/api/equipment/:id/generate-maintenance-schedule', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const equipment = await storage.getEquipment(id);
      
      if (!equipment) {
        return res.status(404).json({ message: "Equipment not found" });
      }

      const category = await storage.getEquipmentCategory(equipment.categoryId);
      if (!category) {
        return res.status(404).json({ message: "Equipment category not found" });
      }

      const generatedTasks = await generateMaintenanceSchedule(
        equipment.name,
        category.name,
        equipment.make || undefined,
        equipment.model || undefined
      );

      res.json(generatedTasks);
    } catch (error) {
      console.error("Error generating maintenance schedule:", error);
      res.status(500).json({ message: "Failed to generate maintenance schedule" });
    }
  });

  // Equipment categories
  app.get('/api/equipment-categories', isAuthenticated, async (req, res) => {
    try {
      const categories = await storage.getEquipmentCategories();
      res.json(categories);
    } catch (error) {
      console.error("Error fetching equipment categories:", error);
      res.status(500).json({ message: "Failed to fetch equipment categories" });
    }
  });

  // Task routes
  app.get('/api/tasks', isAuthenticated, async (req: any, res) => {
    try {
      const propertyId = req.query.propertyId as string;
      if (!propertyId) {
        return res.status(400).json({ message: 'propertyId query parameter is required' });
      }
      const tasks = await storage.getPropertyTasks(propertyId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.get('/api/properties/:propertyId/tasks', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const tasks = await storage.getPropertyTasks(propertyId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post('/api/tasks', isAuthenticated, async (req, res) => {
    try {
      const taskData = insertMaintenanceTaskSchema.parse(req.body);
      const task = await storage.createTask(taskData);
      res.json(task);
    } catch (error) {
      console.error("Error creating task:", error);
      res.status(400).json({ message: "Failed to create task" });
    }
  });

  app.post('/api/tasks/batch', isAuthenticated, async (req, res) => {
    try {
      const { tasks } = req.body;
      
      if (!Array.isArray(tasks) || tasks.length === 0) {
        return res.status(400).json({ message: "Tasks array is required" });
      }

      const createdTasks = [];
      for (const taskData of tasks) {
        const validatedTask = insertMaintenanceTaskSchema.parse(taskData);
        const task = await storage.createTask(validatedTask);
        createdTasks.push(task);
      }

      res.json(createdTasks);
    } catch (error) {
      console.error("Error creating batch tasks:", error);
      if (error instanceof z.ZodError) {
        console.error("Task validation errors:", JSON.stringify(error.errors, null, 2));
      }
      res.status(400).json({ message: "Failed to create tasks" });
    }
  });

  app.put('/api/tasks/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = insertMaintenanceTaskSchema.partial().parse(req.body);
      const task = await storage.updateTask(id, updateData);
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(400).json({ message: "Failed to update task" });
    }
  });

  app.post('/api/tasks/:id/complete', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { completedAt, hoursSpent, minutesSpent, totalCost, completedByType, notes } = req.body;
      
      const completionData = {
        completedAt: completedAt ? new Date(completedAt) : undefined,
        hoursSpent,
        minutesSpent,
        totalCost,
        completedByType,
        notes,
      };
      
      const task = await storage.completeTask(id, userId, completionData);
      res.json(task);
    } catch (error) {
      console.error("Error completing task:", error);
      res.status(400).json({ message: "Failed to complete task" });
    }
  });

  app.get('/api/tasks/:id/history', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const history = await storage.getTaskHistory(id);
      res.json(history);
    } catch (error) {
      console.error("Error fetching task history:", error);
      res.status(400).json({ message: "Failed to fetch task history" });
    }
  });

  app.patch('/api/tasks/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const taskId = req.params.id;
      const updateData = {
        ...req.body,
        equipmentId: req.body.equipmentId === 'none' ? null : req.body.equipmentId
      };
      const task = await storage.updateTask(taskId, updateData);
      res.json(task);
    } catch (error) {
      console.error("Error updating task:", error);
      res.status(500).json({ message: "Failed to update task" });
    }
  });

  app.delete('/api/tasks/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteTask(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting task:", error);
      res.status(500).json({ message: "Failed to delete task" });
    }
  });

  // Dashboard routes
  app.get('/api/properties/:propertyId/dashboard', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const stats = await storage.getDashboardStats(propertyId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  app.get('/api/properties/:propertyId/tasks/overdue', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const tasks = await storage.getOverdueTasks(propertyId);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching overdue tasks:", error);
      res.status(500).json({ message: "Failed to fetch overdue tasks" });
    }
  });

  app.get('/api/properties/:propertyId/tasks/due-soon', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const days = req.query.days ? parseInt(req.query.days as string) : 7;
      const tasks = await storage.getDueSoonTasks(propertyId, days);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching due soon tasks:", error);
      res.status(500).json({ message: "Failed to fetch due soon tasks" });
    }
  });

  app.get('/api/properties/:propertyId/tasks/completed', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const tasks = await storage.getCompletedTasks(propertyId, startDate);
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching completed tasks:", error);
      res.status(500).json({ message: "Failed to fetch completed tasks" });
    }
  });

  // Property sharing routes
  app.get('/api/properties/:propertyId/shares', isAuthenticated, async (req, res) => {
    try {
      const { propertyId } = req.params;
      const shares = await storage.getPropertyShares(propertyId);
      res.json(shares);
    } catch (error) {
      console.error("Error fetching property shares:", error);
      res.status(500).json({ message: "Failed to fetch property shares" });
    }
  });

  app.post('/api/property-shares', isAuthenticated, async (req, res) => {
    try {
      const shareData = insertPropertyShareSchema.parse(req.body);
      const share = await storage.createPropertyShare(shareData);
      res.json(share);
    } catch (error) {
      console.error("Error creating property share:", error);
      res.status(400).json({ message: "Failed to create property share" });
    }
  });

  app.delete('/api/property-shares/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deletePropertyShare(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting property share:", error);
      res.status(500).json({ message: "Failed to delete property share" });
    }
  });

  // AI Agent chat route
  app.post('/api/ai/chat', isAuthenticated, async (req, res) => {
    try {
      const { messages, pageContext, imageDataUrl } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ message: "messages array is required" });
      }

      const validMessages: ChatMessage[] = messages
        .filter((m: any) => m && typeof m.role === "string" && typeof m.content === "string")
        .map((m: any) => ({ role: m.role as "user" | "assistant", content: m.content }));

      const reply = await chatWithAgent(
        validMessages,
        typeof pageContext === "string" ? pageContext : "/",
        typeof imageDataUrl === "string" ? imageDataUrl : undefined
      );

      res.json({ reply });
    } catch (error) {
      console.error("Error in AI chat route:", error);
      res.status(500).json({ message: "Failed to get AI response" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
