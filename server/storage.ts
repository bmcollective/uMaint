import {
  users,
  properties,
  equipment,
  equipmentCategories,
  maintenanceTasks,
  propertyShares,
  taskHistory,
  type User,
  type UpsertUser,
  type Property,
  type InsertProperty,
  type Equipment,
  type InsertEquipment,
  type EquipmentCategory,
  type MaintenanceTask,
  type InsertMaintenanceTask,
  type PropertyShare,
  type InsertPropertyShare,
  type TaskHistory,
  type InsightsSummary,
  type MonthlySpend,
  type EquipmentCost,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, gte, lte, isNull, or, sql } from "drizzle-orm";

export interface IStorage {
  // User operations - required for Replit Auth
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  updateUserTheme(userId: string, theme: string): Promise<User>;
  
  // Property operations
  getUserProperties(userId: string): Promise<Property[]>;
  getProperty(id: string): Promise<Property | undefined>;
  createProperty(property: InsertProperty): Promise<Property>;
  updateProperty(id: string, property: Partial<InsertProperty>): Promise<Property>;
  deleteProperty(id: string): Promise<void>;
  setActiveProperty(userId: string, propertyId: string): Promise<void>;
  
  // Equipment operations
  getPropertyEquipment(propertyId: string): Promise<Equipment[]>;
  getEquipment(id: string): Promise<Equipment | undefined>;
  getEquipmentTasks(equipmentId: string): Promise<MaintenanceTask[]>;
  createEquipment(equipment: InsertEquipment): Promise<Equipment>;
  updateEquipment(id: string, equipment: Partial<InsertEquipment>): Promise<Equipment>;
  deleteEquipment(id: string): Promise<void>;
  
  // Equipment categories
  getEquipmentCategories(): Promise<EquipmentCategory[]>;
  getEquipmentCategory(categoryId: string): Promise<EquipmentCategory | undefined>;
  
