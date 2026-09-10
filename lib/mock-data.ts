import type {
  KpiMetric,
  VesselCollection,
  VesselFeature,
  VesselType,
  RegionEvent,
  PricePoint,
  NewsItem,
  MediaItem,
} from "./types";

// Strait of Hormuz approximate bounding box
const BBOX = { minLon: 54.5, minLat: 25.0, maxLon: 57.5, maxLat: 27.5 };

// Central shipping lane waypoints through the Strait of Hormuz (lon, lat)
const STRAIT_LANE = [
  [55.0, 25.8],
  [55.4, 26.0],
  [55.8, 26.2],
  [56.1, 26.4],
  [56.4, 26.55],
  [56.7, 26.6],
  [57.0, 26.5],
  [57.3, 26.3],
];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function round(n: number, dp = 4) {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
}

const VESSEL_TYPES: VesselType[] = ["oil_tanker", "lng_carrier", "cargo", "container", "passenger", "fishing", "military"];
const FLAGS = ["PA", "MH", "LR", "SG", "MT", "IR", "AE"];
const NAME_PREFIXES: Record<VesselType, string[]> = {
  oil_tanker: ["MT", "MV", "SANKY", "NORTH"],
  lng_carrier: ["LNG", "MV", "GASCHEM"],
  cargo: ["MV", "MSC", "COSCO", "CMA CGM"],
  container: ["MSC", "COSCO", "MAERSK", "EVERGREEN"],
  passenger: ["MS", "COSTA", "ROYAL"],
  fishing: ["FV", "M/V", "AL"],
  military: ["IRIAF", "IRN", "ISNA", "FS"],
  other: ["MV", "TW", "NB"],
};

/** Interpolate between strait waypoints with some spread. */
function vesselPosition(): [number, number] {
  const laneLen = STRAIT_LANE.length - 1;
  const t = Math.random() * laneLen;
  const i = Math.min(Math.floor(t), laneLen);
  const frac = t - i;
  const a = STRAIT_LANE[i];
  const b = STRAIT_LANE[Math.min(i + 1, laneLen)];
  if (!a || !b) return [56.4, 26.55]; // fallback center
  const [aLon, aLat] = a as [number, number];
  const [bLon, bLat] = b as [number, number];
  // Interpolate along lane
  const lon = aLon + (bLon - aLon) * frac;
  const lat = aLat + (bLat - aLat) * frac;
  // Add spread perpendicular/parallel to lane (±0.15° ≈ ~16 km)
  return [round(lon + rand(-0.15, 0.15)), round(lat + rand(-0.12, 0.12))];
}

export function generateMockVessels(count = 120): VesselCollection {
  const features: VesselFeature[] = Array.from({ length: count }, (_, i) => {
    const vesselType = VESSEL_TYPES[i % VESSEL_TYPES.length]!;
    const [lon, lat] = vesselPosition();
    return {
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [lon, lat],
      },
      properties: {
        mmsi: `4${100000000 + i}`,
        name: `${NAME_PREFIXES[vesselType][i % NAME_PREFIXES[vesselType].length]} ${100 + i}`,
        vesselType,
        speedKnots: round(rand(4, 18), 1),
        headingDeg: Math.round(rand(0, 359)),
        flag: vesselType === "military" ? "IR" : FLAGS[i % FLAGS.length],
        destination: vesselType === "military"
          ? ["Bandar Abbas", "Bushehr", "Chah Bahar"][i % 3]
          : i % 3 === 0 ? "Jebel Ali" : i % 3 === 1 ? "Bandar Abbas" : "Fujairah",
      },
    };
  });

  return {
    type: "FeatureCollection",
    features,
    meta: { count: features.length, updatedAt: new Date().toISOString(), source: "cache" as const },
  };
}

export function generateMockKpis(): KpiMetric[] {
  const now = new Date().toISOString();
  const mk = (
    id: KpiMetric["id"],
    labelFa: string,
    base: number,
    unit: string
  ): KpiMetric => {
    const changePct = round(rand(-3.2, 3.2), 2);
    return {
      id,
      labelFa,
      value: round(base * (1 + changePct / 100), 2),
      unit,
      changePct,
      direction: changePct > 0.05 ? "up" : changePct < -0.05 ? "down" : "flat",
      updatedAt: now,
      sparkline: Array.from({ length: 20 }, (_, i) => round(base * (1 + (rand(-3.2, 3.2) / 100) * (i / 20)), 2)),
    };
  };

  return [
    mk("brent", "نفت برنت", 82.4, "$/bbl"),
    mk("hormuz_traffic", "ترافیک کشتی‌ها", 118, "شناور"),
  ];
}

