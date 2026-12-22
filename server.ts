import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import type {
  AnalyticsSummary,
  BinStatus,
  CitizenReport,
  CollectionVehicle,
  OptimizedStop,
  ReportStatus,
  RouteOptimizationResult,
  SmartBin,
  WasteClassificationResult,
} from './src/types.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const HOST = '0.0.0.0';

function getBinStatus(fillLevel: number): BinStatus {
  if (fillLevel >= 80) return 'Critical';
  if (fillLevel >= 55) return 'Warning';
  return 'Normal';
}

const seedBins: Omit<SmartBin, 'status'>[] = [
  {id: 'HBL-001', label: 'BVB College Gate', ward: 'Ward 41', locality: 'Vidyanagar', wasteType: 'Dry', fillLevel: 92, capacityLiters: 240, temperatureC: 31, batteryPct: 86, lastCollected: 'Yesterday, 07:40', mapX: 29, mapY: 36},
  {id: 'HBL-002', label: 'Tolankere Park East', ward: 'Ward 41', locality: 'Vidyanagar', wasteType: 'Wet', fillLevel: 76, capacityLiters: 240, temperatureC: 34, batteryPct: 79, lastCollected: 'Yesterday, 08:15', mapX: 35, mapY: 28},
  {id: 'HBL-003', label: 'Ramesh Bhavan Circle', ward: 'Ward 46', locality: 'Keshwapur', wasteType: 'Mixed', fillLevel: 88, capacityLiters: 360, temperatureC: 33, batteryPct: 68, lastCollected: 'Yesterday, 06:50', mapX: 62, mapY: 31},
  {id: 'HBL-004', label: 'Kusugal Road Junction', ward: 'Ward 46', locality: 'Keshwapur', wasteType: 'Dry', fillLevel: 41, capacityLiters: 240, temperatureC: 29, batteryPct: 92, lastCollected: 'Today, 06:20', mapX: 74, mapY: 39},
  {id: 'HBL-005', label: 'Airport Approach Road', ward: 'Ward 39', locality: 'Gokul Road', wasteType: 'Dry', fillLevel: 84, capacityLiters: 360, temperatureC: 32, batteryPct: 81, lastCollected: 'Yesterday, 14:10', mapX: 22, mapY: 56},
  {id: 'HBL-006', label: 'Urban Oasis Mall Entry', ward: 'Ward 39', locality: 'Gokul Road', wasteType: 'Mixed', fillLevel: 95, capacityLiters: 480, temperatureC: 35, batteryPct: 74, lastCollected: 'Yesterday, 09:05', mapX: 32, mapY: 52},
  {id: 'HBL-007', label: 'Unkal Lake Promenade', ward: 'Ward 34', locality: 'Unkal', wasteType: 'Wet', fillLevel: 63, capacityLiters: 240, temperatureC: 30, batteryPct: 90, lastCollected: 'Today, 05:45', mapX: 25, mapY: 20},
  {id: 'HBL-008', label: 'Deshpande Nagar Club', ward: 'Ward 48', locality: 'Deshpande Nagar', wasteType: 'Dry', fillLevel: 38, capacityLiters: 240, temperatureC: 28, batteryPct: 95, lastCollected: 'Today, 07:05', mapX: 52, mapY: 46},
  {id: 'HBL-009', label: 'CBT Market North', ward: 'Ward 52', locality: 'Old Hubballi', wasteType: 'Wet', fillLevel: 94, capacityLiters: 480, temperatureC: 37, batteryPct: 62, lastCollected: 'Yesterday, 06:15', mapX: 54, mapY: 66},
  {id: 'HBL-010', label: 'Durgadbail Vegetable Row', ward: 'Ward 52', locality: 'Old Hubballi', wasteType: 'Wet', fillLevel: 89, capacityLiters: 480, temperatureC: 36, batteryPct: 71, lastCollected: 'Yesterday, 07:00', mapX: 46, mapY: 74},
  {id: 'HBL-011', label: 'APMC Navanagar Gate 2', ward: 'Ward 28', locality: 'Navanagar', wasteType: 'Wet', fillLevel: 71, capacityLiters: 360, temperatureC: 33, batteryPct: 84, lastCollected: 'Yesterday, 16:30', mapX: 16, mapY: 28},
  {id: 'HBL-012', label: 'Hosur Cross Bus Bay', ward: 'Ward 44', locality: 'Hosur', wasteType: 'Mixed', fillLevel: 66, capacityLiters: 360, temperatureC: 32, batteryPct: 77, lastCollected: 'Yesterday, 15:40', mapX: 43, mapY: 42},
  {id: 'HBL-013', label: 'Station Road E-Collection', ward: 'Ward 48', locality: 'Station Road', wasteType: 'E-Waste', fillLevel: 58, capacityLiters: 120, temperatureC: 27, batteryPct: 98, lastCollected: '3 days ago', mapX: 60, mapY: 54},
  {id: 'HBL-014', label: 'Bairidevarkoppa Health Post', ward: 'Ward 34', locality: 'Bairidevarkoppa', wasteType: 'Hazardous', fillLevel: 49, capacityLiters: 120, temperatureC: 26, batteryPct: 93, lastCollected: '2 days ago', mapX: 14, mapY: 14},
  {id: 'HBL-015', label: 'Gadag Road Yard', ward: 'Ward 56', locality: 'Gadag Road', wasteType: 'Dry', fillLevel: 82, capacityLiters: 360, temperatureC: 33, batteryPct: 65, lastCollected: 'Yesterday, 11:20', mapX: 78, mapY: 62},
  {id: 'HBL-016', label: 'Akshay Park Corner', ward: 'Ward 39', locality: 'Gokul Road', wasteType: 'Wet', fillLevel: 27, capacityLiters: 240, temperatureC: 28, batteryPct: 96, lastCollected: 'Today, 07:30', mapX: 38, mapY: 63},
];

