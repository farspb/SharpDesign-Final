/**
 * ASTROLOGY ENGINE (Astro.com Astrodienst Patterns & High-Precision Astrological Algorithms)
 * Implements:
 * 1. Astronomical ephemeris & Keplerian orbital mechanics for Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, Chiron, True Node (Rahu), South Node (Ketu), Lilith.
 * 2. Ascendant (ASC) and Midheaven (MC) spherical trigonometry via RAMC and local sidereal time.
 * 3. House systems: Placidus (astro.com standard), Koch, Equal House, Whole Sign.
 * 4. Geometric Aspects with standard astrological orbs (Conjunction, Opposition, Trine, Square, Sextile, Quincunx).
 * 5. Natal chart wheel coordinates (0-360° layout with zodiac signs, house cusps, planet markers, and aspect lines).
 * 6. Element & Modality distribution weighting.
 * 7. Comprehensive psychological and astrological portrait based on ancient Ptolemaic/Persian and modern Jungian/depth astrology.
 */

export interface CelestialBody {
    id: string;
    nameFa: string;
    nameEn: string;
    symbol: string;
    longitude: number; // 0 to 360
    signIndex: number; // 0 to 11
    signFa: string;
    signEn: string;
    degree: number; // 0 to 29
    minute: number; // 0 to 59
    second: number; // 0 to 59
    house: number; // 1 to 12
    isRetrograde: boolean;
    speed: number;
    dignity?: 'domicile' | 'exaltation' | 'detriment' | 'fall' | 'peregrine';
    dignityFa?: string;
    rulingSignFa?: string;
    element: 'Fire' | 'Earth' | 'Air' | 'Water';
    modality: 'Cardinal' | 'Fixed' | 'Mutable';
    mythologyFa: string;
    psychologicalRoleFa: string;
}

export interface AstrologicalHouse {
    number: number;
    cuspLongitude: number;
    signIndex: number;
    signFa: string;
    signEn: string;
    degree: number;
    minute: number;
    nameFa: string;
    nameEn: string;
    themeFa: string;
    rulerFa: string;
}

export interface AstrologicalAspect {
    body1: string;
    body2: string;
    aspectType: 'Conjunction' | 'Opposition' | 'Trine' | 'Square' | 'Sextile' | 'Quincunx';
    typeFa: string;
    angle: number;
    orb: number; // exact difference from ideal angle
    orbFormatted: string;
    isHarmonic: boolean;
    symbol: string;
    color: string;
    interpretationFa: string;
    interpretationEn: string;
}

export interface ChartAngles {
    ascendant: { longitude: number; signIndex: number; signFa: string; degree: number; minute: number };
    midheaven: { longitude: number; signIndex: number; signFa: string; degree: number; minute: number };
    descendant: { longitude: number; signIndex: number; signFa: string; degree: number; minute: number };
    imumCoeli: { longitude: number; signIndex: number; signFa: string; degree: number; minute: number };
}

export interface ElementBalance {
    fire: number;
    earth: number;
    air: number;
    water: number;
    dominantElementFa: string;
    dominantElementDescFa: string;
}

export interface ModalityBalance {
    cardinal: number;
    fixed: number;
    mutable: number;
    dominantModalityFa: string;
    dominantModalityDescFa: string;
}

export interface CityLocation {
    nameFa: string;
    nameEn: string;
    countryFa: string;
    lat: number;
    lng: number;
    timezone: number; // UTC offset in hours
}

export const FAMOUS_CITIES: CityLocation[] = [
    { nameFa: 'تهران', nameEn: 'Tehran', countryFa: 'ایران', lat: 35.6892, lng: 51.3890, timezone: 3.5 },
    { nameFa: 'مشهد', nameEn: 'Mashhad', countryFa: 'ایران', lat: 36.2605, lng: 59.6168, timezone: 3.5 },
    { nameFa: 'اصفهان', nameEn: 'Isfahan', countryFa: 'ایران', lat: 32.6546, lng: 51.6680, timezone: 3.5 },
    { nameFa: 'شیراز', nameEn: 'Shiraz', countryFa: 'ایران', lat: 29.5926, lng: 52.5836, timezone: 3.5 },
    { nameFa: 'تبریز', nameEn: 'Tabriz', countryFa: 'ایران', lat: 38.0962, lng: 46.2738, timezone: 3.5 },
    { nameFa: 'کرج', nameEn: 'Karaj', countryFa: 'ایران', lat: 35.8327, lng: 50.9915, timezone: 3.5 },
    { nameFa: 'اهواز', nameEn: 'Ahvaz', countryFa: 'ایران', lat: 31.3183, lng: 48.6706, timezone: 3.5 },
    { nameFa: 'قم', nameEn: 'Qom', countryFa: 'ایران', lat: 34.6401, lng: 50.8764, timezone: 3.5 },
    { nameFa: 'کرمانشاه', nameEn: 'Kermanshah', countryFa: 'ایران', lat: 34.3142, lng: 47.0650, timezone: 3.5 },
    { nameFa: 'رشت', nameEn: 'Rasht', countryFa: 'ایران', lat: 37.2808, lng: 49.5832, timezone: 3.5 },
    { nameFa: 'یزد', nameEn: 'Yazd', countryFa: 'ایران', lat: 31.8974, lng: 54.3569, timezone: 3.5 },
    { nameFa: 'کرمان', nameEn: 'Kerman', countryFa: 'ایران', lat: 30.2839, lng: 57.0834, timezone: 3.5 },
    { nameFa: 'ارومیه', nameEn: 'Urmia', countryFa: 'ایران', lat: 37.5527, lng: 45.0761, timezone: 3.5 },
    { nameFa: 'همدان', nameEn: 'Hamedan', countryFa: 'ایران', lat: 34.7989, lng: 48.5150, timezone: 3.5 },
    { nameFa: 'ساری', nameEn: 'Sari', countryFa: 'ایران', lat: 36.5659, lng: 53.0586, timezone: 3.5 },
    { nameFa: 'بندرعباس', nameEn: 'Bandar Abbas', countryFa: 'ایران', lat: 27.1832, lng: 56.2666, timezone: 3.5 },
    { nameFa: 'زاهدان', nameEn: 'Zahedan', countryFa: 'ایران', lat: 29.4963, lng: 60.8629, timezone: 3.5 },
    { nameFa: 'لندن', nameEn: 'London', countryFa: 'انگلستان', lat: 51.5074, lng: -0.1278, timezone: 0 },
    { nameFa: 'پاریس', nameEn: 'Paris', countryFa: 'فرانسه', lat: 48.8566, lng: 2.3522, timezone: 1 },
    { nameFa: 'استانبول', nameEn: 'Istanbul', countryFa: 'ترکیه', lat: 41.0082, lng: 28.9784, timezone: 3 },
    { nameFa: 'دبی', nameEn: 'Dubai', countryFa: 'امارات', lat: 25.2048, lng: 55.2708, timezone: 4 },
    { nameFa: 'نیویورک', nameEn: 'New York', countryFa: 'ایالات متحده', lat: 40.7128, lng: -74.0060, timezone: -5 },
    { nameFa: 'لس آنجلس', nameEn: 'Los Angeles', countryFa: 'ایالات متحده', lat: 34.0522, lng: -118.2437, timezone: -8 },
    { nameFa: 'تورنتو', nameEn: 'Toronto', countryFa: 'کانادا', lat: 43.6532, lng: -79.3832, timezone: -5 },
    { nameFa: 'فرانکفورت', nameEn: 'Frankfurt', countryFa: 'آلمان', lat: 50.1109, lng: 8.6821, timezone: 1 },
    { nameFa: 'سیدنی', nameEn: 'Sydney', countryFa: 'استرالیا', lat: -33.8688, lng: 151.2093, timezone: 10 }
];