export function generateMockEvents(): RegionEvent[] {
  return [
    {
      id: "evt-1",
      titleFa: "گزارش رهگیری شناور در نزدیکی جزیره لارک",
      severity: "warning",
      lon: 56.35,
      lat: 26.85,
      occurredAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    },
    {
      id: "evt-2",
      titleFa: "تمرین دریایی در آب‌های تنگه هرمز",
      severity: "info",
      lon: 56.6,
      lat: 26.6,
      occurredAt: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
    },
  ];
}

export function generateMockPriceSeries(points = 288): PricePoint[] {
  let brent = 82;
  let gold = 2400;
  const out: PricePoint[] = [];
  const now = Date.now();
  for (let i = points - 1; i >= 0; i--) {
    brent += rand(-0.6, 0.6);
    gold += rand(-12, 12);
    out.push({
      t: new Date(now - i * 1000 * 60 * 5).toISOString(),
      brent: round(brent, 2),
      gold: round(gold, 2),
      usdIrr: 4200,
      dxy: 100,
    });
  }
  return out;
}

export function generateMockMedia(): MediaItem[] {
  return [
    {
      id: "m1",
      kind: "video",
      captionFa: "تصاویر ماهواره‌ای از ترافیک نفت‌کش‌ها در تنگه هرمز",
      thumbnailUrl: "/media/thumb-1.jpg",
      durationLabel: "01:48",
    },
    {
      id: "m2",
      kind: "photo",
      captionFa: "بازدید از بندر شهید رجایی",
      thumbnailUrl: "/media/thumb-2.jpg",
    },
    {
      id: "m3",
      kind: "video",
      captionFa: "گزارش میدانی از مسیر کشتیرانی خلیج فارس",
      thumbnailUrl: "/media/thumb-3.jpg",
      durationLabel: "03:05",
    },
    {
      id: "m4",
      kind: "photo",
      captionFa: "تجمع نفت‌کش‌ها در نزدیکی جزیره قشم",
      thumbnailUrl: "/media/thumb-4.jpg",
    },
  ];
}

