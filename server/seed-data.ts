import { db } from "./db";
import { equipmentCategories } from "@shared/schema";

export async function seedEquipmentCategories() {
  const categories = [
    {
      name: "HVAC Systems",
      icon: "🏠",
      color: "#2196F3"
    },
    {
      name: "Plumbing",
      icon: "🔧", 
      color: "#2196F3"
    },
    {
      name: "Electrical",
      icon: "⚡",
      color: "#FFC107"
    },
    {
      name: "Appliances",
      icon: "🏠",
      color: "#4CAF50"
    },
    {
      name: "Exterior",
      icon: "🏡",
      color: "#FF9800"
    },
    {
      name: "Safety Systems",
      icon: "🚨",
      color: "#F44336"
    },
    {
      name: "Flooring",
      icon: "🪵",
      color: "#795548"
    },
    {
      name: "Windows & Doors",
      icon: "🚪",
      color: "#607D8B"
    }
  ];

  try {
    // Check if categories already exist
    const existingCategories = await db.select().from(equipmentCategories);
    
    if (existingCategories.length === 0) {
      await db.insert(equipmentCategories).values(categories);
      console.log("Equipment categories seeded successfully");
    } else {
      console.log("Equipment categories already exist");
    }
  } catch (error) {
    console.error("Error seeding equipment categories:", error);
  }
}