let bins: SmartBin[] = seedBins.map((b) => ({
  ...b,
  status: getBinStatus(b.fillLevel),
}));

let vehicles: CollectionVehicle[] = [
  {id: 'TRK-01', plateNumber: 'KA-25-G-1042', driverName: 'Raghavendra Kulkarni', zone: 'Vidyanagar & Gokul Road', status: 'En Route', loadPct: 64, capacityKg: 1800, fuelLevelPct: 72, stopsCompleted: 5, totalStops: 8},
  {id: 'TRK-02', plateNumber: 'KA-25-G-1089', driverName: 'Manjunath Patil', zone: 'Old Hubballi & CBT', status: 'En Route', loadPct: 78, capacityKg: 2200, fuelLevelPct: 58, stopsCompleted: 4, totalStops: 6},
  {id: 'TRK-03', plateNumber: 'KA-25-G-1124', driverName: 'Santosh Desai', zone: 'Keshwapur & Gadag Road', status: 'Idle', loadPct: 18, capacityKg: 1800, fuelLevelPct: 89, stopsCompleted: 0, totalStops: 0},
  {id: 'TRK-04', plateNumber: 'KA-25-G-1158', driverName: 'Basavaraj Hiremath', zone: 'Unkal & Navanagar', status: 'Maintenance', loadPct: 0, capacityKg: 1500, fuelLevelPct: 45, stopsCompleted: 0, totalStops: 0},
];