  // Task operations
  getPropertyTasks(propertyId: string): Promise<MaintenanceTask[]>;
  getTask(id: string): Promise<MaintenanceTask | undefined>;
  createTask(task: InsertMaintenanceTask): Promise<MaintenanceTask>;
  updateTask(id: string, task: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask>;
  deleteTask(id: string): Promise<void>;
  completeTask(id: string, userId: string, completionData: {
    completedAt?: Date;
    hoursSpent?: number;
    minutesSpent?: number;
    totalCost?: string;
    completedByType?: string;
    notes?: string;
  }): Promise<MaintenanceTask>;
  getTaskHistory(taskId: string): Promise<TaskHistory[]>;
  getOverdueTasks(propertyId: string): Promise<MaintenanceTask[]>;
  getDueSoonTasks(propertyId: string, days?: number): Promise<MaintenanceTask[]>;
  getCompletedTasks(propertyId: string, startDate?: Date): Promise<MaintenanceTask[]>;
  
  // Property sharing
  getPropertyShares(propertyId: string): Promise<PropertyShare[]>;
  createPropertyShare(share: InsertPropertyShare): Promise<PropertyShare>;
  deletePropertyShare(id: string): Promise<void>;
  
  // Dashboard data
  getDashboardStats(propertyId: string): Promise<{
    overdueTasks: number;
    dueSoonTasks: number;
    completedThisMonth: number;
  }>;
  
  // Insights and reporting
  getPropertyInsights(propertyId: string, periodMonths?: number): Promise<InsightsSummary>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserTheme(userId: string, theme: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ theme, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Property operations
  async getUserProperties(userId: string): Promise<Property[]> {
    return db
      .select({
        id: properties.id,
        name: properties.name,
        address: properties.address,
        street: properties.street,
        unit: properties.unit,
        city: properties.city,
        state: properties.state,
        zipCode: properties.zipCode,
        ownerId: properties.ownerId,
        isActive: properties.isActive,
        createdAt: properties.createdAt,
        updatedAt: properties.updatedAt,
      })
      .from(properties)
      .where(eq(properties.ownerId, userId))
      .orderBy(desc(properties.isActive), asc(properties.name));
  }

  async getProperty(id: string): Promise<Property | undefined> {
    const [property] = await db.select().from(properties).where(eq(properties.id, id));
    return property;
  }

  async createProperty(property: InsertProperty): Promise<Property> {
    const [newProperty] = await db.insert(properties).values(property).returning();
    return newProperty;
  }

  async updateProperty(id: string, property: Partial<InsertProperty>): Promise<Property> {
    const [updatedProperty] = await db
      .update(properties)
      .set({ ...property, updatedAt: new Date() })
      .where(eq(properties.id, id))
      .returning();
    return updatedProperty;
  }

  async deleteProperty(id: string): Promise<void> {
    await db.delete(properties).where(eq(properties.id, id));
  }

  async setActiveProperty(userId: string, propertyId: string): Promise<void> {
    // First deactivate all properties for the user
    await db
      .update(properties)
      .set({ isActive: false })
      .where(eq(properties.ownerId, userId));
    
    // Then activate the selected property
    await db
      .update(properties)
      .set({ isActive: true })
      .where(and(eq(properties.id, propertyId), eq(properties.ownerId, userId)));
  }

  // Equipment operations
  async getPropertyEquipment(propertyId: string): Promise<Equipment[]> {
    return db
      .select()
      .from(equipment)
      .where(eq(equipment.propertyId, propertyId))
      .orderBy(asc(equipment.name));
  }

  async getEquipment(id: string): Promise<Equipment | undefined> {
    const [item] = await db.select().from(equipment).where(eq(equipment.id, id));
    return item;
  }

  async getEquipmentTasks(equipmentId: string): Promise<MaintenanceTask[]> {
    return await db.select()
      .from(maintenanceTasks)
      .where(eq(maintenanceTasks.equipmentId, equipmentId))
      .orderBy(asc(maintenanceTasks.dueDate));
  }

  async createEquipment(equipmentData: InsertEquipment): Promise<Equipment> {
    const [newEquipment] = await db.insert(equipment).values(equipmentData).returning();
    return newEquipment;
  }

  async updateEquipment(id: string, equipmentData: Partial<InsertEquipment>): Promise<Equipment> {
    const [updatedEquipment] = await db
      .update(equipment)
      .set({ ...equipmentData, updatedAt: new Date() })
      .where(eq(equipment.id, id))
      .returning();
    return updatedEquipment;
  }

  async deleteEquipment(id: string): Promise<void> {
    await db.delete(equipment).where(eq(equipment.id, id));
  }

  // Equipment categories
  async getEquipmentCategories(): Promise<EquipmentCategory[]> {
    return db.select().from(equipmentCategories).orderBy(asc(equipmentCategories.name));
  }

  async getEquipmentCategory(categoryId: string): Promise<EquipmentCategory | undefined> {
    const [category] = await db.select().from(equipmentCategories).where(eq(equipmentCategories.id, categoryId));
    return category;
  }

  // Task operations
  async getPropertyTasks(propertyId: string): Promise<MaintenanceTask[]> {
    return db
      .select()
      .from(maintenanceTasks)
      .where(eq(maintenanceTasks.propertyId, propertyId))
      .orderBy(asc(maintenanceTasks.dueDate));
  }

  async getTask(id: string): Promise<MaintenanceTask | undefined> {
    const [task] = await db.select().from(maintenanceTasks).where(eq(maintenanceTasks.id, id));
    return task;
  }

  async createTask(task: InsertMaintenanceTask): Promise<MaintenanceTask> {
    const [newTask] = await db.insert(maintenanceTasks).values(task).returning();
    return newTask;
  }

  async updateTask(id: string, task: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask> {
    const [updatedTask] = await db
      .update(maintenanceTasks)
      .set({ ...task, updatedAt: new Date() })
      .where(eq(maintenanceTasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(maintenanceTasks).where(eq(maintenanceTasks.id, id));
  }

  async completeTask(id: string, userId: string, completionData: {
    completedAt?: Date;
    hoursSpent?: number;
    minutesSpent?: number;
    totalCost?: string;
    completedByType?: string;
    notes?: string;
  }): Promise<MaintenanceTask> {
    const now = completionData.completedAt || new Date();
    const [task] = await db.select().from(maintenanceTasks).where(eq(maintenanceTasks.id, id));
    
    if (!task) {
      throw new Error("Task not found");
    }

    // Calculate next due date if task has frequency
    let nextDueDate = null;
    if (task.frequency && task.frequency > 0) {
      // Convert completion timestamp to date-only (midnight UTC) to ensure exact day intervals
      const completionDate = new Date(now.toISOString().split('T')[0]);
      nextDueDate = new Date(completionDate);
      nextDueDate.setDate(nextDueDate.getDate() + task.frequency);
    }

    // Record in task history with all completion details
    await db.insert(taskHistory).values({
      taskId: id,
      completedAt: now,
      completedBy: userId,
      notes: completionData.notes,
      nextDueDate: nextDueDate ? nextDueDate.toISOString().split('T')[0] : null,
      hoursSpent: completionData.hoursSpent,
      minutesSpent: completionData.minutesSpent,
      totalCost: completionData.totalCost,
      completedByType: completionData.completedByType || 'diy',
    });

    // Mark the current task as completed (without changing its due date)
    const [updatedTask] = await db
      .update(maintenanceTasks)
      .set({
        completedAt: now,
        completedBy: userId,
        updatedAt: now,
      })
      .where(eq(maintenanceTasks.id, id))
      .returning();

    // Create a new task for the next occurrence if frequency is defined
    if (nextDueDate && task.frequency && task.frequency > 0) {
      await db.insert(maintenanceTasks).values({
        propertyId: task.propertyId,
        equipmentId: task.equipmentId,
        title: task.title,
        description: task.description,
        instructions: task.instructions,
        dueDate: nextDueDate.toISOString().split('T')[0],
        priority: task.priority,
        frequency: task.frequency,
        category: task.category,
        isRecurring: task.isRecurring,
        createdAt: now,
        updatedAt: now,
      });
    }

    return updatedTask;
  }

  async getTaskHistory(taskId: string): Promise<TaskHistory[]> {
    return db
      .select()
      .from(taskHistory)
      .where(eq(taskHistory.taskId, taskId))
      .orderBy(desc(taskHistory.completedAt));
  }

  async getOverdueTasks(propertyId: string): Promise<MaintenanceTask[]> {
    const today = new Date().toISOString().split('T')[0];
    return db
      .select()
      .from(maintenanceTasks)
      .where(
        and(
          eq(maintenanceTasks.propertyId, propertyId),
          lte(maintenanceTasks.dueDate, today),
          isNull(maintenanceTasks.completedAt)
        )
      )
      .orderBy(asc(maintenanceTasks.dueDate));
  }

  async getDueSoonTasks(propertyId: string, days: number = 7): Promise<MaintenanceTask[]> {
    const today = new Date();
    const future = new Date();
    future.setDate(today.getDate() + days);
    
    const todayStr = today.toISOString().split('T')[0];
    const futureStr = future.toISOString().split('T')[0];

    return db
      .select()
      .from(maintenanceTasks)
      .where(
        and(
          eq(maintenanceTasks.propertyId, propertyId),
          gte(maintenanceTasks.dueDate, todayStr),
          lte(maintenanceTasks.dueDate, futureStr),
          isNull(maintenanceTasks.completedAt)
        )
      )
      .orderBy(asc(maintenanceTasks.dueDate));
  }

  async getCompletedTasks(propertyId: string, startDate?: Date): Promise<MaintenanceTask[]> {
    const start = startDate || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const startStr = start.toISOString();

    return db
      .select()
      .from(maintenanceTasks)
      .where(
        and(
          eq(maintenanceTasks.propertyId, propertyId),
          gte(maintenanceTasks.completedAt, new Date(startStr))
        )
      )
      .orderBy(desc(maintenanceTasks.completedAt));
  }

  // Property sharing
  async getPropertyShares(propertyId: string): Promise<PropertyShare[]> {
    return db
      .select()
      .from(propertyShares)
      .where(eq(propertyShares.propertyId, propertyId));
  }

  async createPropertyShare(share: InsertPropertyShare): Promise<PropertyShare> {
    const [newShare] = await db.insert(propertyShares).values(share).returning();
    return newShare;
  }

  async deletePropertyShare(id: string): Promise<void> {
    await db.delete(propertyShares).where(eq(propertyShares.id, id));
  }

  // Dashboard stats
  async getDashboardStats(propertyId: string): Promise<{
    overdueTasks: number;
    dueSoonTasks: number;
    completedThisMonth: number;
  }> {
    const [overdueTasks, dueSoonTasks, completedTasks] = await Promise.all([
      this.getOverdueTasks(propertyId),
      this.getDueSoonTasks(propertyId),
      this.getCompletedTasks(propertyId),
    ]);

    return {
      overdueTasks: overdueTasks.length,
      dueSoonTasks: dueSoonTasks.length,
      completedThisMonth: completedTasks.length,
    };
  }

  // Helper function to parse cost string to number.
  // Handles single values ("$50", "50.00"), ranges ("$10-20", "$100-$150"),
  // and free/zero cases ("Free", "$0").
  private parseCost(costStr: string | null): number {
    if (!costStr) return 0;
    const trimmed = costStr.trim();
    if (!trimmed || trimmed.toLowerCase() === 'free') return 0;

    // Detect range patterns like "$10-20", "$100-$150", "$10 - $20"
    const rangeMatch = trimmed.match(/\$?([\d,]+(?:\.\d+)?)\s*[-–]\s*\$?([\d,]+(?:\.\d+)?)/);
    if (rangeMatch) {
      const low = parseFloat(rangeMatch[1].replace(/,/g, ''));
      const high = parseFloat(rangeMatch[2].replace(/,/g, ''));
      if (!isNaN(low) && !isNaN(high)) return (low + high) / 2;
    }

    // Single value — strip everything except digits and the first decimal point
    const numStr = trimmed.replace(/[^0-9.]/g, '');
    const firstDot = numStr.indexOf('.');
    const cleaned = firstDot === -1
      ? numStr
      : numStr.slice(0, firstDot + 1) + numStr.slice(firstDot + 1).replace(/\./g, '');
    return parseFloat(cleaned) || 0;
  }

  async getPropertyInsights(propertyId: string, periodMonths: number = 6): Promise<InsightsSummary> {
    const periodStart = new Date();
    periodStart.setMonth(periodStart.getMonth() - periodMonths);
    const periodEnd = new Date();

    // Get all task history for this property within the period
    const historyData = await db
      .select({
        historyId: taskHistory.id,
        completedAt: taskHistory.completedAt,
        hoursSpent: taskHistory.hoursSpent,
        minutesSpent: taskHistory.minutesSpent,
        totalCost: taskHistory.totalCost,
        completedByType: taskHistory.completedByType,
        taskId: taskHistory.taskId,
        categoryId: equipment.categoryId,
        categoryName: equipmentCategories.name,
        equipmentId: equipment.id,
        equipmentName: equipment.name,
      })
      .from(taskHistory)
      .innerJoin(maintenanceTasks, eq(taskHistory.taskId, maintenanceTasks.id))
      .leftJoin(equipment, eq(maintenanceTasks.equipmentId, equipment.id))
      .leftJoin(equipmentCategories, eq(equipment.categoryId, equipmentCategories.id))
      .where(
        and(
          eq(maintenanceTasks.propertyId, propertyId),
          gte(taskHistory.completedAt, periodStart)
        )
      )
      .orderBy(desc(taskHistory.completedAt));

    // Calculate totals
    let totalCost = 0;
    let totalHours = 0;
    let diyCount = 0;
    let contractorCount = 0;

    historyData.forEach(record => {
      const cost = this.parseCost(record.totalCost);
      totalCost += cost;
      
      const hours = (record.hoursSpent || 0) + ((record.minutesSpent || 0) / 60);
      totalHours += hours;
      
      if (record.completedByType === 'contractor') {
        contractorCount++;
      } else {
        diyCount++;
      }
    });

    const taskCount = historyData.length;
    const avgCostPerTask = taskCount > 0 ? totalCost / taskCount : 0;
    const avgHoursPerTask = taskCount > 0 ? totalHours / taskCount : 0;
    const diyPercentage = taskCount > 0 ? (diyCount / taskCount) * 100 : 0;
    const contractorPercentage = taskCount > 0 ? (contractorCount / taskCount) * 100 : 0;

    // Calculate monthly trends
    const monthlyMap = new Map<string, MonthlySpend>();
    
    historyData.forEach(record => {
      const date = new Date(record.completedAt);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const monthName = date.toLocaleDateString('en-US', { month: 'short' });
      
      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          month: monthName,
          year: date.getFullYear(),
          totalCost: 0,
          diyCount: 0,
          contractorCount: 0,
          diyCost: 0,
          contractorCost: 0,
          totalHours: 0,
          taskCount: 0,
        });
      }
      
      const monthly = monthlyMap.get(monthKey)!;
      const cost = this.parseCost(record.totalCost);
      const hours = (record.hoursSpent || 0) + ((record.minutesSpent || 0) / 60);
      
      monthly.totalCost += cost;
      monthly.totalHours += hours;
      monthly.taskCount++;
      
      if (record.completedByType === 'contractor') {
        monthly.contractorCount++;
        monthly.contractorCost += cost;
      } else {
        monthly.diyCount++;
        monthly.diyCost += cost;
      }
    });

    // Sort by the YYYY-MM key directly — safe string comparison works correctly for this format
    const monthlyTrend = Array.from(monthlyMap.entries())
      .sort(([keyA], [keyB]) => keyA.localeCompare(keyB))
      .map(([, value]) => value);

    // Calculate equipment costs
    const equipmentMap = new Map<string, EquipmentCost>();
    
    historyData.forEach(record => {
      const key = record.categoryId || 'uncategorized';
      
      if (!equipmentMap.has(key)) {
        equipmentMap.set(key, {
          categoryId: record.categoryId || 'uncategorized',
          categoryName: record.categoryName || 'Uncategorized',
          equipmentId: null,
          equipmentName: null,
          totalCost: 0,
          totalHours: 0,
          taskCount: 0,
          avgCostPerTask: 0,
          diyPercentage: 0,
        });
      }
      
      const equip = equipmentMap.get(key)!;
      const cost = this.parseCost(record.totalCost);
      const hours = (record.hoursSpent || 0) + ((record.minutesSpent || 0) / 60);
      
      equip.totalCost += cost;
      equip.totalHours += hours;
      equip.taskCount++;
    });

    equipmentMap.forEach(equip => {
      equip.avgCostPerTask = equip.taskCount > 0 ? equip.totalCost / equip.taskCount : 0;
      
      const categoryTasks = historyData.filter(r => 
        (r.categoryId || 'uncategorized') === equip.categoryId
      );
      const diyTasks = categoryTasks.filter(r => r.completedByType !== 'contractor').length;
      equip.diyPercentage = categoryTasks.length > 0 ? (diyTasks / categoryTasks.length) * 100 : 0;
    });

    const equipmentCosts = Array.from(equipmentMap.values()).sort((a, b) => b.totalCost - a.totalCost);

    // Find most expensive category
    const mostExpensiveCategory = equipmentCosts.length > 0 ? equipmentCosts[0].categoryName : null;

    // Get upcoming tasks for forecasting
    const upcomingTasks = await db
      .select({
        taskId: maintenanceTasks.id,
        dueDate: maintenanceTasks.dueDate,
        category: maintenanceTasks.category,
        categoryId: equipment.categoryId,
        categoryName: equipmentCategories.name,
        frequency: maintenanceTasks.frequency,
        estimatedCostDIY: maintenanceTasks.estimatedCostDIY,
        estimatedCostContractor: maintenanceTasks.estimatedCostContractor,
        estimatedDurationHours: maintenanceTasks.estimatedDurationHours,
      })
      .from(maintenanceTasks)
      .leftJoin(equipment, eq(maintenanceTasks.equipmentId, equipment.id))
      .leftJoin(equipmentCategories, eq(equipment.categoryId, equipmentCategories.id))
      .where(
        and(
          eq(maintenanceTasks.propertyId, propertyId),
          isNull(maintenanceTasks.completedAt),
          lte(maintenanceTasks.dueDate, sql`CURRENT_DATE + INTERVAL '90 days'`)
        )
      );

    // Calculate forecasts
    // Use periodMonths as denominator so the average spreads costs evenly across the
    // full observation window (not just months that had activity), giving accurate annual projections.
    const avgCostPerMonth = periodMonths > 0 ? totalCost / periodMonths : 0;
    const avgHoursPerMonth = periodMonths > 0 ? totalHours / periodMonths : 0;

    const next30Tasks = upcomingTasks.filter(t => {
      const due = new Date(t.dueDate);
      const now = new Date();
      const diffDays = (due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return diffDays <= 30;
    });

    // Calculate estimated cost for a task using its cost estimates or fallback to average
    const getTaskEstimatedCost = (task: typeof upcomingTasks[0]): number => {
      // Try to parse DIY cost first (typically lower, more common)
      if (task.estimatedCostDIY) {
        const diyCost = this.parseCost(task.estimatedCostDIY);
        if (diyCost > 0) return diyCost;
      }
      // Fall back to contractor cost if DIY not available
      if (task.estimatedCostContractor) {
        const contractorCost = this.parseCost(task.estimatedCostContractor);
        if (contractorCost > 0) return contractorCost;
      }
      // Fall back to historical average if no estimates
      return avgCostPerTask;
    };

    const getTaskEstimatedHours = (task: typeof upcomingTasks[0]): number => {
      if (task.estimatedDurationHours && task.estimatedDurationHours > 0) {
        return task.estimatedDurationHours;
      }
      return avgHoursPerTask;
    };

    const next30ByCategory = new Map<string, { name: string; count: number; cost: number; hours: number }>();
    let next30TotalCost = 0;
    let next30TotalHours = 0;
    
    next30Tasks.forEach(task => {
      const catName = task.categoryName || 'Uncategorized';
      if (!next30ByCategory.has(catName)) {
        next30ByCategory.set(catName, { name: catName, count: 0, cost: 0, hours: 0 });
      }
      const cat = next30ByCategory.get(catName)!;
      const taskCost = getTaskEstimatedCost(task);
      const taskHours = getTaskEstimatedHours(task);
      
      cat.count++;
      cat.cost += taskCost;
      cat.hours += taskHours;
      next30TotalCost += taskCost;
      next30TotalHours += taskHours;
    });

    let next90TotalCost = 0;
    let next90TotalHours = 0;
    upcomingTasks.forEach(task => {
      next90TotalCost += getTaskEstimatedCost(task);
      next90TotalHours += getTaskEstimatedHours(task);
    });

    const forecast = {
      next30Days: {
        estimatedCost: next30TotalCost,
        estimatedHours: next30TotalHours,
        taskCount: next30Tasks.length,
        byCategory: Array.from(next30ByCategory.values()).map(cat => ({
          categoryName: cat.name,
          estimatedCost: cat.cost,
          estimatedHours: cat.hours,
          taskCount: cat.count,
        })),
      },
      next90Days: {
        estimatedCost: next90TotalCost,
        estimatedHours: next90TotalHours,
        taskCount: upcomingTasks.length,
      },
      annualProjection: {
        estimatedCost: avgCostPerMonth * 12,
        estimatedHours: avgHoursPerMonth * 12,
        basedOnMonths: monthlyTrend.length,
      },
    };

    return {
      totalSpend: totalCost,
      totalHours,
      completedTaskCount: taskCount,
      avgCostPerTask,
      avgHoursPerTask,
      diyPercentage,
      contractorPercentage,
      mostExpensiveCategory,
      monthlyTrend,
      equipmentCosts,
      forecast,
      periodStart: periodStart.toISOString(),
      periodEnd: periodEnd.toISOString(),
    };
  }
}

export const storage = new DatabaseStorage();