export function generateMockNews(): NewsItem[] {
  const now = Date.now();
  return [
    {
      id: "n1",
      titleFa: "وزارت نفت: صادرات نفت از تنگه هرمز بدون اختلال ادامه دارد",
      sourceFa: "خبرگزاری فارس",
      url: "https://www.farsnews.ir",
      publishedAt: new Date(now - 1000 * 60 * 12).toISOString(),
      isOfficialQuote: true,
      lang: "fa" as const,
      category: "Energy",
      importance: "high" as const,
    },
    {
      id: "n2",
      titleFa: "افزایش نرخ کرایه کانتینر در مسیرهای خلیج فارس",
      titleEn: "Container freight rates rise on Persian Gulf routes",
      sourceFa: "رویترز",
      url: "https://www.reuters.com",
      publishedAt: new Date(now - 1000 * 60 * 55).toISOString(),
      lang: "en" as const,
      category: "Shipping",
      importance: "medium" as const,
    },
    {
      id: "n3",
      titleFa: "گزارش آژانس بین‌المللی انرژی درباره روند قیمت نفت خام",
      titleEn: "IEA report on crude oil price trends",
      sourceFa: "ایسنا",
      url: "https://www.isna.ir",
      publishedAt: new Date(now - 1000 * 60 * 130).toISOString(),
      lang: "en" as const,
      category: "Energy",
      importance: "medium" as const,
    },
    {
      id: "n4",
      titleFa: "هشدار دریانوردی در محدوده تنگه هرمز",
      sourceFa: "ایسنا",
      url: "https://www.isna.ir",
      publishedAt: new Date(now - 1000 * 60 * 200).toISOString(),
      lang: "fa" as const,
      category: "Security",
      importance: "high" as const,
    },
    {
      id: "n5",
      titleFa: "نوسان نرخ دلار در بازار آزاد تهران",
      sourceFa: "تسنیم",
      url: "https://www.tasnimnews.com",
      publishedAt: new Date(now - 1000 * 60 * 340).toISOString(),
      lang: "fa" as const,
      category: "Markets",
      importance: "medium" as const,
    },
    {
      id: "n6",
      titleEn: "US Navy carrier group repositions in Gulf of Oman amid tensions",
      titleFa: "استقرار مجدد گروه ناوهای آمریکایی در دریای عمان",
      sourceFa: "AP News",
      url: "https://apnews.com",
      publishedAt: new Date(now - 1000 * 60 * 45).toISOString(),
      lang: "en" as const,
      category: "Security",
      importance: "critical" as const,
    },
    {
      id: "n7",
      titleEn: "Brent crude steadies as OPEC+ supply concerns ease",
      titleFa: "نفت برنت ثابت ماند؛ نگرانی عرضه اوپک‌پلاس کاهش یافت",
      sourceFa: "Bloomberg",
      url: "https://www.bloomberg.com",
      publishedAt: new Date(now - 1000 * 60 * 75).toISOString(),
      lang: "en" as const,
      category: "Energy",
      importance: "medium" as const,
    },
    {
      id: "n8",
      titleEn: "Tanker traffic through Strait of Hormuz up 4% week-on-week",
      titleFa: "ترافیک نفتکش‌ها از تنگه هرمز ۴ درصد افزایش یافت",
      sourceFa: "Lloyd's List",
      url: "https://lloydslist.com",
      publishedAt: new Date(now - 1000 * 60 * 95).toISOString(),
      lang: "en" as const,
      category: "Shipping",
      importance: "high" as const,
    },
    {
      id: "n9",
      titleFa: "توافق ایران و عربستان برای بازگشایی مسیرهای کشتیرانی",
      sourceFa: "ایرنا",
      url: "https://www.irna.ir",
      publishedAt: new Date(now - 1000 * 60 * 160).toISOString(),
      lang: "fa" as const,
      category: "Geopolitics",
      importance: "high" as const,
    },
    {
      id: "n10",
      titleEn: "Gold prices surge past $2,400 on Middle East uncertainty",
      titleFa: "قیمت طلا از ۲۴۰۰ دلار عبور کرد؛ بی‌ثباتی خاورمیانه",
      sourceFa: "Financial Times",
      url: "https://www.ft.com",
      publishedAt: new Date(now - 1000 * 60 * 30).toISOString(),
      lang: "en" as const,
      category: "Markets",
      importance: "high" as const,
    },
    {
      id: "n11",
      titleEn: "Houthi drone attack disrupts Red Sea shipping lanes",
      titleFa: "حمله پهپادی حوثی‌ها مسیرهای کشتیرانی دریای سرخ را مختل کرد",
      sourceFa: "BBC News",
      url: "https://www.bbc.com",
      publishedAt: new Date(now - 1000 * 60 * 25).toISOString(),
      lang: "en" as const,
      category: "Security",
      importance: "critical" as const,
    },
    {
      id: "n12",
      titleEn: "LNG spot prices in Asia hit 6-month high",
      titleFa: "قیمت نقطه‌ای ال‌ان‌جی در آسیا به بالاترین سطح ۶ ماهه رسید",
      sourceFa: "S&P Global",
      url: "https://www.spglobal.com",
      publishedAt: new Date(now - 1000 * 60 * 110).toISOString(),
      lang: "en" as const,
      category: "Energy",
      importance: "medium" as const,
    },
    {
      id: "n13",
      titleFa: "اعلام تحریم‌های جدید اتحادیه اروپا علیه بخش نفتی ایران",
      sourceFa: "مهر نیوز",
      url: "https://www.mehrnews.com",
      publishedAt: new Date(now - 1000 * 60 * 180).toISOString(),
      lang: "fa" as const,
      category: "Geopolitics",
      importance: "high" as const,
    },
    {
      id: "n14",
      titleEn: "Iranian ports handle record cargo volumes despite sanctions",
      titleFa: "بنادر ایرانی رکورد تخلیه بار ثبت کردند علی‌رغم تحریم‌ها",
      sourceFa: "Reuters",
      url: "https://www.reuters.com",
      publishedAt: new Date(now - 1000 * 60 * 250).toISOString(),
      lang: "en" as const,
      category: "Shipping",
      importance: "medium" as const,
    },
  ];
}
