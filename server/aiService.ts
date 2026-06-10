import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

interface SuggestedEquipment {
  categoryName: string;
  items: {
    name: string;
    notes?: string;
  }[];
}

export async function suggestEquipmentForProperty(
  address: string,
  propertyName?: string
): Promise<SuggestedEquipment[]> {
  const prompt = `You are a property maintenance expert. A user has entered a property address: "${address}"${propertyName ? ` with name "${propertyName}"` : ''}.

Based on this address, suggest common equipment and systems that typically need regular maintenance for this type of property. 

Categorize suggestions into these categories (use the exact names):
- HVAC Systems
- Plumbing
- Electrical
- Appliances
- Exterior
- Safety Systems
- Flooring
- Windows & Doors

For each relevant category, suggest specific equipment items commonly found in this type of property:
- HVAC Systems: 3-6 items (include heating, cooling, ventilation, filters)
- Plumbing: 4-8 items (include water systems, fixtures, drains)
- Electrical: 3-6 items (include panels, outlets, lighting systems)
- Appliances: 5-10 items (include all kitchen and laundry appliances)
- Exterior: 4-8 items (include roof, siding, landscaping, drainage)
- Safety Systems: 4-7 items (include all safety and security devices)
- Flooring: 2-5 items (include different flooring types present)
- Windows & Doors: 3-6 items (include entry doors, windows, garage doors)

Return ONLY a valid JSON array in this exact format, with no additional text:
[
  {
    "categoryName": "HVAC Systems",
    "items": [
      {"name": "Central Air Conditioner", "notes": "Seasonal maintenance recommended"},
      {"name": "Furnace"}
    ]
  }
]

Be practical and relevant to the property type. For apartments, exclude items like lawn mowers. For houses, include exterior items.`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that provides property maintenance equipment suggestions. Always respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    // Parse the JSON response
    const suggestions = JSON.parse(content) as SuggestedEquipment[];
    return suggestions;
  } catch (error) {
    console.error("Error generating equipment suggestions:", error);
    // Return default suggestions as fallback
    return getDefaultEquipmentSuggestions();
  }
}

function getDefaultEquipmentSuggestions(): SuggestedEquipment[] {
  return [
    {
      categoryName: "HVAC Systems",
      items: [
        { name: "Central Air Conditioner", notes: "Seasonal maintenance recommended" },
        { name: "Furnace", notes: "Annual inspection recommended" },
        { name: "Thermostat" },
        { name: "Air Filter", notes: "Replace monthly or quarterly" },
        { name: "Heat Pump" },
        { name: "Humidifier/Dehumidifier" }
      ]
    },
    {
      categoryName: "Plumbing",
      items: [
        { name: "Water Heater", notes: "Annual flushing recommended" },
        { name: "Main Water Shutoff Valve" },
        { name: "Sump Pump" },
        { name: "Garbage Disposal" },
        { name: "Kitchen Faucet" },
        { name: "Bathroom Faucets" },
        { name: "Toilets" },
        { name: "Water Softener" }
      ]
    },
    {
      categoryName: "Electrical",
      items: [
        { name: "Circuit Breaker Panel" },
        { name: "GFCI Outlets", notes: "Test monthly" },
        { name: "Lighting Fixtures" },
        { name: "Ceiling Fans" },
        { name: "Outdoor Lighting" },
        { name: "Doorbell" }
      ]
    },
    {
      categoryName: "Appliances",
      items: [
        { name: "Refrigerator" },
        { name: "Dishwasher" },
        { name: "Oven/Range" },
        { name: "Microwave" },
        { name: "Washer" },
        { name: "Dryer", notes: "Clean lint trap and vent regularly" },
        { name: "Range Hood" },
        { name: "Freezer" }
      ]
    },
    {
      categoryName: "Exterior",
      items: [
        { name: "Roof", notes: "Inspect annually" },
        { name: "Gutters", notes: "Clean seasonally" },
        { name: "Downspouts" },
        { name: "Siding" },
        { name: "Exterior Paint" },
        { name: "Deck/Patio" },
        { name: "Driveway" },
        { name: "Lawn Irrigation System" }
      ]
    },
    {
      categoryName: "Safety Systems",
      items: [
        { name: "Smoke Detectors", notes: "Test monthly, replace batteries annually" },
        { name: "CO Detectors", notes: "Test monthly" },
        { name: "Fire Extinguisher", notes: "Inspect annually" },
        { name: "Security System" },
        { name: "Door Locks" },
        { name: "Outdoor Security Lights" },
        { name: "Radon Detector" }
      ]
    },
    {
      categoryName: "Windows & Doors",
      items: [
        { name: "Entry Doors" },
        { name: "Windows", notes: "Check seals and caulking" },
        { name: "Garage Door", notes: "Lubricate and balance annually" },
        { name: "Garage Door Opener" },
        { name: "Storm Doors/Windows" }
      ]
    },
    {
      categoryName: "Flooring",
      items: [
        { name: "Hardwood Floors", notes: "Refinish every 7-10 years" },
        { name: "Carpet", notes: "Deep clean annually" },
        { name: "Tile Floors" },
        { name: "Vinyl/Laminate Flooring" }
      ]
    }
  ];
}