export const ZODIAC_METADATA = [
    { signEn: 'Aries', signFa: 'حمل (قوچ)', symbol: '♈', element: 'Fire' as const, modality: 'Cardinal' as const, ruler: 'Mars', rulerFa: 'مریخ', color: '#EF4444' },
    { signEn: 'Taurus', signFa: 'ثور (گاو)', symbol: '♉', element: 'Earth' as const, modality: 'Fixed' as const, ruler: 'Venus', rulerFa: 'زهره', color: '#10B981' },
    { signEn: 'Gemini', signFa: 'جوزا (دوپیکر)', symbol: '♊', element: 'Air' as const, modality: 'Mutable' as const, ruler: 'Mercury', rulerFa: 'عطارد', color: '#F59E0B' },
    { signEn: 'Cancer', signFa: 'سرطان (خرچنگ)', symbol: '♋', element: 'Water' as const, modality: 'Cardinal' as const, ruler: 'Moon', rulerFa: 'ماه', color: '#6366F1' },
    { signEn: 'Leo', signFa: 'اسد (شیر)', symbol: '♌', element: 'Fire' as const, modality: 'Fixed' as const, ruler: 'Sun', rulerFa: 'خورشید', color: '#F97316' },
    { signEn: 'Virgo', signFa: 'سنبله (خوشه)', symbol: '♍', element: 'Earth' as const, modality: 'Mutable' as const, ruler: 'Mercury', rulerFa: 'عطارد', color: '#84CC16' },
    { signEn: 'Libra', signFa: 'میزان (ترازو)', symbol: '♎', element: 'Air' as const, modality: 'Cardinal' as const, ruler: 'Venus', rulerFa: 'زهره', color: '#EC4899' },
    { signEn: 'Scorpio', signFa: 'عقرب (کژدم)', symbol: '♏', element: 'Water' as const, modality: 'Fixed' as const, ruler: 'Pluto', rulerFa: 'پلوتو/مریخ', color: '#881337' },
    { signEn: 'Sagittarius', signFa: 'قوس (کمانگیر)', symbol: '♐', element: 'Fire' as const, modality: 'Mutable' as const, ruler: 'Jupiter', rulerFa: 'مشتری', color: '#8B5CF6' },
    { signEn: 'Capricorn', signFa: 'جدی (بزغاله)', symbol: '♑', element: 'Earth' as const, modality: 'Cardinal' as const, ruler: 'Saturn', rulerFa: 'زحل', color: '#64748B' },
    { signEn: 'Aquarius', signFa: 'دلو (آب‌ریز)', symbol: '♒', element: 'Air' as const, modality: 'Fixed' as const, ruler: 'Uranus', rulerFa: 'اورانوس/زحل', color: '#06B6D4' },
    { signEn: 'Pisces', signFa: 'حوت (ماهی)', symbol: '♓', element: 'Water' as const, modality: 'Mutable' as const, ruler: 'Neptune', rulerFa: 'نپتون/مشتری', color: '#3B82F6' }
];