let reports: CitizenReport[] = [
  {id: 'RPT-204', title: 'Organic overflow near market stall row', ward: 'Ward 52', locality: 'Old Hubballi', issueType: 'Overflowing Bin', reporterName: 'Anitha Joshi', description: 'Wet waste bin next to Durgadbail vegetable row filled rapidly after morning market unloading.', status: 'Open', createdAt: '2026-12-22 07:45'},
  {id: 'RPT-203', title: 'Construction debris dumped beside corner plot', ward: 'Ward 46', locality: 'Keshwapur', issueType: 'Illegal Dumping', reporterName: 'Prakash Naik', description: 'Unsegregated rubble and plastic sacks left near Kusugal Road service lane.', status: 'Dispatched', createdAt: '2026-12-21 17:20'},
  {id: 'RPT-202', title: 'Missed dry waste pickup on 4th cross', ward: 'Ward 41', locality: 'Vidyanagar', issueType: 'Missed Pickup', reporterName: 'Deepa Angadi', description: 'Scheduled dry waste auto-tipper did not enter 4th cross behind college lane.', status: 'Open', createdAt: '2026-12-21 11:10'},
  {id: 'RPT-201', title: 'Ultrasonic lid sensor showing erratic reading', ward: 'Ward 48', locality: 'Deshpande Nagar', issueType: 'Damaged Sensor', reporterName: 'Kiran Shetti', description: 'Sensor reported 95% immediately after manual emptying; likely dust obstruction.', status: 'Resolved', createdAt: '2026-12-20 15:05'},
];

const dailyTrend = [
  {day: 'Mon', wetTons: 18.4, dryTons: 11.2, otherTons: 2.1},
  {day: 'Tue', wetTons: 19.1, dryTons: 10.8, otherTons: 1.9},
  {day: 'Wed', wetTons: 17.8, dryTons: 12.0, otherTons: 2.4},
  {day: 'Thu', wetTons: 20.2, dryTons: 11.6, otherTons: 2.0},
  {day: 'Fri', wetTons: 21.5, dryTons: 13.1, otherTons: 2.3},
  {day: 'Sat', wetTons: 23.0, dryTons: 14.4, otherTons: 2.8},
  {day: 'Sun', wetTons: 19.6, dryTons: 12.3, otherTons: 2.2},
];

let extraCollectedTons = 0;

function formatNowShort(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `Today, ${hh}:${mm}`;
}

function approxDistanceKm(ax: number, ay: number, bx: number, by: number): number {
  const dx = (bx - ax) * 0.14;
  const dy = (by - ay) * 0.12;
  return Number(Math.max(0.4, Math.sqrt(dx * dx + dy * dy)).toFixed(2));
}

function buildAnalytics(): AnalyticsSummary {
  const totalBins = bins.length;
  const criticalBins = bins.filter((b) => b.fillLevel >= 80).length;
  const avgFillPct = totalBins
    ? Math.round(bins.reduce((sum, b) => sum + b.fillLevel, 0) / totalBins)
    : 0;
  const activeVehicles = vehicles.filter((v) => v.status === 'En Route').length;
  const openReports = reports.filter((r) => r.status !== 'Resolved').length;

  const wardMap = new Map<string, {sumFill: number; count: number; critical: number; mixed: number}>();
  for (const b of bins) {
    const entry = wardMap.get(b.ward) ?? {sumFill: 0, count: 0, critical: 0, mixed: 0};
    entry.sumFill += b.fillLevel;
    entry.count += 1;
    if (b.fillLevel >= 80) entry.critical += 1;
    if (b.wasteType === 'Mixed') entry.mixed += 1;
    wardMap.set(b.ward, entry);
  }

  const wardBreakdown = Array.from(wardMap.entries()).map(([ward, stats]) => ({
    ward,
    totalTons: Number(((stats.sumFill / 100) * 1.45 * stats.count).toFixed(1)),
    segregationPct: Math.max(58, Math.min(96, Math.round(92 - (stats.mixed / stats.count) * 34))),
    criticalBins: stats.critical,
  }));

  return {
    totalBins,
    criticalBins,
    avgFillPct,
    activeVehicles,
    openReports,
    todayCollectedTons: Number((34.1 + extraCollectedTons).toFixed(1)),
    segregationAccuracyPct: 83,
    dailyTrend,
    wardBreakdown,
  };
}