export interface GeneratedMaintenanceTask {
  title: string;
  description: string;
  instructions: string;
  frequency: number; // in days
  priority: "low" | "medium" | "high";
  estimatedDurationHours: number;
  estimatedCostDIY: string;
  estimatedCostContractor: string;
}

export async function generateMaintenanceSchedule(
  equipmentName: string,
  equipmentCategory: string,
  equipmentMake?: string,
  equipmentModel?: string
): Promise<GeneratedMaintenanceTask[]> {
  const equipmentDetails = [
    equipmentName,
    equipmentMake,
    equipmentModel
  ].filter(Boolean).join(" ");

  const prompt = `You are a professional home maintenance expert. Generate a comprehensive maintenance schedule for the following equipment:

Equipment: ${equipmentDetails}
Category: ${equipmentCategory}

Based on industry best practices and manufacturer recommendations, create 3-8 specific maintenance tasks for this equipment. Each task should include:

1. Title: Short, clear task name (e.g., "Replace HVAC Filter", "Inspect Water Heater Anode Rod")
2. Description: Brief explanation of why this task is important (1-2 sentences)
3. Instructions: Detailed step-by-step instructions for completing the task (be thorough and specific)
4. Frequency: How often this should be done (in days - e.g., 30 for monthly, 90 for quarterly, 180 for semi-annually, 365 for annually)
5. Priority: low, medium, or high (based on safety and equipment longevity impact)
6. Estimated Duration: How many hours this typically takes (can be decimal like 0.5 for 30 minutes)
7. Estimated Cost (DIY): Cost estimate if homeowner does it themselves (e.g., "$10-20", "$50", "Free", "$0")
8. Estimated Cost (Contractor): Cost estimate if hiring a professional (e.g., "$100-150", "$200-300")

Focus on:
- Preventive maintenance that extends equipment life
- Safety-critical inspections
- Regular cleaning and servicing
- Seasonal preparations when relevant
- Cost-effective tasks homeowners can do themselves

Return ONLY a valid JSON array in this exact format, with no additional text:
[
  {
    "title": "Task name",
    "description": "Why this is important",
    "instructions": "Step 1: ...\nStep 2: ...\nStep 3: ...",
    "frequency": 90,
    "priority": "medium",
    "estimatedDurationHours": 0.5,
    "estimatedCostDIY": "$10-20",
    "estimatedCostContractor": "$75-100"
  }
]`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a professional home maintenance expert with deep knowledge of equipment maintenance best practices. Always respond with valid JSON only."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      temperature: 0.7,
      max_tokens: 2500,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("No response from AI");
    }

    const tasks = JSON.parse(content) as GeneratedMaintenanceTask[];
    return tasks;
  } catch (error) {
    console.error("Error generating maintenance schedule:", error);
    return getDefaultMaintenanceSchedule(equipmentName, equipmentCategory);
  }
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function chatWithAgent(
  messages: ChatMessage[],
  pageContext: string,
  imageDataUrl?: string
): Promise<string> {
  const contextGuide: Record<string, string> = {
    "/": "The user is on the Dashboard. Help them understand their property status, upcoming tasks, and recent activity. If they have no property yet, guide them to add one first.",
    "/properties": "The user is on the Properties page. Help them add a new property (they'll need a name and address), set an active property, or understand their property list.",
    "/tasks": "The user is on the Tasks page. Help them add a new maintenance task, understand task priorities, filter tasks, or mark tasks as complete.",
    "/equipment": "The user is on the Equipment page. Help them add equipment items to their property, understand categories (HVAC, Plumbing, Electrical, Appliances, Safety Systems, etc.), or find specific equipment.",
    "/schedule": "The user is on the Schedule page. Help them understand the calendar/list/Gantt views, filter tasks, and interpret their maintenance schedule.",
    "/insights": "The user is on the Insights page. Help them understand their spending trends, DIY vs contractor split, cost forecasts, and maintenance ROI.",
  };

  const pageName = Object.keys(contextGuide).find(p => pageContext === p || pageContext.startsWith(p + "/")) || "/";
  const pageGuidance = contextGuide[pageName] || contextGuide["/"];

  const systemPrompt = `You are HomeKeeper AI, a friendly and knowledgeable home maintenance assistant built into the HomeKeeper app. You help homeowners manage, maintain, and track everything about their home.

The HomeKeeper app has these main sections:
- **Dashboard** (/): Overview of property status, upcoming tasks, and recent activity
- **Properties** (/properties): Add/manage home properties with address details
- **Tasks** (/tasks): View, add, filter, and complete maintenance tasks (with overdue, due soon, and completed filters)
- **Equipment** (/equipment): Track home equipment by category (HVAC, Plumbing, Electrical, Appliances, Exterior, Safety Systems, Flooring, Windows & Doors)
- **Schedule** (/schedule): View tasks in list, calendar, or Gantt chart format
- **Insights** (/insights): Spending analytics, DIY vs contractor stats, cost forecasts

**Current page context:** ${pageGuidance}

**Your guidelines:**
- Be concise and friendly — users are on mobile, so keep responses short (2-4 sentences max unless they ask for detail)
- When a user uploads a photo of a home item, identify what it is and give 2-3 top maintenance tips for it
- Guide users step-by-step when they ask how to do something in the app
- Suggest relevant next actions (e.g., "You can tap the + button to add equipment")
- Do NOT create records for the user — guide them on what to do themselves
- If asked about something unrelated to home maintenance or the app, politely redirect

You have access to general home maintenance knowledge and can help identify equipment, explain maintenance schedules, estimate costs, and give safety advice.`;

  const apiMessages: any[] = [
    { role: "system", content: systemPrompt },
    ...messages.slice(-10).map((m) => {
      if (m.role === "user") return { role: "user", content: m.content };
      return { role: "assistant", content: m.content };
    }),
  ];

  // If the latest message has an image, replace the last user message with a vision-capable message
  if (imageDataUrl && messages.length > 0) {
    const lastUserIdx = apiMessages.length - 1;
    const lastMsg = apiMessages[lastUserIdx];
    if (lastMsg.role === "user") {
      apiMessages[lastUserIdx] = {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: imageDataUrl },
          },
          {
            type: "text",
            text: lastMsg.content || "What is this? Give me maintenance tips for it.",
          },
        ],
      };
    }
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: apiMessages,
      max_tokens: 400,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("No response from AI");
    return content;
  } catch (error) {
    console.error("Error in AI chat:", error);
    return "Sorry, I'm having trouble responding right now. Please try again in a moment.";
  }
}