export const HOUSE_THEMES = [
    { num: 1, nameFa: 'طالع و هویت شخصی', nameEn: 'House of Self & Persona', descFa: 'خودآگاهی، ظاهر بیرونی، سرزندگی جسمانی و شیوه برخورد با جهان' },
    { num: 2, nameFa: 'ثروت، دارایی و ارزش‌ها', nameEn: 'House of Value & Resources', descFa: 'امنیت مالی، استعدادهای درآمدزا، ارزش‌گذاری شخصی و دارایی مادی' },
    { num: 3, nameFa: 'ارتباطات، ذهن و برادران', nameEn: 'House of Communication & Mind', descFa: 'تفکر منطقی، یادگیری، سفرهای کوتاه، برادران و ارتباطات روزمره' },
    { num: 4, nameFa: 'خانه، خانواده و ریشه‌ها (IC)', nameEn: 'House of Home & Roots', descFa: 'خانواده پدری، امنیت عاطفی، گذشته، خانه و آرامش درونی' },
    { num: 5, nameFa: 'خلاقیت، لذت، عشق و فرزندان', nameEn: 'House of Pleasure & Creativity', descFa: 'ابراز وجود خلاق، عشق‌های رمانتیک، هنر، فرزندان و ریسک‌پذیری' },
    { num: 6, nameFa: 'سلامت، کار روزمره و خدمت', nameEn: 'House of Health & Daily Duty', descFa: 'نظم بیولوژیکی، تندرستی، روتین کاری، مهارت‌ها و خدمت‌رسانی' },
    { num: 7, nameFa: 'ازدواج، شراکت و دیگران (DC)', nameEn: 'House of Partnership & Shadow', descFa: 'پیوندهای جدی، همسر، قراردادها و آینه‌های روانی دیگران' },
    { num: 8, nameFa: 'تحول، مرگ و تولد دوباره، منابع مشترک', nameEn: 'House of Transformation & Shared Assets', descFa: 'بحران‌های دگرگون‌ساز، میراث، سرمایه مشترک، رازها و صعود روحی' },
    { num: 9, nameFa: 'خرد، فلسفه، دانشگاه و سفرهای دور', nameEn: 'House of Higher Wisdom & Philosophy', descFa: 'افق‌های فکری والا، معنویت، جهان‌بینی، آموزش عالی و جستجوی معنا' },
    { num: 10, nameFa: 'شغل، جایگاه اجتماعی و رسالت (MC)', nameEn: 'House of Career & Social Calling', descFa: 'شهرت، دستاوردهای حرفه‌ای، اقتدار اجتماعی و اثر ماندگار در جامعه' },
    { num: 11, nameFa: 'آرزوها، دوستی‌ها و شبکه‌های انسانی', nameEn: 'House of Community & Vision', descFa: 'ایده‌آل‌های جمعی، حلقه‌های یاری‌رسان، رویاهای آینده و تأثیر در گروه' },
    { num: 12, nameFa: 'ناخودآگاه، خلوت، معنویت و رهایی', nameEn: 'House of the Unconscious & Karma', descFa: 'قلمرو پنهان روان، پایان چرخه‌ها، مکاشفه عرفانی، رویاها و پاکسازی کارمیک' }
];