function classifyWasteText(rawText: string): WasteClassificationResult {
  const text = rawText.trim().toLowerCase();

  const rules: {
    category: 'Wet' | 'Dry' | 'E-Waste' | 'Hazardous';
    keywords: string[];
    binColor: string;
    disposalMethod: string;
    facilityHint: string;
  }[] = [
    {
      category: 'E-Waste',
      keywords: ['battery', 'phone', 'laptop', 'charger', 'cable', 'wire', 'pcb', 'circuit', 'bulb', 'led', 'monitor', 'keyboard', 'headphone', 'electronics', 'adapter', 'chip', 'ram', 'usb'],
      binColor: 'Grey / Black E-Waste Drop Box',
      disposalMethod: 'Keep dry and separate from household trash. Hand over at authorized e-waste collection point.',
      facilityHint: 'Station Road E-Collection Point (Ward 48)',
    },
    {
      category: 'Hazardous',
      keywords: ['paint', 'chemical', 'syringe', 'needle', 'medicine', 'tablet', 'acid', 'pesticide', 'solvent', 'oil', 'bleach', 'aerosol', 'thermometer', 'medical', 'bandage', 'mask', 'tube light', 'cfl'],
      binColor: 'Red Domestic Hazardous Bin',
      disposalMethod: 'Seal securely in a leak-proof wrapper. Do not mix with wet or recyclable waste streams.',
      facilityHint: 'Bairidevarkoppa Health Post Drop Point (Ward 34)',
    },
    {
      category: 'Wet',
      keywords: ['food', 'vegetable', 'fruit', 'peel', 'banana', 'leftover', 'rice', 'tea', 'coffee', 'leaf', 'leaves', 'garden', 'flower', 'organic', 'compost', 'bread', 'coconut', 'shell', 'kitchen', 'meat', 'bone'],
      binColor: 'Green Biodegradable Bin',
      disposalMethod: 'Deposit unbagged or in compostable liners for biomethanation or decentralized composting.',
      facilityHint: 'Zone Composting & Biomethanation Unit',
    },
    {
      category: 'Dry',
      keywords: ['plastic', 'bottle', 'paper', 'cardboard', 'box', 'can', 'metal', 'glass', 'wrapper', 'carton', 'newspaper', 'magazine', 'tin', 'aluminum', 'foil', 'jar', 'cup', 'bag', 'milk packet', 'tetra'],
      binColor: 'Blue Recyclable Bin',
      disposalMethod: 'Rinse food residue and flatten boxes before placing in dry recyclable collection stream.',
      facilityHint: 'Dry Waste Collection Center (DWCC)',
    },
  ];

  const scores: Record<'Wet' | 'Dry' | 'E-Waste' | 'Hazardous', number> = {
    Wet: 8,
    Dry: 12,
    'E-Waste': 5,
    Hazardous: 4,
  };
  const matchedKeywords: string[] = [];

  for (const rule of rules) {
    for (const kw of rule.keywords) {
      if (text.includes(kw)) {
        scores[rule.category] += kw.length > 5 ? 36 : 26;
        matchedKeywords.push(kw);
      }
    }
  }

  let winner: 'Wet' | 'Dry' | 'E-Waste' | 'Hazardous' = 'Dry';
  let maxScore = -1;
  (Object.keys(scores) as Array<'Wet' | 'Dry' | 'E-Waste' | 'Hazardous'>).forEach((k) => {
    if (scores[k] > maxScore) {
      maxScore = scores[k];
      winner = k;
    }
  });

  const total = Object.values(scores).reduce((sum, v) => sum + v, 0) || 1;
  const normalized = (Object.keys(scores) as Array<'Wet' | 'Dry' | 'E-Waste' | 'Hazardous'>)
    .map((category) => ({
      category,
      score: Math.round((scores[category] / total) * 100),
    }))
    .sort((a, b) => b.score - a.score);

  const drift = 100 - normalized.reduce((sum, n) => sum + n.score, 0);
  if (normalized[0]) {
    normalized[0].score += drift;
  }

  const rule = rules.find((r) => r.category === winner)!;
  return {
    input: rawText.trim(),
    category: winner,
    binColor: rule.binColor,
    disposalMethod: rule.disposalMethod,
    facilityHint: rule.facilityHint,
    confidenceScores: normalized,
    matchedKeywords: Array.from(new Set(matchedKeywords)),
  };
}

