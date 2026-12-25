import type { WhatIfPlanSide } from "@/lib/api";

export interface CropVisualState {
  nutrientScore: number;
  waterScore: number;
  vigorScore: number;
  nutrientLabel: string;
  waterLabel: string;
}

const NUTRIENTS = ["N", "P2O5", "K2O"] as const;

export function deriveVisualState(
  side: WhatIfPlanSide | null | undefined,
  twinLabel: string | undefined,
  hypotheticalRainMm: number | null,
  actualRainMm: number | null | undefined
): CropVisualState {
  let nutrientScore = 1.0;
  let nutrientLabel = "Optimal";
  
  if (side) {
    const totalGap = NUTRIENTS.reduce((sum, n) => sum + (side.gap[n] || 0), 0);
    const totalShortfall = NUTRIENTS.reduce((sum, n) => sum + (side.shortfall[n] || 0), 0);
    const totalExcess = NUTRIENTS.reduce((sum, n) => sum + (side.excess[n] || 0), 0);
    
    if (totalGap > 0) {
      const shortfallRatio = totalShortfall / totalGap;
      nutrientScore = Math.max(0, 1.0 - shortfallRatio);
      
      if (shortfallRatio > 0.3) {
        nutrientLabel = "Deficient";
      } else if (totalExcess > totalGap * 0.5) {
        nutrientLabel = "Suboptimal (Excess)";
        nutrientScore = Math.max(0.4, 1.0 - (totalExcess / totalGap) * 0.2);
      } else if (shortfallRatio > 0.05) {
        nutrientLabel = "Suboptimal (Shortfall)";
      }
    } else {
      if (totalExcess > 0) {
        nutrientLabel = "Suboptimal (Excess)";
        nutrientScore = 0.8;
      }
    }
  } else {
    nutrientScore = 0;
    nutrientLabel = "Unknown";
  }

  let waterScore = 1.0;
  let waterLabel = "Low";
  
  if (twinLabel === "Elevated") { waterScore = 0.6; waterLabel = "Elevated"; }
  if (twinLabel === "High") { waterScore = 0.3; waterLabel = "High"; }
  
  if (hypotheticalRainMm != null && actualRainMm != null && !Number.isNaN(hypotheticalRainMm)) {
    const diff = hypotheticalRainMm - actualRainMm;
    if (diff < 0) {
      const stressIncrease = Math.min(0.6, Math.abs(diff) / 100);
      waterScore = Math.max(0.1, waterScore - stressIncrease);
    } else if (diff > 0) {
      const relief = Math.min(0.6, diff / 100);
      waterScore = Math.min(1.0, waterScore + relief);
    }
    waterLabel = waterScore < 0.4 ? "High" : waterScore < 0.8 ? "Elevated" : "Low";
  }

  const vigorScore = Math.max(0.1, Math.min(1.0, nutrientScore * 0.6 + waterScore * 0.4));
  
  return {
    nutrientScore,
    waterScore,
    vigorScore,
    nutrientLabel,
    waterLabel
  };
}

const KNOWN_CROPS = ["Banana", "Cotton", "Sugarcane", "Rice"];

export function normalizeCropType(crop: string | null | undefined): string {
  if (!crop) return "";
  const clean = crop.split("(")[0].trim();
  return KNOWN_CROPS.find((known) => clean.toLowerCase().includes(known.toLowerCase())) || clean;
}