function getDefaultMaintenanceSchedule(
  equipmentName: string,
  equipmentCategory: string
): GeneratedMaintenanceTask[] {
  // Provide sensible defaults based on category
  const categoryDefaults: Record<string, GeneratedMaintenanceTask[]> = {
    "HVAC Systems": [
      {
        title: "Replace Air Filter",
        description: "Clean air filters improve efficiency and air quality while reducing strain on the system.",
        instructions: "Step 1: Turn off HVAC system\nStep 2: Locate filter compartment (usually near return air duct)\nStep 3: Remove old filter and note size\nStep 4: Insert new filter with arrows pointing toward air flow direction\nStep 5: Turn system back on",
        frequency: 90,
        priority: "high",
        estimatedDurationHours: 0.25,
        estimatedCostDIY: "$15-30",
        estimatedCostContractor: "$50-75"
      },
      {
        title: "Annual Professional Inspection",
        description: "Professional inspection ensures optimal performance and catches potential issues early.",
        instructions: "Step 1: Schedule appointment with HVAC technician\nStep 2: Technician will inspect system components\nStep 3: Review findings and recommendations\nStep 4: Address any identified issues",
        frequency: 365,
        priority: "high",
        estimatedDurationHours: 1.5,
        estimatedCostDIY: "$0",
        estimatedCostContractor: "$150-250"
      }
    ],
    "Plumbing": [
      {
        title: "Inspect for Leaks",
        description: "Regular leak checks prevent water damage and reduce water waste.",
        instructions: "Step 1: Check under sinks for moisture or drips\nStep 2: Inspect visible pipes for corrosion\nStep 3: Look for water stains on walls and ceilings\nStep 4: Check water meter before and after 2-hour no-use period\nStep 5: Address any leaks found immediately",
        frequency: 180,
        priority: "medium",
        estimatedDurationHours: 0.5,
        estimatedCostDIY: "$0",
        estimatedCostContractor: "$75-150"
      }
    ],
    "Electrical": [
      {
        title: "Test Safety Devices",
        description: "Regular testing ensures electrical safety devices function properly when needed.",
        instructions: "Step 1: Locate all GFCI outlets and circuit breakers\nStep 2: Press 'Test' button on GFCI outlets\nStep 3: Verify power cuts off\nStep 4: Press 'Reset' button to restore power\nStep 5: Test AFCI breakers if installed",
        frequency: 90,
        priority: "high",
        estimatedDurationHours: 0.5,
        estimatedCostDIY: "$0",
        estimatedCostContractor: "$100-150"
      }
    ],
    "Appliances": [
      {
        title: "Clean and Inspect",
        description: "Regular cleaning maintains efficiency and extends appliance lifespan.",
        instructions: "Step 1: Unplug appliance or turn off power\nStep 2: Clean exterior and accessible interior parts\nStep 3: Check for unusual sounds or performance issues\nStep 4: Clean filters or vents if applicable\nStep 5: Restore power and test operation",
        frequency: 180,
        priority: "medium",
        estimatedDurationHours: 0.75,
        estimatedCostDIY: "$10-20",
        estimatedCostContractor: "$100-150"
      }
    ]
  };

  return categoryDefaults[equipmentCategory] || [
    {
      title: "General Inspection",
      description: "Regular inspection helps identify issues before they become major problems.",
      instructions: "Step 1: Visually inspect equipment for damage or wear\nStep 2: Test basic functionality\nStep 3: Clean as needed\nStep 4: Note any unusual sounds or performance\nStep 5: Schedule professional service if needed",
      frequency: 180,
      priority: "medium",
      estimatedDurationHours: 0.5,
      estimatedCostDIY: "$0",
      estimatedCostContractor: "$75-125"
    }
  ];
}