const app = express();
app.use(express.json());

app.get('/api/analytics', (_req: Request, res: Response) => {
  res.json(buildAnalytics());
});

app.get('/api/bins', (_req: Request, res: Response) => {
  res.json(bins);
});

app.post('/api/bins/:id/collect', (req: Request, res: Response) => {
  const {id} = req.params;
  const target = bins.find((b) => b.id === id);
  if (!target) {
    res.status(404).json({error: 'Bin not found'});
    return;
  }
  const collectedKg = Math.round((target.fillLevel / 100) * target.capacityLiters * 0.42);
  extraCollectedTons += collectedKg / 1000;
  target.fillLevel = Math.floor(Math.random() * 10) + 4;
  target.lastCollected = formatNowShort();
  target.status = getBinStatus(target.fillLevel);
  res.json({bin: target, collectedKg});
});

app.post('/api/bins/simulate', (_req: Request, res: Response) => {
  bins = bins.map((b) => {
    const delta = Math.floor(Math.random() * 11) - 2;
    const fillLevel = Math.max(5, Math.min(99, b.fillLevel + delta));
    return {
      ...b,
      fillLevel,
      status: getBinStatus(fillLevel),
    };
  });
  res.json(bins);
});

app.get('/api/vehicles', (_req: Request, res: Response) => {
  res.json(vehicles);
});

app.post('/api/vehicles/optimize', (req: Request, res: Response) => {
  const vehicleId = typeof req.body?.vehicleId === 'string' ? req.body.vehicleId : vehicles[0].id;
  const thresholdPct = Math.max(30, Math.min(95, Number(req.body?.thresholdPct ?? 65)));
  const maxStops = Math.max(2, Math.min(12, Number(req.body?.maxStops ?? 8)));

  const depot = {name: 'Karwar Road Depot', mapX: 48, mapY: 50};
  const candidates = bins
    .filter((b) => b.fillLevel >= thresholdPct)
    .sort((a, b) => b.fillLevel - a.fillLevel)
    .slice(0, maxStops);

  const baselineDistanceKm = candidates.reduce((acc, bin, idx) => {
    const prev = idx === 0 ? depot : candidates[idx - 1];
    return acc + approxDistanceKm(prev.mapX, prev.mapY, bin.mapX, bin.mapY);
  }, 0);

  const remaining = [...candidates];
  const stops: OptimizedStop[] = [];
  let curX = depot.mapX;
  let curY = depot.mapY;
  let cumulativeKm = 0;
  let totalEstimatedKg = 0;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestScore = Infinity;
    for (let i = 0; i < remaining.length; i += 1) {
      const dist = approxDistanceKm(curX, curY, remaining[i].mapX, remaining[i].mapY);
      const priorityWeight = 1 - remaining[i].fillLevel / 140;
      const score = dist * priorityWeight;
      if (score < bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0];
    const legKm = approxDistanceKm(curX, curY, next.mapX, next.mapY);
    cumulativeKm = Number((cumulativeKm + legKm).toFixed(2));
    const estimatedKg = Math.round((next.fillLevel / 100) * next.capacityLiters * 0.42);
    totalEstimatedKg += estimatedKg;

    stops.push({
      order: stops.length + 1,
      binId: next.id,
      label: next.label,
      locality: next.locality,
      ward: next.ward,
      fillLevel: next.fillLevel,
      wasteType: next.wasteType,
      estimatedKg,
      distanceFromPrevKm: legKm,
      cumulativeDistanceKm: cumulativeKm,
      etaMinutes: Math.round(cumulativeKm * 4.2 + stops.length * 6),
      mapX: next.mapX,
      mapY: next.mapY,
    });

    curX = next.mapX;
    curY = next.mapY;
  }

  const returnKm = stops.length > 0 ? approxDistanceKm(curX, curY, depot.mapX, depot.mapY) : 0;
  const totalDistanceKm = Number((cumulativeKm + returnKm).toFixed(2));
  const fullBaseline = Number((baselineDistanceKm + (candidates.length > 0 ? approxDistanceKm(candidates[candidates.length - 1].mapX, candidates[candidates.length - 1].mapY, depot.mapX, depot.mapY) : 0)).toFixed(2));
  const distanceSavedPct = fullBaseline > 0
    ? Math.max(0, Math.round(((fullBaseline - totalDistanceKm) / fullBaseline) * 100))
    : 0;

  const targetVehicle = vehicles.find((v) => v.id === vehicleId);
  if (targetVehicle && stops.length > 0) {
    targetVehicle.status = 'En Route';
    targetVehicle.totalStops = stops.length;
    targetVehicle.stopsCompleted = 0;
  }

  const result: RouteOptimizationResult = {
    vehicleId,
    thresholdPct,
    depotName: depot.name,
    stops,
    totalDistanceKm,
    baselineDistanceKm: fullBaseline,
    distanceSavedPct,
    estimatedMinutes: stops.length > 0 ? stops[stops.length - 1].etaMinutes + 8 : 0,
    totalEstimatedKg,
    estimatedFuelLiters: Number((totalDistanceKm * 0.28).toFixed(1)),
  };

  res.json(result);
});

