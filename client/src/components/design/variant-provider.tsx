import { createContext, useContext, useEffect, useState } from "react";

export type DesignVariant = 
  | "default"
  | "glassmorphism" 
  | "neumorphism"
  | "material"
  | "gradient"
  | "minimal"
  | "data"
  | "stack"
  | "skeuomorphic"
  | "photo"
  | "amoled";

export interface VariantContextType {
  variant: DesignVariant;
  setVariant: (variant: DesignVariant) => void;
  variants: Array<{
    id: DesignVariant;
    name: string;
    description: string;
    features: string[];
  }>;
}

const variantDefinitions = [
  {
    id: "default" as DesignVariant,
    name: "Current Design",
    description: "The existing flat design with minimal shadows and simple cards",
    features: ["Clean layouts", "Minimal shadows", "Simple typography", "Mobile-optimized"]
  },
  {
    id: "glassmorphism" as DesignVariant,
    name: "Glassmorphism",
    description: "Frosted glass effects with soft transparency and gradient backgrounds",
    features: ["Backdrop blur effects", "Gradient backgrounds", "Soft glows", "Semi-transparent surfaces"]
  },
  {
    id: "neumorphism" as DesignVariant,
    name: "Neumorphism",
    description: "Soft, tactile surfaces that appear to extrude from the background",
    features: ["Soft shadows", "Embossed surfaces", "Tactile feel", "Subtle depth"]
  },
  {
    id: "material" as DesignVariant,
    name: "Material Design 3",
    description: "Google's latest Material Design with elevation and tonal surfaces",
    features: ["Layered elevation", "Tonal palettes", "Dynamic colors", "Responsive surfaces"]
  },
  {
    id: "gradient" as DesignVariant,
    name: "Gradient Energy",
    description: "Bold, vibrant gradients with energetic color combinations",
    features: ["Multi-stop gradients", "Colorful shadows", "Vibrant accents", "Playful aesthetics"]
  },
  {
    id: "minimal" as DesignVariant,
    name: "Minimal Pro",
    description: "Ultra-clean design with maximum whitespace and sharp lines",
    features: ["High whitespace", "Sharp corners", "Monochrome palette", "Fine typography"]
  },
  {
    id: "data" as DesignVariant,
    name: "Data-First Tiles",
    description: "Large KPI tiles with data visualization and metric focus",
    features: ["Large metrics", "Progress indicators", "Data visualization", "Information hierarchy"]
  },
  {
    id: "stack" as DesignVariant,
    name: "Card Stack",
    description: "Stacked, layered cards with subtle 3D transforms",
    features: ["Layered cards", "3D transforms", "Stacked layouts", "Depth perception"]
  },
  {
    id: "skeuomorphic" as DesignVariant,
    name: "Skeuomorphic Utility",
    description: "Realistic textures and materials with tactile interface elements",
    features: ["Subtle textures", "Real-world materials", "Tactile elements", "Warm aesthetics"]
  },
  {
    id: "photo" as DesignVariant,
    name: "Photo-Assisted",
    description: "Hero imagery with contextual photo backgrounds and overlay content",
    features: ["Hero backgrounds", "Photo overlays", "Contextual imagery", "Atmospheric design"]
  },
  {
    id: "amoled" as DesignVariant,
    name: "AMOLED Dark Neon",
    description: "True black backgrounds with neon accents for OLED displays",
    features: ["True black background", "Neon accents", "High contrast", "OLED optimized"]
  }
];

const VariantContext = createContext<VariantContextType | undefined>(undefined);

interface VariantProviderProps {
  children: React.ReactNode;
  defaultVariant?: DesignVariant;
}

export function VariantProvider({ children, defaultVariant = "default" }: VariantProviderProps) {
  const [variant, setVariant] = useState<DesignVariant>(defaultVariant);

  useEffect(() => {
    // Apply theme class to body
    document.body.className = document.body.className.replace(/theme-\w+/g, '');
    if (variant !== "default") {
      document.body.classList.add(`theme-${variant}`);
    }
  }, [variant]);

  const contextValue: VariantContextType = {
    variant,
    setVariant,
    variants: variantDefinitions,
  };

  return (
    <VariantContext.Provider value={contextValue}>
      {children}
    </VariantContext.Provider>
  );
}

export function useVariant() {
  const context = useContext(VariantContext);
  if (context === undefined) {
    throw new Error('useVariant must be used within a VariantProvider');
  }
  return context;
}

export function useDesignTokens() {
  const { variant } = useVariant();
  
  return {
    variant,
    // Helper function to get CSS custom property values
    getToken: (tokenName: string) => {
      if (typeof window !== 'undefined') {
        return getComputedStyle(document.documentElement).getPropertyValue(`--${tokenName}`).trim();
      }
      return '';
    },
    // Helper classes for applying design tokens
    classes: {
      surface: variant === "glassmorphism" ? "surface-glass" : "",
      elevated: variant === "stack" ? "surface-elevated" : "",
      glowing: ["glassmorphism", "gradient", "amoled"].includes(variant) ? "surface-glow" : "",
    }
  };
}