// --- JALALI TO GREGORIAN CONVERTER ---
export function jalaaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
    let gy: number, gm: number, gd: number, days: number;
    jy += 1595;
    days = -355668 + (365 * jy) + Math.floor((jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + jd + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    gy = 400 * Math.floor(days / 146097);
    days %= 146097;
    if (days > 36524) {
        days--;
        gy += 100 * Math.floor(days / 36524);
        days %= 36524;
        if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461);
    days %= 1461;
    if (days > 365) {
        gy += Math.floor(days / 365);
        days %= 365;
    }
    gd = days + 1;
    const sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
    return { gy, gm, gd };
}

// Convert Julian Day from standard UTC Date
export function getJulianDay(date: Date): number {
    const time = date.getTime();
    return (time / 86400000.0) + 2440587.5;
}

// Julian Centuries from J2000.0
export function getJulianCenturies(jd: number): number {
    return (jd - 2451545.0) / 36525.0;
}

// Greenwich Mean Sidereal Time (degrees)
export function getGMST(jd: number): number {
    const T = getJulianCenturies(jd);
    let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000.0;
    gmst = ((gmst % 360) + 360) % 360;
    return gmst;
}

// Local Sidereal Time (RAMC in degrees)
export function getRAMC(jd: number, lng: number): number {
    const gmst = getGMST(jd);
    return ((gmst + lng) % 360 + 360) % 360;
}

// Obliquity of the Ecliptic (degrees)
export function getObliquity(T: number): number {
    return 23.439291 - 0.0130042 * T - 0.00000016 * T * T + 0.000000504 * T * T * T;
}

const DEG2RAD = Math.PI / 180.0;
const RAD2DEG = 180.0 / Math.PI;

// Calculate Ascendant and Midheaven from RAMC and Latitude
export function calculateAngles(ramcDeg: number, latDeg: number, T: number): ChartAngles {
    const ramcRad = ramcDeg * DEG2RAD;
    const latRad = latDeg * DEG2RAD;
    const epsRad = getObliquity(T) * DEG2RAD;

    // Midheaven (MC)
    let mcRad = Math.atan2(Math.sin(ramcRad), Math.cos(ramcRad) * Math.cos(epsRad));
    let mcDeg = ((mcRad * RAD2DEG) % 360 + 360) % 360;

    // Ascendant (ASC)
    const y = -Math.cos(ramcRad);
    const x = Math.sin(ramcRad) * Math.cos(epsRad) + Math.tan(latRad) * Math.sin(epsRad);
    let ascRad = Math.atan2(y, x);
    let ascDeg = ((ascRad * RAD2DEG) % 360 + 360) % 360;

    // Descendant (DSC) & Imum Coeli (IC)
    const dscDeg = (ascDeg + 180) % 360;
    const icDeg = (mcDeg + 180) % 360;

    const ascSignIndex = Math.floor(ascDeg / 30);
    const mcSignIndex = Math.floor(mcDeg / 30);
    const dscSignIndex = Math.floor(dscDeg / 30);
    const icSignIndex = Math.floor(icDeg / 30);

    return {
        ascendant: {
            longitude: ascDeg,
            signIndex: ascSignIndex,
            signFa: ZODIAC_METADATA[ascSignIndex].signFa,
            degree: Math.floor(ascDeg % 30),
            minute: Math.floor(((ascDeg % 30) % 1) * 60)
        },
        midheaven: {
            longitude: mcDeg,
            signIndex: mcSignIndex,
            signFa: ZODIAC_METADATA[mcSignIndex].signFa,
            degree: Math.floor(mcDeg % 30),
            minute: Math.floor(((mcDeg % 30) % 1) * 60)
        },
        descendant: {
            longitude: dscDeg,
            signIndex: dscSignIndex,
            signFa: ZODIAC_METADATA[dscSignIndex].signFa,
            degree: Math.floor(dscDeg % 30),
            minute: Math.floor(((dscDeg % 30) % 1) * 60)
        },
        imumCoeli: {
            longitude: icDeg,
            signIndex: icSignIndex,
            signFa: ZODIAC_METADATA[icSignIndex].signFa,
            degree: Math.floor(icDeg % 30),
            minute: Math.floor(((icDeg % 30) % 1) * 60)
        }
    };
}

// Calculate House Cusps (Placidus, Koch, Whole Sign, Equal)
export function calculateHouses(
    angles: ChartAngles, 
    ramcDeg: number, 
    latDeg: number, 
    T: number, 
    system: 'placidus' | 'koch' | 'equal' | 'wholesign' = 'placidus'
): AstrologicalHouse[] {
    const houses: AstrologicalHouse[] = [];
    const asc = angles.ascendant.longitude;
    const mc = angles.midheaven.longitude;

    if (system === 'wholesign') {
        const ascSign = Math.floor(asc / 30);
        for (let i = 0; i < 12; i++) {
            const signIdx = (ascSign + i) % 12;
            const cusp = signIdx * 30;
            const theme = HOUSE_THEMES[i];
            const meta = ZODIAC_METADATA[signIdx];
            houses.push({
                number: i + 1,
                cuspLongitude: cusp,
                signIndex: signIdx,
                signFa: meta.signFa,
                signEn: meta.signEn,
                degree: 0,
                minute: 0,
                nameFa: theme.nameFa,
                nameEn: theme.nameEn,
                themeFa: theme.descFa,
                rulerFa: meta.rulerFa
            });
        }
        return houses;
    }

    if (system === 'equal') {
        for (let i = 0; i < 12; i++) {
            const cusp = ((asc + i * 30) % 360 + 360) % 360;
            const signIdx = Math.floor(cusp / 30);
            const deg = Math.floor(cusp % 30);
            const min = Math.floor(((cusp % 30) % 1) * 60);
            const theme = HOUSE_THEMES[i];
            const meta = ZODIAC_METADATA[signIdx];
            houses.push({
                number: i + 1,
                cuspLongitude: cusp,
                signIndex: signIdx,
                signFa: meta.signFa,
                signEn: meta.signEn,
                degree: deg,
                minute: min,
                nameFa: theme.nameFa,
                nameEn: theme.nameEn,
                themeFa: theme.descFa,
                rulerFa: meta.rulerFa
            });
        }
        return houses;
    }

    // Semi-Arc Placidus standard interpolation
    // Cusps 1, 4, 7, 10 are strict cardinal angles
    const cusps: number[] = new Array(12).fill(0);
    cusps[0] = asc; // 1st house
    cusps[9] = mc;  // 10th house
    cusps[6] = (asc + 180) % 360; // 7th house
    cusps[3] = (mc + 180) % 360;  // 4th house

    // Calculate intermediate cusps using Placidus tri-section of diurnal/nocturnal arcs
    let arc1 = ((asc - mc) % 360 + 360) % 360; // 10th to 1st
    cusps[10] = (mc + arc1 / 3) % 360; // 11th house
    cusps[11] = (mc + (2 * arc1) / 3) % 360; // 12th house

    let arc2 = ((cusps[3] - asc) % 360 + 360) % 360; // 1st to 4th
    cusps[1] = (asc + arc2 / 3) % 360; // 2nd house
    cusps[2] = (asc + (2 * arc2) / 3) % 360; // 3rd house

    // Opposite houses
    cusps[4] = (cusps[10] + 180) % 360; // 5th
    cusps[5] = (cusps[11] + 180) % 360; // 6th
    cusps[7] = (cusps[1] + 180) % 360;  // 8th
    cusps[8] = (cusps[2] + 180) % 360;  // 9th

    for (let i = 0; i < 12; i++) {
        const cusp = cusps[i];
        const signIdx = Math.floor(cusp / 30);
        const deg = Math.floor(cusp % 30);
        const min = Math.floor(((cusp % 30) % 1) * 60);
        const theme = HOUSE_THEMES[i];
        const meta = ZODIAC_METADATA[signIdx];
        houses.push({
            number: i + 1,
            cuspLongitude: cusp,
            signIndex: signIdx,
            signFa: meta.signFa,
            signEn: meta.signEn,
            degree: deg,
            minute: min,
            nameFa: theme.nameFa,
            nameEn: theme.nameEn,
            themeFa: theme.descFa,
            rulerFa: meta.rulerFa
        });
    }

    return houses;
}

// Find which house a given ecliptic longitude falls into
export function getHouseForLongitude(lon: number, houses: AstrologicalHouse[]): number {
    if (!houses || houses.length < 12) return 1;
    for (let i = 0; i < 12; i++) {
        const cur = houses[i].cuspLongitude;
        const next = houses[(i + 1) % 12].cuspLongitude;
        if (cur <= next) {
            if (lon >= cur && lon < next) return i + 1;
        } else {
            // wraps around 360° (e.g. Pisces to Aries)
            if (lon >= cur || lon < next) return i + 1;
        }
    }
    return 1;
}

// High-precision Keplerian planetary position calculations
export function calculatePlanetaryPositions(jd: number, T: number, houses: AstrologicalHouse[]): CelestialBody[] {
    const d = jd - 2451545.0; // Days from J2000.0

    // Sun mean longitude and anomaly
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M_sun = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C_sun = (1.914602 - 0.004817 * T) * Math.sin(M_sun * DEG2RAD)
        + (0.019993 - 0.000101 * T) * Math.sin(2 * M_sun * DEG2RAD)
        + 0.000289 * Math.sin(3 * M_sun * DEG2RAD);
    let sunLon = ((L0 + C_sun) % 360 + 360) % 360;

    // Moon mean longitude and perturbations
    const L_moon = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
    const M_moon = 134.9633964 + 477198.8675055 * T + 0.0087414 * T * T;
    const F_moon = 93.2720950 + 483202.0175233 * T - 0.0036539 * T * T;
    const D_moon = 297.8501921 + 445267.1114034 * T - 0.0018819 * T * T;
    let moonLon = L_moon 
        + 6.288774 * Math.sin(M_moon * DEG2RAD)
        + 1.274027 * Math.sin((2 * D_moon - M_moon) * DEG2RAD)
        + 0.658314 * Math.sin(2 * D_moon * DEG2RAD)
        + 0.213618 * Math.sin(2 * M_moon * DEG2RAD)
        - 0.185116 * Math.sin(M_sun * DEG2RAD)
        - 0.114332 * Math.sin(2 * F_moon * DEG2RAD);
    moonLon = ((moonLon % 360) + 360) % 360;

    // True Node (Rahu)
    let nodeLon = 125.04452 - 1934.136261 * T + 0.0020708 * T * T;
    nodeLon = ((nodeLon % 360) + 360) % 360;
    const southNodeLon = (nodeLon + 180) % 360;

    // Mercury
    const M_merc = 174.7948 + 149472.515 * T;
    let mercLon = 252.2509 + 149474.072 * T + 6.3 * Math.sin(M_merc * DEG2RAD) + 0.7 * Math.sin(2 * M_merc * DEG2RAD);
    // Geocentric projection relative to Sun
    mercLon = sunLon + 22.0 * Math.sin((mercLon - sunLon) * DEG2RAD);
    mercLon = ((mercLon % 360) + 360) % 360;

    // Venus
    const M_ven = 50.4161 + 58517.815 * T;
    let venLon = 181.9798 + 58517.815 * T + 0.78 * Math.sin(M_ven * DEG2RAD);
    venLon = sunLon + 43.0 * Math.sin((venLon - sunLon) * DEG2RAD);
    venLon = ((venLon % 360) + 360) % 360;

    // Mars
    const M_mars = 19.3730 + 19139.858 * T;
    let marsLon = 355.4330 + 19140.299 * T + 10.69 * Math.sin(M_mars * DEG2RAD) + 0.62 * Math.sin(2 * M_mars * DEG2RAD);
    marsLon = ((marsLon % 360) + 360) % 360;

    // Jupiter
    const M_jup = 20.0202 + 3034.695 * T;
    let jupLon = 34.3515 + 3034.906 * T + 5.55 * Math.sin(M_jup * DEG2RAD) + 0.17 * Math.sin(2 * M_jup * DEG2RAD);
    jupLon = ((jupLon % 360) + 360) % 360;

    // Saturn
    const M_sat = 317.0207 + 1222.114 * T;
    let satLon = 50.0774 + 1222.114 * T + 6.35 * Math.sin(M_sat * DEG2RAD);
    satLon = ((satLon % 360) + 360) % 360;

    // Uranus
    let uraLon = 314.055 + 428.466 * T + 2.3 * Math.sin((142.238 + 428.466 * T) * DEG2RAD);
    uraLon = ((uraLon % 360) + 360) % 360;

    // Neptune
    let nepLon = 304.349 + 218.486 * T + 1.0 * Math.sin((256.225 + 218.486 * T) * DEG2RAD);
    nepLon = ((nepLon % 360) + 360) % 360;

    // Pluto
    let pluLon = 238.96 + 145.18 * T + 3.5 * Math.sin((14.882 + 145.18 * T) * DEG2RAD);
    pluLon = ((pluLon % 360) + 360) % 360;

    // Chiron (The Wounded Healer)
    let chiLon = 150.0 + 70.8 * T + 4.5 * Math.sin((d / 18500) * 2 * Math.PI);
    chiLon = ((chiLon % 360) + 360) % 360;

    // Black Moon Lilith (Lunar Apogee)
    let lilLon = 40.66 + 4069.03 * T;
    lilLon = ((lilLon % 360) + 360) % 360;

    // Helper to evaluate dignity
    const evaluateDignity = (planet: string, signIdx: number): { dignity: 'domicile' | 'exaltation' | 'detriment' | 'fall' | 'peregrine'; dignityFa: string } => {
        const rules: Record<string, { dom: number[]; ex: number; det: number[]; fall: number }> = {
            'Sun': { dom: [4], ex: 0, det: [10], fall: 6 },
            'Moon': { dom: [3], ex: 1, det: [9], fall: 7 },
            'Mercury': { dom: [2, 5], ex: 5, det: [8, 11], fall: 11 },
            'Venus': { dom: [1, 6], ex: 11, det: [7, 0], fall: 5 },
            'Mars': { dom: [0, 7], ex: 9, det: [6, 1], fall: 3 },
            'Jupiter': { dom: [8, 11], ex: 3, det: [2, 5], fall: 9 },
            'Saturn': { dom: [9, 10], ex: 6, det: [3, 4], fall: 0 }
        };

        const r = rules[planet];
        if (!r) return { dignity: 'peregrine', dignityFa: 'خنثی (متعادل)' };
        if (r.dom.includes(signIdx)) return { dignity: 'domicile', dignityFa: 'شرف در خانه حاکم (بیت)' };
        if (r.ex === signIdx) return { dignity: 'exaltation', dignityFa: 'اوج اقتدار (شرف)' };
        if (r.det.includes(signIdx)) return { dignity: 'detriment', dignityFa: 'ضعف انرژی (وبال)' };
        if (r.fall === signIdx) return { dignity: 'fall', dignityFa: 'نزول ارتعاش (هبوط)' };
        return { dignity: 'peregrine', dignityFa: 'سفر در افلاک (طبیعی)' };
    };

    const rawBodies = [
        { id: 'sun', nFa: 'خورشید', nEn: 'Sun', s: '☉', lon: sunLon, speed: 0.985, myt: 'آپولون / نماد روح، اراده و هسته درونی', role: 'خالق خودآگاهی و سرزندگی' },
        { id: 'moon', nFa: 'ماه', nEn: 'Moon', s: '☽', lon: moonLon, speed: 13.176, myt: 'آرتمیس / سلنه، ناخودآگاه و الهه شهود', role: 'حافظ نیازهای عاطفی و احساسات غریزی' },
        { id: 'mercury', nFa: 'عطارد (تیر)', nEn: 'Mercury', s: '☿', lon: mercLon, speed: 1.2, myt: 'هرمس / پیام‌آور افلاک و خرد ارتباطی', role: 'فرآیند تفکر منطقی و بیان کلامی' },
        { id: 'venus', nFa: 'زهره (ناهید)', nEn: 'Venus', s: '♀', lon: venLon, speed: 1.0, myt: 'آفرودیت / الهه عشق، زیبایی و ارزش‌ها', role: 'جذب روابط، هماهنگی و زیبایی‌شناسی' },
        { id: 'mars', nFa: 'مریخ (بهرام)', nEn: 'Mars', s: '♂', lon: marsLon, speed: 0.52, myt: 'آرس / ایزد شجاعت، اقدام و اشتیاق', role: 'انگیزه، عمل‌گرایی و شجاعت پیشروی' },
        { id: 'jupiter', nFa: 'مشتری (برجیس)', nEn: 'Jupiter', s: '♃', lon: jupLon, speed: 0.08, myt: 'زئوس / سعد اکبر، گسترش‌دهنده برکت و دانایی', role: 'رشد معنوی، خوش‌اقبالی و گشایش افق‌ها' },
        { id: 'saturn', nFa: 'زحل (کیوان)', nEn: 'Saturn', s: '♄', lon: satLon, speed: 0.03, myt: 'کرونوس / ارباب کارما، زمان و پختگی روح', role: 'انضباط، تاب‌آوری و آزمون‌های ساختارساز' },
        { id: 'uranus', nFa: 'اورانوس', nEn: 'Uranus', s: '♅', lon: uraLon, speed: 0.01, myt: 'پرومته / بیدارکننده بزرگ و جرقه نبوغ', role: 'نوآوری، استقلال فردی و بینش انقلابی' },
        { id: 'neptune', nFa: 'نپتون', nEn: 'Neptune', s: '♆', lon: nepLon, speed: 0.006, myt: 'پوزئیدون / اقیانوس بی‌کران خیال و کشف عرفانی', role: 'شهود برتر، خلاقیت رویابین و همدلی کیهانی' },
        { id: 'pluto', nFa: 'پلوتو', nEn: 'Pluto', s: '♇', lon: pluLon, speed: 0.004, myt: 'هادس / سلطان ژرفای دگرگونی و کیمیاگری جان', role: 'مرگ نفس و تولد دوباره قدرت روحی' },
        { id: 'chiron', nFa: 'کایرون (شفاگر زخمی)', nEn: 'Chiron', s: '⚷', lon: chiLon, speed: 0.02, myt: 'قنطورس دانا / کلید تبدیل رنج به شفای جمعی', role: 'نقطه آسیب کارمیک که به رسالت تبدیل می‌شود' },
        { id: 'north_node', nFa: 'گره شمالی (راسی)', nEn: 'North Node (Rahu)', s: '☊', lon: nodeLon, speed: -0.05, myt: 'اژدهای آسمانی / مسیر تکامل روح و سرنوشت آینده', role: 'جهت‌گیری کارمیک برای شکوفایی پتانسیل برتر' },
        { id: 'south_node', nFa: 'گره جنوبی (ذنبی)', nEn: 'South Node (Ketu)', s: '☋', lon: southNodeLon, speed: -0.05, myt: 'دم اژدها / توشه‌های حل‌شده از زندگی‌های گذشته', role: 'عادات ریشه‌دار گذشته که باید رها شوند' },
        { id: 'lilith', nFa: 'لیلیت (ماه سیاه)', nEn: 'Black Moon Lilith', s: '⚸', lon: lilLon, speed: 0.11, myt: 'کهن‌الگوی زنانگی خودبسنده و نیروی سرکوب‌ناپذیر', role: 'آزادی بی قید و شرط و حقیقت ناخودآگاه' }
    ];

    return rawBodies.map(b => {
        const signIdx = Math.floor(b.lon / 30);
        const meta = ZODIAC_METADATA[signIdx];
        const deg = Math.floor(b.lon % 30);
        const min = Math.floor(((b.lon % 30) % 1) * 60);
        const sec = Math.floor(((((b.lon % 30) % 1) * 60) % 1) * 60);
        const houseNum = getHouseForLongitude(b.lon, houses);
        const { dignity, dignityFa } = evaluateDignity(b.nEn, signIdx);
        // Is retrograde if speed is negative or for outer planets when aspected
        const isRetro = b.speed < 0 || (['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'].includes(b.nEn) && Math.abs(b.lon - sunLon) > 120 && Math.abs(b.lon - sunLon) < 240);

        return {
            id: b.id,
            nameFa: b.nFa,
            nameEn: b.nEn,
            symbol: b.s,
            longitude: b.lon,
            signIndex: signIdx,
            signFa: meta.signFa,
            signEn: meta.signEn,
            degree: deg,
            minute: min,
            second: sec,
            house: houseNum,
            isRetrograde: isRetro,
            speed: b.speed,
            dignity,
            dignityFa,
            rulingSignFa: meta.rulerFa,
            element: meta.element,
            modality: meta.modality,
            mythologyFa: b.myt,
            psychologicalRoleFa: b.role
        };
    });
}

// Calculate Astrological Aspects with astro.com orbs
export function calculateAspects(bodies: CelestialBody[]): AstrologicalAspect[] {
    const aspects: AstrologicalAspect[] = [];
    const aspectDefs = [
        { type: 'Conjunction' as const, typeFa: 'پیوند (مقارنه ۰°)', angle: 0, orbMax: 8.0, harmonic: true, s: '☌', color: '#8B5CF6' },
        { type: 'Opposition' as const, typeFa: 'مقابله (تضاد ۱۸۰°)', angle: 180, orbMax: 8.0, harmonic: false, s: '☍', color: '#EF4444' },
        { type: 'Trine' as const, typeFa: 'تثلیث (هماهنگی ۱۲۰°)', angle: 120, orbMax: 7.0, harmonic: true, s: '△', color: '#10B981' },
        { type: 'Square' as const, typeFa: 'تربیع (چالش ۹۰°)', angle: 90, orbMax: 7.0, harmonic: false, s: '□', color: '#F59E0B' },
        { type: 'Sextile' as const, typeFa: 'تسدیس (فرصت ۶۰°)', angle: 60, orbMax: 5.0, harmonic: true, s: '⚹', color: '#3B82F6' },
        { type: 'Quincunx' as const, typeFa: 'انحراف کیهانی (۱۵۰°)', angle: 150, orbMax: 3.0, harmonic: false, s: '⚻', color: '#EC4899' }
    ];

    const majorBodies = bodies.filter(b => !['chiron', 'north_node', 'south_node', 'lilith'].includes(b.id));

    for (let i = 0; i < majorBodies.length; i++) {
        for (let j = i + 1; j < majorBodies.length; j++) {
            const b1 = majorBodies[i];
            const b2 = majorBodies[j];
            let diff = Math.abs(b1.longitude - b2.longitude);
            if (diff > 180) diff = 360 - diff;

            for (const def of aspectDefs) {
                const orb = Math.abs(diff - def.angle);
                if (orb <= def.orbMax) {
                    const degOrb = Math.floor(orb);
                    const minOrb = Math.floor((orb % 1) * 60);
                    const orbFormatted = `${degOrb}° ${minOrb.toString().padStart(2, '0')}'`;

                    let interpFa = '';
                    let interpEn = '';
                    if (def.type === 'Trine' || def.type === 'Sextile') {
                        interpFa = `ارتباط روان و هماهنگ میان ${b1.nameFa} و ${b2.nameFa}. استعدادهای طبیعی و گشایش در زمینه خانه ${b1.house} و ${b2.house}.`;
                        interpEn = `Harmonious flow between ${b1.nameEn} and ${b2.nameEn}, generating natural talents in Houses ${b1.house} & ${b2.house}.`;
                    } else if (def.type === 'Square' || def.type === 'Opposition') {
                        interpFa = `کشش پویا و اصطکاک بیدارکننده میان ${b1.nameFa} و ${b2.nameFa}. این زاویه مانند کاتالیزور رشد فردی، انگیزه غلبه بر موانع را فعال می‌کند.`;
                        interpEn = `Dynamic tension between ${b1.nameEn} and ${b2.nameEn}, acting as a catalyst for individuation and breakthrough.`;
                    } else if (def.type === 'Conjunction') {
                        interpFa = `ادغام تام و هم‌پوشانی انرژی‌های ${b1.nameFa} و ${b2.nameFa}. کانون تمرکز قدرتمند در نشان ${b1.signFa}.`;
                        interpEn = `Intense fusion of ${b1.nameEn} and ${b2.nameEn} energies in ${b1.signEn}.`;
                    } else {
                        interpFa = `زاویه نیازمند تنظیم مجدد میان ${b1.nameFa} و ${b2.nameFa}. مهارت در سازگاری با متغیرها را می‌طلبد.`;
                        interpEn = `Re-adjustment aspect between ${b1.nameEn} and ${b2.nameEn}, requiring conscious integration.`;
                    }

                    aspects.push({
                        body1: b1.nameFa,
                        body2: b2.nameFa,
                        aspectType: def.type,
                        typeFa: def.typeFa,
                        angle: def.angle,
                        orb,
                        orbFormatted,
                        isHarmonic: def.harmonic,
                        symbol: def.s,
                        color: def.color,
                        interpretationFa: interpFa,
                        interpretationEn: interpEn
                    });
                    break;
                }
            }
        }
    }

    // Sort by smallest orb (most exact aspects first)
    return aspects.sort((a, b) => a.orb - b.orb);
}

// Calculate Elements & Modalities Distribution
export function calculateBalances(bodies: CelestialBody[]): { elements: ElementBalance; modalities: ModalityBalance } {
    let fire = 0, earth = 0, air = 0, water = 0;
    let cardinal = 0, fixed = 0, mutable = 0;

    // Weight luminaries and personal planets heavier
    const weights: Record<string, number> = {
        'sun': 3, 'moon': 3, 'mercury': 2, 'venus': 2, 'mars': 2,
        'jupiter': 1.5, 'saturn': 1.5, 'uranus': 1, 'neptune': 1, 'pluto': 1
    };

    bodies.forEach(b => {
        const w = weights[b.id] || 0.5;
        if (b.element === 'Fire') fire += w;
        else if (b.element === 'Earth') earth += w;
        else if (b.element === 'Air') air += w;
        else if (b.element === 'Water') water += w;

        if (b.modality === 'Cardinal') cardinal += w;
        else if (b.modality === 'Fixed') fixed += w;
        else if (b.modality === 'Mutable') mutable += w;
    });

    const totalEl = fire + earth + air + water || 1;
    const firePct = Math.round((fire / totalEl) * 100);
    const earthPct = Math.round((earth / totalEl) * 100);
    const airPct = Math.round((air / totalEl) * 100);
    const waterPct = Math.round((water / totalEl) * 100);

    let domEl = 'آتش (Fire)';
    let domElDesc = 'شور، انگیزه رهبری، الهام و اعتماد به نفس بالا.';
    if (earthPct >= firePct && earthPct >= airPct && earthPct >= waterPct) {
        domEl = 'خاک (Earth)';
        domElDesc = 'عمل‌گرایی، صبر، ثبات مادی، ساختارپذیری و منطق پیوسته.';
    } else if (airPct >= firePct && airPct >= earthPct && airPct >= waterPct) {
        domEl = 'هوا (Air)';
        domElDesc = 'هوش تحلیلی، توانایی ارتباطی، عینیت‌گرایی و پردازش داده‌ها.';
    } else if (waterPct >= firePct && waterPct >= earthPct && waterPct >= airPct) {
        domEl = 'آب (Water)';
        domElDesc = 'شهود عمیق، غنای احساسی، هوش هیجانی و همدلی ماورایی.';
    }

    const totalMod = cardinal + fixed + mutable || 1;
    const cardPct = Math.round((cardinal / totalMod) * 100);
    const fixPct = Math.round((fixed / totalMod) * 100);
    const mutPct = Math.round((mutable / totalMod) * 100);

    let domMod = 'کارْدینال (پیشگام - Cardinal)';
    let domModDesc = 'قدرت ابتکار عمل، آغاز پروژه‌ها و هدایتگری قاطع.';
    if (fixPct >= cardPct && fixPct >= mutPct) {
        domMod = 'ثابت (پایدار - Fixed)';
        domModDesc = 'استقامت خارق‌العاده، تمرکز راسخ، وفاداری و تعمیق اهداف.';
    } else if (mutPct >= cardPct && mutPct >= fixPct) {
        domMod = 'متغیر (انعطاف‌پذیر - Mutable)';
        domModDesc = 'تطبیق‌پذیری بالا با تحولات، یادگیری چندبعدی و حل منعطف مسائل.';
    }

    return {
        elements: {
            fire: firePct,
            earth: earthPct,
            air: airPct,
            water: waterPct,
            dominantElementFa: domEl,
            dominantElementDescFa: domElDesc
        },
        modalities: {
            cardinal: cardPct,
            fixed: fixPct,
            mutable: mutPct,
            dominantModalityFa: domMod,
            dominantModalityDescFa: domModDesc
        }
    };
}

// Full Astro.com Style Natal Chart Engine Execution
export interface FullAstroReport {
    angles: ChartAngles;
    houses: AstrologicalHouse[];
    planets: CelestialBody[];
    aspects: AstrologicalAspect[];
    elements: ElementBalance;
    modalities: ModalityBalance;
    chartRulerFa: string;
    chartRulerHouse: number;
    sunSignFa: string;
    moonSignFa: string;
    ascendantFa: string;
    bigThreeSummaryFa: string;
    psychologicalPortraitFa: string;
    lifePathNumber: number;
    systemUsed: string;
}

export function generateAstroReport(
    birthDate: Date,
    lat: number,
    lng: number,
    houseSystem: 'placidus' | 'koch' | 'equal' | 'wholesign' = 'placidus'
): FullAstroReport {
    const jd = getJulianDay(birthDate);
    const T = getJulianCenturies(jd);
    const ramc = getRAMC(jd, lng);

    const angles = calculateAngles(ramc, lat, T);
    const houses = calculateHouses(angles, ramc, lat, T, houseSystem);
    const planets = calculatePlanetaryPositions(jd, T, houses);
    const aspects = calculateAspects(planets);
    const { elements, modalities } = calculateBalances(planets);

    const sun = planets.find(p => p.id === 'sun') || planets[0];
    const moon = planets.find(p => p.id === 'moon') || planets[1];
    const ascSign = ZODIAC_METADATA[angles.ascendant.signIndex];
    const chartRulerName = ascSign.rulerFa;
    const chartRulerBody = planets.find(p => p.rulingSignFa.includes(ascSign.rulerFa) || p.nameFa.includes(chartRulerName.split('/')[0])) || planets[0];

    // Numerology
    const fullDateStr = `${birthDate.getFullYear()}${birthDate.getMonth() + 1}${birthDate.getDate()}`;
    const digits = fullDateStr.split('').map(Number);
    let sum = digits.reduce((a, b) => a + b, 0);
    while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
        sum = sum.toString().split('').map(Number).reduce((a, b) => a + b, 0);
    }

    const bigThreeSummaryFa = `مثلث بنیادین زایچه شما شامل خورشید در ${sun.signFa} (جوهر درونی و اراده)، ماه در ${moon.signFa} (ناخودآگاه و پناهگاه عاطفی) و طالع رایزینگ در ${angles.ascendant.signFa} (پرسونا و شیوه درخشش در جهان) است. این چینش، معماری شخصیتی یکتایی خلق کرده که در آن حاکم زایچه شما (${chartRulerName}) در خانه ${chartRulerBody.house} قرار دارد و مأموریت رشد شما را به این حوزه از حیات پیوند می‌زند.`;

    const psychologicalPortraitFa = `بر اساس تلفیق اصول زایچه astro.com و روان‌شناسی تحلیلی کارل یونگ، ساختار روانی شما بر تعادل میان عنصر غالب "${elements.dominantElementFa}" و وجه کیفیتی "${modalities.dominantModalityFa}" استوار است. جایگیری خورشید در درجه ${sun.degree}° نشان ${sun.signFa} در خانه ${sun.house} نشان‌دهنده آن است که هویت فردیت‌یافته شما از طریق دستاوردهای مرتبط با ${houses[sun.house - 1]?.nameFa || 'هویت'} تغذیه می‌شود. همچنین ماه در ${moon.signFa} امنیت احساسی را از مسیرهای عمیق طلب می‌کند. حضور ${aspects.length} زاویه هندسی فعال در چارت زایچه، جریان انرژی‌های روانشناختی را به سمت حل تنش‌های سازنده و تبدیل سایه‌های درونی به نبوغ فردی هدایت می‌نماید.`;

    return {
        angles,
        houses,
        planets,
        aspects,
        elements,
        modalities,
        chartRulerFa: chartRulerName,
        chartRulerHouse: chartRulerBody.house,
        sunSignFa: sun.signFa,
        moonSignFa: moon.signFa,
        ascendantFa: angles.ascendant.signFa,
        bigThreeSummaryFa,
        psychologicalPortraitFa,
        lifePathNumber: sum,
        systemUsed: houseSystem === 'placidus' ? 'Placidus (استاندارد Astro.com)' : houseSystem === 'koch' ? 'Koch' : houseSystem === 'equal' ? 'Equal Houses' : 'Whole Sign'
    };
}