app.post('/api/classify', (req: Request, res: Response) => {
  const item = typeof req.body?.item === 'string' ? req.body.item.trim() : '';
  if (!item) {
    res.status(400).json({error: 'Please enter a waste item description.'});
    return;
  }
  res.json(classifyWasteText(item));
});

app.get('/api/reports', (_req: Request, res: Response) => {
  res.json(reports);
});

app.post('/api/reports', (req: Request, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const ward = typeof req.body?.ward === 'string' ? req.body.ward.trim() : 'Ward 41';
  const locality = typeof req.body?.locality === 'string' ? req.body.locality.trim() : 'Vidyanagar';
  const issueType = req.body?.issueType;
  const reporterName = typeof req.body?.reporterName === 'string' ? req.body.reporterName.trim() : '';
  const description = typeof req.body?.description === 'string' ? req.body.description.trim() : '';

  const validIssues = ['Overflowing Bin', 'Illegal Dumping', 'Missed Pickup', 'Damaged Sensor'];
  if (!title || !reporterName || !validIssues.includes(issueType)) {
    res.status(400).json({error: 'Title, reporter name, and valid issue type are required.'});
    return;
  }

  const nextId = `RPT-${205 + reports.length}`;
  const created: CitizenReport = {
    id: nextId,
    title,
    ward,
    locality,
    issueType,
    reporterName,
    description: description || 'Reported via Hubballi Smart Waste AI citizen portal.',
    status: 'Open',
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };
  reports = [created, ...reports];
  res.status(201).json(created);
});

app.patch('/api/reports/:id', (req: Request, res: Response) => {
  const {id} = req.params;
  const status = req.body?.status as ReportStatus;
  if (!['Open', 'Dispatched', 'Resolved'].includes(status)) {
    res.status(400).json({error: 'Invalid status'});
    return;
  }
  const target = reports.find((r) => r.id === id);
  if (!target) {
    res.status(404).json({error: 'Report not found'});
    return;
  }
  target.status = status;
  res.json(target);
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production' || fs.existsSync(path.join(__dirname, 'dist', 'index.html')) && process.env.npm_lifecycle_event === 'start';

  if (isProd) {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, HOST, () => {
    console.log(`Hubballi Smart Waste AI running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
