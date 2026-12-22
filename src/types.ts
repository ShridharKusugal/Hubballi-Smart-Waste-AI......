export type WasteCategory = 'Wet' | 'Dry' | 'Mixed' | 'E-Waste' | 'Hazardous';

export type BinStatus = 'Critical' | 'Warning' | 'Normal';

export interface SmartBin {
  id: string;
  label: string;
  ward: string;
  locality: string;
  wasteType: WasteCategory;
  fillLevel: number;
  capacityLiters: number;
  temperatureC: number;
  batteryPct: number;
  lastCollected: string;
  mapX: number;
  mapY: number;
  status: BinStatus;
}

export interface CollectionVehicle {
  id: string;
  plateNumber: string;
  driverName: string;
  zone: string;
  status: 'En Route' | 'Idle' | 'Maintenance';
  loadPct: number;
  capacityKg: number;
  fuelLevelPct: number;
  stopsCompleted: number;
  totalStops: number;
}

export type ReportStatus = 'Open' | 'Dispatched' | 'Resolved';

export interface CitizenReport {
  id: string;
  title: string;
  ward: string;
  locality: string;
  issueType: 'Overflowing Bin' | 'Illegal Dumping' | 'Missed Pickup' | 'Damaged Sensor';
  reporterName: string;
  description: string;
  status: ReportStatus;
  createdAt: string;
}

export interface OptimizedStop {
  order: number;
  binId: string;
  label: string;
  locality: string;
  ward: string;
  fillLevel: number;
  wasteType: WasteCategory;
  estimatedKg: number;
  distanceFromPrevKm: number;
  cumulativeDistanceKm: number;
  etaMinutes: number;
  mapX: number;
  mapY: number;
}

export interface RouteOptimizationResult {
  vehicleId: string;
  thresholdPct: number;
  depotName: string;
  stops: OptimizedStop[];
  totalDistanceKm: number;
  baselineDistanceKm: number;
  distanceSavedPct: number;
  estimatedMinutes: number;
  totalEstimatedKg: number;
  estimatedFuelLiters: number;
}

export interface WasteClassificationResult {
  input: string;
  category: 'Wet' | 'Dry' | 'E-Waste' | 'Hazardous';
  binColor: string;
  disposalMethod: string;
  facilityHint: string;
  confidenceScores: {
    category: 'Wet' | 'Dry' | 'E-Waste' | 'Hazardous';
    score: number;
  }[];
  matchedKeywords: string[];
}

export interface DailyTrendPoint {
  day: string;
  wetTons: number;
  dryTons: number;
  otherTons: number;
}

export interface WardBreakdownPoint {
  ward: string;
  totalTons: number;
  segregationPct: number;
  criticalBins: number;
}

export interface AnalyticsSummary {
  totalBins: number;
  criticalBins: number;
  avgFillPct: number;
  activeVehicles: number;
  openReports: number;
  todayCollectedTons: number;
  segregationAccuracyPct: number;
  dailyTrend: DailyTrendPoint[];
  wardBreakdown: WardBreakdownPoint[];
}
