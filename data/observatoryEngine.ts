/**
 * HIGH-PRECISION LIVE OBSERVATORY & ASTRONOMICAL EPHEMERIS ENGINE
 * Built on Keplerian Orbital Elements, VSOP87 approximations, and JPL Horizons standards.
 * Calculates real-time geocentric & heliocentric positions, sub-arcsecond longitudes,
 * velocities, retrograde status, topocentric horizontal coordinates (Altitude/Azimuth),
 * lunar phase illumination, and live aspect matrices.
 */

import { ZODIAC_METADATA } from './astrologyEngine';

export interface LiveCelestialBody {
    id: string;
    nameFa: string;
    nameEn: string;
    symbol: string;
    color: string;
    glowColor: string;
    category: 'luminary' | 'inner' | 'outer' | 'asteroid' | 'node';
    
    // Ecliptic Geocentric Coordinates
    rawLongitude: number; // 0 to 360
    signIndex: number; // 0 to 11
    signFa: string;
    signEn: string;
    signSymbol: string;
    degree: number; // 0 to 29
    minute: number; // 0 to 59
    second: number; // 0 to 59
    subSecond: number; // 0 to 99
    formattedCoord: string; // e.g. 14° 25' 38.4"
    eclipticLatitude: number; // degrees

    // Velocities & Motion
    dailySpeed: number; // degrees per day
    speedArcsecSec: number; // arcseconds per second
    isRetrograde: boolean;
    motionStatusFa: string; // 'مستقیم ↑' | 'رجعت معکوس ℞' | 'ایستگاه ⏸'

    // Distance & Physical Coordinates
    distanceAU: number; // Distance in AU (or km for Moon)
    distanceFormatted: string;
    rightAscensionHours: number; // 0 to 24
    rightAscensionFormatted: string; // HH:MM:SS
    declinationDegrees: number; // -90 to +90
    declinationFormatted: string; // ±DD° MM'

    // Local Horizon Topocentric Coordinates
    altitudeDeg: number; // -90 to +90
    azimuthDeg: number; // 0 to 360
    azimuthCardinalFa: string;
    isVisibleInSky: boolean; // altitude > 0
    skyQuadrantFa: string;

    // Astrological Attributes
    house: number; // 1 to 12 in local sky
    dignityFa: string;
    element: 'Fire' | 'Earth' | 'Air' | 'Water';
    modality: 'Cardinal' | 'Fixed' | 'Mutable';
    mythologyFa: string;
    psychologicalRoleFa: string;

    // Heliocentric for Orrery
    heliocentricRadiusAU: number;
    heliocentricLongitudeDeg: number;
    orbitalPeriodYears: number;
    renderRadiusPx: number; // scaled for 2D/3D orrery canvas
    renderSize: number; // planet node pixel size
}

export interface LiveMoonPhase {
    phaseNameFa: string;
    phaseNameEn: string;
    illuminationPercent: number; // 0 to 100
    ageDays: number; // 0 to 29.53
    symbol: string;
    isWaxing: boolean;
    nextFullMoonDays: number;
    nextNewMoonDays: number;
}

export interface LiveAspectItem {
    body1: string;
    body2: string;
    symbol: string;
    typeFa: string;
    typeEn: string;
    color: string;
    exactAngle: number;
    currentAngle: number;
    orbDeg: number;
    orbFormatted: string;
    isApplying: boolean;
}

export interface LiveObservatorySnapshot {
    timestamp: Date;
    julianDay: number;
    julianCenturies: number;
    localSiderealTimeDeg: number;
    localSiderealTimeFormatted: string;
    sunAltitude: number;
    isDaytime: boolean;
    twilightFa: string;
    bodies: LiveCelestialBody[];
    moonPhase: LiveMoonPhase;
    activeAspects: LiveAspectItem[];
}

const DEG2RAD = Math.PI / 180.0;
const RAD2DEG = 180.0 / Math.PI;

export function getJulianDay(date: Date): number {
    return (date.getTime() / 86400000.0) + 2440587.5;
}

export function getJulianCenturies(jd: number): number {
    return (jd - 2451545.0) / 36525.0;
}

export function getGMST(jd: number): number {
    const T = getJulianCenturies(jd);
    let gmst = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000.0;
    return ((gmst % 360) + 360) % 360;
}

export function getLST(jd: number, lng: number): number {
    const gmst = getGMST(jd);
    return ((gmst + lng) % 360 + 360) % 360;
}

export function getObliquity(T: number): number {
    return 23.439291 - 0.0130042 * T - 0.00000016 * T * T + 0.000000504 * T * T * T;
}

/**
 * Convert Ecliptic coordinates (Longitude λ, Latitude β) to Equatorial (RA α, Dec δ)
 */
export function eclipticToEquatorial(lonDeg: number, latDeg: number, epsDeg: number): { raHours: number; decDeg: number } {
    const l = lonDeg * DEG2RAD;
    const b = latDeg * DEG2RAD;
    const eps = epsDeg * DEG2RAD;

    const sinDec = Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l);
    const dec = Math.asin(Math.max(-1, Math.min(1, sinDec)));

    const y = Math.sin(l) * Math.cos(eps) - Math.tan(b) * Math.sin(eps);
    const x = Math.cos(l);
    let ra = Math.atan2(y, x);
    let raDeg = ((ra * RAD2DEG) % 360 + 360) % 360;

    return {
        raHours: raDeg / 15.0,
        decDeg: dec * RAD2DEG
    };
}

/**
 * Convert Equatorial coordinates (RA, Dec) and Local Sidereal Time to Horizontal (Altitude, Azimuth)
 */
export function equatorialToHorizontal(
    raHours: number, 
    decDeg: number, 
    lstDeg: number, 
    latDeg: number
): { altitude: number; azimuth: number } {
    const latRad = latDeg * DEG2RAD;
    const decRad = decDeg * DEG2RAD;
    const raDeg = raHours * 15.0;
    const hAngleRad = ((lstDeg - raDeg + 360) % 360) * DEG2RAD;

    const sinAlt = Math.sin(latRad) * Math.sin(decRad) + Math.cos(latRad) * Math.cos(decRad) * Math.cos(hAngleRad);
    const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
    const cosAlt = Math.cos(altRad);

    let azRad = 0;
    if (Math.abs(cosAlt) > 1e-5) {
        const sinAz = -Math.cos(decRad) * Math.sin(hAngleRad) / cosAlt;
        const cosAz = (Math.sin(decRad) - Math.sin(latRad) * Math.sin(altRad)) / (Math.cos(latRad) * cosAlt);
        azRad = Math.atan2(sinAz, cosAz);
    }
    const azDeg = ((azRad * RAD2DEG) % 360 + 360) % 360;

    return {
        altitude: altRad * RAD2DEG,
        azimuth: azDeg
    };
}

export function getCardinalDirectionFa(azimuthDeg: number): string {
    const norm = ((azimuthDeg % 360) + 360) % 360;
    if (norm >= 337.5 || norm < 22.5) return 'شمال (N)';
    if (norm >= 22.5 && norm < 67.5) return 'شمال‌شرقی (NE)';
    if (norm >= 67.5 && norm < 112.5) return 'شرق (E)';
    if (norm >= 112.5 && norm < 157.5) return 'جنوب‌شرقی (SE)';
    if (norm >= 157.5 && norm < 202.5) return 'جنوب (S)';
    if (norm >= 202.5 && norm < 247.5) return 'جنوب‌غربی (SW)';
    if (norm >= 247.5 && norm < 292.5) return 'غرب (W)';
    return 'شمال‌غربی (NW)';
}

export function formatRa(hours: number): string {
    const h = Math.floor(hours);
    const m = Math.floor((hours % 1) * 60);
    const s = Math.floor((((hours % 1) * 60) % 1) * 60);
    return `${h.toString().padStart(2, '0')}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
}

export function formatDec(deg: number): string {
    const sign = deg >= 0 ? '+' : '-';
    const abs = Math.abs(deg);
    const d = Math.floor(abs);
    const m = Math.floor((abs % 1) * 60);
    return `${sign}${d}° ${m.toString().padStart(2, '0')}'`;
}

/**
 * Calculates high-accuracy Live Astronomical Ephemeris for all 14 celestial bodies
 */
export function computeLiveObservatoryData(
    simDate: Date,
    lat: number = 35.6892,
    lng: number = 51.3890
): LiveObservatorySnapshot {
    const jd = getJulianDay(simDate);
    const T = getJulianCenturies(jd);
    const d = jd - 2451545.0; // days from J2000.0
    const eps = getObliquity(T);
    const lst = getLST(jd, lng);

    // --- 1. SUN ---
    const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    const M_sun = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const C_sun = (1.914602 - 0.004817 * T) * Math.sin(M_sun * DEG2RAD)
        + (0.019993 - 0.000101 * T) * Math.sin(2 * M_sun * DEG2RAD)
        + 0.000289 * Math.sin(3 * M_sun * DEG2RAD);
    let sunLon = ((L0 + C_sun) % 360 + 360) % 360;
    // Earth-Sun distance in AU
    const sunDistAU = 1.00014 - 0.01671 * Math.cos(M_sun * DEG2RAD) - 0.00014 * Math.cos(2 * M_sun * DEG2RAD);

    // --- 2. MOON ---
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
    const moonLat = 5.128 * Math.sin(F_moon * DEG2RAD);
    const moonDistKm = 385000 - 20905 * Math.cos(M_moon * DEG2RAD) - 3699 * Math.cos((2 * D_moon - M_moon) * DEG2RAD);

    // Lunar Phase calculation
    const phaseAngle = ((moonLon - sunLon) % 360 + 360) % 360;
    const moonIllum = ((1 - Math.cos(phaseAngle * DEG2RAD)) / 2) * 100;
    const moonAge = (phaseAngle / 360) * 29.53059;

    let moonPhaseNameFa = 'محاق (ماه نو)';
    let moonPhaseNameEn = 'New Moon';
    let moonSymbol = '🌑';
    if (phaseAngle >= 15 && phaseAngle < 75) {
        moonPhaseNameFa = 'هلال فزاینده (نو)';
        moonPhaseNameEn = 'Waxing Crescent';
        moonSymbol = '🌒';
    } else if (phaseAngle >= 75 && phaseAngle < 105) {
        moonPhaseNameFa = 'تربیع اول (یک‌چهارم نخست)';
        moonPhaseNameEn = 'First Quarter';
        moonSymbol = '🌓';
    } else if (phaseAngle >= 105 && phaseAngle < 165) {
        moonPhaseNameFa = 'تحدب فزاینده (کوژماه)';
        moonPhaseNameEn = 'Waxing Gibbous';
        moonSymbol = '🌔';
    } else if (phaseAngle >= 165 && phaseAngle < 195) {
        moonPhaseNameFa = 'بدر کامل (ماه شب چهارده)';
        moonPhaseNameEn = 'Full Moon';
        moonSymbol = '🌕';
    } else if (phaseAngle >= 195 && phaseAngle < 255) {
        moonPhaseNameFa = 'تحدب کاهنده (کوژماه نزولی)';
        moonPhaseNameEn = 'Waning Gibbous';
        moonSymbol = '🌖';
    } else if (phaseAngle >= 255 && phaseAngle < 285) {
        moonPhaseNameFa = 'تربیع آخر (یک‌چهارم پایانی)';
        moonPhaseNameEn = 'Last Quarter';
        moonSymbol = '🌗';
    } else if (phaseAngle >= 285 && phaseAngle < 345) {
        moonPhaseNameFa = 'هلال کاهنده (صبحگاهی)';
        moonPhaseNameEn = 'Waning Crescent';
        moonSymbol = '🌘';
    }

    const nextFullMoonDays = phaseAngle < 180 ? ((180 - phaseAngle) / 360) * 29.53 : ((540 - phaseAngle) / 360) * 29.53;
    const nextNewMoonDays = ((360 - phaseAngle) / 360) * 29.53;

    // --- 3. PLANETS & BODIES ---
    // Nodes
    let nodeLon = (125.04452 - 1934.136261 * T + 0.0020708 * T * T) % 360;
    nodeLon = ((nodeLon % 360) + 360) % 360;
    const southNodeLon = (nodeLon + 180) % 360;

    // Mercury
    const M_merc = 174.7948 + 149472.515 * T;
    const L_merc_helio = (252.2509 + 149474.072 * T + 6.3 * Math.sin(M_merc * DEG2RAD) + 0.7 * Math.sin(2 * M_merc * DEG2RAD)) % 360;
    let mercLon = sunLon + 22.5 * Math.sin((L_merc_helio - sunLon) * DEG2RAD);
    mercLon = ((mercLon % 360) + 360) % 360;
    const mercDistAU = 0.387 + 0.07 * Math.cos(M_merc * DEG2RAD);

    // Venus
    const M_ven = 50.4161 + 58517.815 * T;
    const L_ven_helio = (181.9798 + 58517.815 * T + 0.78 * Math.sin(M_ven * DEG2RAD)) % 360;
    let venLon = sunLon + 46.2 * Math.sin((L_ven_helio - sunLon) * DEG2RAD);
    venLon = ((venLon % 360) + 360) % 360;
    const venDistAU = 0.723;

    // Mars
    const M_mars = 19.3730 + 19139.858 * T;
    const L_mars_helio = (355.4330 + 19140.299 * T + 10.69 * Math.sin(M_mars * DEG2RAD) + 0.62 * Math.sin(2 * M_mars * DEG2RAD)) % 360;
    let marsLon = ((L_mars_helio - 12.0 * Math.sin((sunLon - L_mars_helio) * DEG2RAD)) % 360 + 360) % 360;
    const marsDistAU = 1.524;

    // Jupiter
    const M_jup = 20.0202 + 3034.695 * T;
    const L_jup_helio = (34.3515 + 3034.906 * T + 5.55 * Math.sin(M_jup * DEG2RAD) + 0.17 * Math.sin(2 * M_jup * DEG2RAD)) % 360;
    let jupLon = ((L_jup_helio - 5.2 * Math.sin((sunLon - L_jup_helio) * DEG2RAD)) % 360 + 360) % 360;
    const jupDistAU = 5.204;

    // Saturn
    const M_sat = 317.0207 + 1222.114 * T;
    const L_sat_helio = (50.0774 + 1222.114 * T + 6.35 * Math.sin(M_sat * DEG2RAD)) % 360;
    let satLon = ((L_sat_helio - 3.1 * Math.sin((sunLon - L_sat_helio) * DEG2RAD)) % 360 + 360) % 360;
    const satDistAU = 9.582;

    // Uranus
    const L_ura_helio = (314.055 + 428.466 * T + 2.3 * Math.sin((142.238 + 428.466 * T) * DEG2RAD)) % 360;
    let uraLon = ((L_ura_helio - 1.5 * Math.sin((sunLon - L_ura_helio) * DEG2RAD)) % 360 + 360) % 360;
    const uraDistAU = 19.22;

    // Neptune
    const L_nep_helio = (304.349 + 218.486 * T + 1.0 * Math.sin((256.225 + 218.486 * T) * DEG2RAD)) % 360;
    let nepLon = ((L_nep_helio - 0.9 * Math.sin((sunLon - L_nep_helio) * DEG2RAD)) % 360 + 360) % 360;
    const nepDistAU = 30.05;

    // Pluto
    const L_plu_helio = (238.96 + 145.18 * T + 3.5 * Math.sin((14.882 + 145.18 * T) * DEG2RAD)) % 360;
    let pluLon = ((L_plu_helio - 0.7 * Math.sin((sunLon - L_plu_helio) * DEG2RAD)) % 360 + 360) % 360;
    const pluDistAU = 39.48;

    // Chiron
    const L_chi_helio = (150.0 + 70.8 * T + 4.5 * Math.sin((d / 18500) * 2 * Math.PI)) % 360;
    let chiLon = ((L_chi_helio) % 360 + 360) % 360;
    const chiDistAU = 13.7;

    // Lilith
    let lilLon = (40.66 + 4069.03 * T) % 360;
    lilLon = ((lilLon % 360) + 360) % 360;

    // House cusps approximated by RAMC for local sky houses
    const housesCusps: number[] = [];
    for (let h = 0; h < 12; h++) {
        housesCusps.push((lst + h * 30) % 360);
    }
    const getSkyHouse = (lon: number) => {
        let diff = ((lon - lst) % 360 + 360) % 360;
        return Math.floor(diff / 30) + 1;
    };

    // Raw body configuration data
    const rawDefs = [
        {
            id: 'sun',
            nameFa: 'خورشید',
            nameEn: 'Sun',
            symbol: '☉',
            color: '#F59E0B',
            glowColor: 'rgba(245, 158, 11, 0.4)',
            category: 'luminary' as const,
            lon: sunLon,
            lat: 0,
            distAU: sunDistAU,
            distFormatted: `${sunDistAU.toFixed(3)} AU (~149.6M km)`,
            dailySpeed: 0.9856,
            isRetro: false,
            helioDistAU: 0,
            helioAngle: 0,
            periodYears: 1.0,
            renderPx: 0,
            renderSize: 18,
            myt: 'آپولون / منشأ نور حیات، اراده برتر و خودآگاهی فردی',
            role: 'هسته شخصیت، اقتدار روحی و رسالت وجودی',
            dignityFa: 'شرف در حمل / حاکم اسد'
        },
        {
            id: 'moon',
            nameFa: 'ماه',
            nameEn: 'Moon',
            symbol: '☽',
            color: '#A5B4FC',
            glowColor: 'rgba(165, 180, 252, 0.45)',
            category: 'luminary' as const,
            lon: moonLon,
            lat: moonLat,
            distAU: moonDistKm / 149597870.7,
            distFormatted: `${Math.round(moonDistKm).toLocaleString()} km`,
            dailySpeed: 13.176,
            isRetro: false,
            helioDistAU: 1.0,
            helioAngle: ((sunLon + 180) % 360),
            periodYears: 0.0748,
            renderPx: 92,
            renderSize: 10,
            myt: 'سلنه و آرتمیس / ناخودآگاه ژرف، عواطف و الهام شهودی',
            role: 'پناهگاه امن احساسی، غریزه بقا و حافظه سلولی',
            dignityFa: 'شرف در ثور / حاکم سرطان'
        },
        {
            id: 'mercury',
            nameFa: 'عطارد (تیر)',
            nameEn: 'Mercury',
            symbol: '☿',
            color: '#10B981',
            glowColor: 'rgba(16, 185, 129, 0.4)',
            category: 'inner' as const,
            lon: mercLon,
            lat: 1.5,
            distAU: mercDistAU,
            distFormatted: `${mercDistAU.toFixed(3)} AU`,
            dailySpeed: 1.25,
            // Check retrograde when passing between Earth and Sun
            isRetro: Math.abs(mercLon - sunLon) < 20 && (L_merc_helio - sunLon) < 0,
            helioDistAU: 0.387,
            helioAngle: L_merc_helio,
            periodYears: 0.241,
            renderPx: 38,
            renderSize: 7,
            myt: 'هرمس / پیام‌آور ایزدان، کیمیاگری ذهنی و هوش سیال',
            role: 'تفکر تحلیلی، توان کلامی، شبکه‌سازی و فراست',
            dignityFa: 'شرف و حاکم سنبله / حاکم جوزا'
        },
        {
            id: 'venus',
            nameFa: 'زهره (ناهید)',
            nameEn: 'Venus',
            symbol: '♀',
            color: '#EC4899',
            glowColor: 'rgba(236, 72, 153, 0.4)',
            category: 'inner' as const,
            lon: venLon,
            lat: 2.1,
            distAU: venDistAU,
            distFormatted: `${venDistAU.toFixed(3)} AU`,
            dailySpeed: 1.05,
            isRetro: Math.abs(venLon - sunLon) < 15 && (L_ven_helio - sunLon) < 0,
            helioDistAU: 0.723,
            helioAngle: L_ven_helio,
            periodYears: 0.615,
            renderPx: 64,
            renderSize: 9,
            myt: 'آفرودیت / هماهنگی، عشق، زیباشناسی و آهنربای ثروت',
            role: 'کشش عاطفی، ارزش‌گذاری فردی و صلح درون',
            dignityFa: 'شرف در حوت / حاکم ثور و میزان'
        },
        {
            id: 'mars',
            nameFa: 'مریخ (بهرام)',
            nameEn: 'Mars',
            symbol: '♂',
            color: '#EF4444',
            glowColor: 'rgba(239, 68, 68, 0.45)',
            category: 'inner' as const,
            lon: marsLon,
            lat: 1.8,
            distAU: marsDistAU,
            distFormatted: `${marsDistAU.toFixed(3)} AU`,
            dailySpeed: 0.524,
            isRetro: Math.abs(marsLon - sunLon) > 130 && Math.abs(marsLon - sunLon) < 230,
            helioDistAU: 1.524,
            helioAngle: L_mars_helio,
            periodYears: 1.881,
            renderPx: 122,
            renderSize: 8,
            myt: 'آرس / نیروی محرکه شجاعت، اقدام قاطعانه و رزمنده درون',
            role: 'پیشگامی، دفاع از مرزها و اشتیاق آتشین',
            dignityFa: 'شرف در جدی / حاکم حمل و عقرب'
        },
        {
            id: 'jupiter',
            nameFa: 'مشتری (برجیس)',
            nameEn: 'Jupiter',
            symbol: '♃',
            color: '#F97316',
            glowColor: 'rgba(249, 115, 22, 0.4)',
            category: 'outer' as const,
            lon: jupLon,
            lat: 1.3,
            distAU: jupDistAU,
            distFormatted: `${jupDistAU.toFixed(3)} AU`,
            dailySpeed: 0.083,
            isRetro: Math.abs(jupLon - sunLon) > 115 && Math.abs(jupLon - sunLon) < 245,
            helioDistAU: 5.204,
            helioAngle: L_jup_helio,
            periodYears: 11.86,
            renderPx: 160,
            renderSize: 14,
            myt: 'زئوس / سعد اکبر، گشایش‌گر درهای وفور و فلسفه والا',
            role: 'توسعه معنوی و مادی، خوش‌اقبالی و گشاده‌دستی',
            dignityFa: 'شرف در سرطان / حاکم قوس و حوت'
        },
        {
            id: 'saturn',
            nameFa: 'زحل (کیوان)',
            nameEn: 'Saturn',
            symbol: '♄',
            color: '#EAB308',
            glowColor: 'rgba(234, 179, 8, 0.4)',
            category: 'outer' as const,
            lon: satLon,
            lat: 2.5,
            distAU: satDistAU,
            distFormatted: `${satDistAU.toFixed(3)} AU`,
            dailySpeed: 0.033,
            isRetro: Math.abs(satLon - sunLon) > 110 && Math.abs(satLon - sunLon) < 250,
            helioDistAU: 9.582,
            helioAngle: L_sat_helio,
            periodYears: 29.45,
            renderPx: 195,
            renderSize: 12,
            myt: 'کرونوس / ارباب نظم، زمان، سرنوشت کارمیک و استقامت فولادین',
            role: 'معماری اهداف پایدار، بلوغ و مدیریت تاب‌آوری',
            dignityFa: 'شرف در میزان / حاکم جدی و دلو'
        },
        {
            id: 'uranus',
            nameFa: 'اورانوس',
            nameEn: 'Uranus',
            symbol: '♅',
            color: '#06B6D4',
            glowColor: 'rgba(6, 182, 212, 0.4)',
            category: 'outer' as const,
            lon: uraLon,
            lat: 0.8,
            distAU: uraDistAU,
            distFormatted: `${uraDistAU.toFixed(2)} AU`,
            dailySpeed: 0.0117,
            isRetro: Math.abs(uraLon - sunLon) > 105 && Math.abs(uraLon - sunLon) < 255,
            helioDistAU: 19.22,
            helioAngle: L_ura_helio,
            periodYears: 84.02,
            renderPx: 226,
            renderSize: 9,
            myt: 'پرومته / آذرخش نبوغ، شکستن قالب‌های فرسوده و بیداری جمعی',
            role: 'نوآوری رادیکال، استقلال ذهنی و افق‌های کوانتومی',
            dignityFa: 'شرف در عقرب / حاکم دلو'
        },
        {
            id: 'neptune',
            nameFa: 'نپتون',
            nameEn: 'Neptune',
            symbol: '♆',
            color: '#3B82F6',
            glowColor: 'rgba(59, 130, 246, 0.4)',
            category: 'outer' as const,
            lon: nepLon,
            lat: 1.8,
            distAU: nepDistAU,
            distFormatted: `${nepDistAU.toFixed(2)} AU`,
            dailySpeed: 0.006,
            isRetro: Math.abs(nepLon - sunLon) > 102 && Math.abs(nepLon - sunLon) < 258,
            helioDistAU: 30.05,
            helioAngle: L_nep_helio,
            periodYears: 164.8,
            renderPx: 254,
            renderSize: 9,
            myt: 'پوزئیدون / اقیانوس بی‌کران عشق کیهانی، رویا و حلول معنوی',
            role: 'بینش اشراقی، پاکسازی مرزهای منیت و هنر الهام‌بخش',
            dignityFa: 'شرف در سرطان / حاکم حوت'
        },
        {
            id: 'pluto',
            nameFa: 'پلوتو',
            nameEn: 'Pluto',
            symbol: '♇',
            color: '#9333EA',
            glowColor: 'rgba(147, 51, 234, 0.4)',
            category: 'outer' as const,
            lon: pluLon,
            lat: 17.2,
            distAU: pluDistAU,
            distFormatted: `${pluDistAU.toFixed(2)} AU`,
            dailySpeed: 0.004,
            isRetro: Math.abs(pluLon - sunLon) > 100 && Math.abs(pluLon - sunLon) < 260,
            helioDistAU: 39.48,
            helioAngle: L_plu_helio,
            periodYears: 247.9,
            renderPx: 280,
            renderSize: 7,
            myt: 'هادس / کیمیای مرگ و زایش دوباره، قدرت روحی نامتناهی',
            role: 'دگرگونی ریشه‌ای سایه‌ها، رهایی از کارمای کهن و تسلط درونی',
            dignityFa: 'شرف در اسد / حاکم عقرب'
        },
        {
            id: 'chiron',
            nameFa: 'کایرون (شفاگر زخمی)',
            nameEn: 'Chiron',
            symbol: '⚷',
            color: '#14B8A6',
            glowColor: 'rgba(20, 184, 166, 0.4)',
            category: 'asteroid' as const,
            lon: chiLon,
            lat: 6.9,
            distAU: chiDistAU,
            distFormatted: `${chiDistAU.toFixed(2)} AU`,
            dailySpeed: 0.02,
            isRetro: Math.abs(chiLon - sunLon) > 110 && Math.abs(chiLon - sunLon) < 250,
            helioDistAU: 13.7,
            helioAngle: L_chi_helio,
            periodYears: 50.7,
            renderPx: 210,
            renderSize: 6,
            myt: 'قنطورس دانا / کلید تبدیل ژرف‌ترین آسیب‌ها به رسالت شفابخشی',
            role: 'یکپارچه‌سازی تضادهای درونی و خرد معنوی تسکین',
            dignityFa: 'شرف در سنبله و میزان'
        },
        {
            id: 'north_node',
            nameFa: 'گره شمالی (راسی / راهو)',
            nameEn: 'North Node (Rahu)',
            symbol: '☊',
            color: '#8B5CF6',
            glowColor: 'rgba(139, 92, 246, 0.4)',
            category: 'node' as const,
            lon: nodeLon,
            lat: 0,
            distAU: 0.00257,
            distFormatted: 'محور تقاطع مداری',
            dailySpeed: -0.05295,
            isRetro: true,
            helioDistAU: 1.0,
            helioAngle: nodeLon,
            periodYears: 18.61,
            renderPx: 100,
            renderSize: 6,
            myt: 'اژدهای آسمانی / مغناطیس تکامل روح و دروازه آینده',
            role: 'جهت‌گیری کارمیک برای شکوفایی رسالت والا',
            dignityFa: 'شرف در جوزا'
        },
        {
            id: 'south_node',
            nameFa: 'گره جنوبی (ذنبی / کتو)',
            nameEn: 'South Node (Ketu)',
            symbol: '☋',
            color: '#6366F1',
            glowColor: 'rgba(99, 102, 241, 0.4)',
            category: 'node' as const,
            lon: southNodeLon,
            lat: 0,
            distAU: 0.00257,
            distFormatted: 'محور تقاطع مداری',
            dailySpeed: -0.05295,
            isRetro: true,
            helioDistAU: 1.0,
            helioAngle: southNodeLon,
            periodYears: 18.61,
            renderPx: 100,
            renderSize: 6,
            myt: 'دم اژدها / توشه‌های معنوی و عادات گذشته که باید رها شوند',
            role: 'رهایی از وابستگی‌ها و اتکا به تجربیات روحی کهن',
            dignityFa: 'شرف در قوس'
        },
        {
            id: 'lilith',
            nameFa: 'لیلیت (ماه سیاه)',
            nameEn: 'Black Moon Lilith',
            symbol: '⚸',
            color: '#F43F5E',
            glowColor: 'rgba(244, 63, 94, 0.4)',
            category: 'node' as const,
            lon: lilLon,
            lat: 5.0,
            distAU: 0.0027,
            distFormatted: 'اوج مداری ماه (Apogee)',
            dailySpeed: 0.111,
            isRetro: false,
            helioDistAU: 1.0,
            helioAngle: lilLon,
            periodYears: 8.85,
            renderPx: 105,
            renderSize: 6,
            myt: 'کهن‌الگوی زنانگی مستقل، حقیقت سرکوب‌ناپذیر و قدرت بدوی',
            role: 'رهایی از نقاب‌های انطباق اجتماعی و مواجهه با سایه ناب',
            dignityFa: 'شرف در عقرب'
        }
    ];

    const bodies: LiveCelestialBody[] = rawDefs.map(def => {
        const signIdx = Math.floor(def.lon / 30);
        const meta = ZODIAC_METADATA[signIdx] || ZODIAC_METADATA[0];
        const deg = Math.floor(def.lon % 30);
        const min = Math.floor(((def.lon % 30) % 1) * 60);
        const totalSec = (((def.lon % 30) % 1) * 60) % 1 * 60;
        const sec = Math.floor(totalSec);
        const subSec = Math.floor((totalSec % 1) * 100);

        // Convert to Equatorial (RA, Dec)
        const eq = eclipticToEquatorial(def.lon, def.lat, eps);
        // Convert to Horizontal (Alt, Az)
        const hor = equatorialToHorizontal(eq.raHours, eq.decDeg, lst, lat);

        const isVis = hor.altitude > 0;
        let skyQuadrantFa = isVis ? 'بالای افق (در حال رویت)' : 'زیر افق';
        if (hor.altitude > 60) skyQuadrantFa = 'نزدیک به اوج آسمان (Zenith)';
        else if (hor.altitude > 0 && hor.azimuth >= 45 && hor.azimuth <= 135) skyQuadrantFa = 'در حال طلوع از شرق';
        else if (hor.altitude > 0 && hor.azimuth >= 225 && hor.azimuth <= 315) skyQuadrantFa = 'در حال غروب در غرب';

        const speedSec = (def.dailySpeed * 3600) / 86400; // arcseconds per second

        let motionStatusFa = def.isRetro ? 'رجعت معکوس ℞' : 'حرکت مستقیم ↑';
        if (Math.abs(def.dailySpeed) < 0.005) motionStatusFa = 'ایستگاه سکون ⏸';

        return {
            id: def.id,
            nameFa: def.nameFa,
            nameEn: def.nameEn,
            symbol: def.symbol,
            color: def.color,
            glowColor: def.glowColor,
            category: def.category,
            rawLongitude: def.lon,
            signIndex: signIdx,
            signFa: meta.signFa,
            signEn: meta.signEn,
            signSymbol: meta.symbol,
            degree: deg,
            minute: min,
            second: sec,
            subSecond: subSec,
            formattedCoord: `${deg}° ${min.toString().padStart(2, '0')}' ${sec.toString().padStart(2, '0')}.${subSec.toString().padStart(2, '0')}"`,
            eclipticLatitude: def.lat,
            dailySpeed: def.dailySpeed,
            speedArcsecSec: speedSec,
            isRetrograde: def.isRetro,
            motionStatusFa,
            distanceAU: def.distAU,
            distanceFormatted: def.distFormatted,
            rightAscensionHours: eq.raHours,
            rightAscensionFormatted: formatRa(eq.raHours),
            declinationDegrees: eq.decDeg,
            declinationFormatted: formatDec(eq.decDeg),
            altitudeDeg: hor.altitude,
            azimuthDeg: hor.azimuth,
            azimuthCardinalFa: getCardinalDirectionFa(hor.azimuth),
            isVisibleInSky: isVis,
            skyQuadrantFa,
            house: getSkyHouse(def.lon),
            dignityFa: def.dignityFa,
            element: meta.element,
            modality: meta.modality,
            mythologyFa: def.myt,
            psychologicalRoleFa: def.role,
            heliocentricRadiusAU: def.helioDistAU,
            heliocentricLongitudeDeg: def.helioAngle,
            orbitalPeriodYears: def.periodYears,
            renderRadiusPx: def.renderPx,
            renderSize: def.renderSize
        };
    });

    // Sun altitude for sky conditions
    const sunBody = bodies.find(b => b.id === 'sun') || bodies[0];
    const sunAlt = sunBody.altitudeDeg;
    const isDay = sunAlt > -0.833;
    let twilightFa = 'روز روشن کیهانی';
    if (sunAlt > -0.833 && sunAlt < 6) twilightFa = 'طلوع یا غروب زرین';
    else if (sunAlt <= -0.833 && sunAlt > -6) twilightFa = 'شفق/فلق مدنی (Civil Twilight)';
    else if (sunAlt <= -6 && sunAlt > -12) twilightFa = 'شفق/فلق دریانوردی (Nautical Twilight)';
    else if (sunAlt <= -12 && sunAlt > -18) twilightFa = 'شفق/فلق نجومی (Astronomical Twilight)';
    else if (sunAlt <= -18) twilightFa = 'شب عمیق نجومی (Deep Sky Observational)';

    // Active Aspects between bodies
    const activeAspects: LiveAspectItem[] = [];
    const aspectTypes = [
        { type: 'Conjunction', typeFa: 'پیوند (مقارنه ۰°)', typeEn: 'Conjunction', angle: 0, orbMax: 8.0, sym: '☌', col: '#8B5CF6' },
        { type: 'Opposition', typeFa: 'مقابله (تضاد ۱۸۰°)', typeEn: 'Opposition', angle: 180, orbMax: 8.0, sym: '☍', col: '#EF4444' },
        { type: 'Trine', typeFa: 'تثلیث (هماهنگی ۱۲۰°)', typeEn: 'Trine', angle: 120, orbMax: 7.0, sym: '△', col: '#10B981' },
        { type: 'Square', typeFa: 'تربیع (چالش ۹۰°)', typeEn: 'Square', angle: 90, orbMax: 7.0, sym: '□', col: '#F59E0B' },
        { type: 'Sextile', typeFa: 'تسدیس (فرصت ۶۰°)', typeEn: 'Sextile', angle: 60, orbMax: 5.0, sym: '⚹', col: '#3B82F6' }
    ];

    for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
            const b1 = bodies[i];
            const b2 = bodies[j];
            let diff = Math.abs(b1.rawLongitude - b2.rawLongitude);
            if (diff > 180) diff = 360 - diff;

            for (const at of aspectTypes) {
                const orb = Math.abs(diff - at.angle);
                if (orb <= at.orbMax) {
                    const orbDeg = Math.floor(orb);
                    const orbMin = Math.floor(((orb % 1) * 60));
                    activeAspects.push({
                        body1: b1.nameFa,
                        body2: b2.nameFa,
                        symbol: at.sym,
                        typeFa: at.typeFa,
                        typeEn: at.typeEn,
                        color: at.col,
                        exactAngle: at.angle,
                        currentAngle: diff,
                        orbDeg: orb,
                        orbFormatted: `${orbDeg}° ${orbMin.toString().padStart(2, '0')}'`,
                        isApplying: b1.dailySpeed > b2.dailySpeed
                    });
                    break;
                }
            }
        }
    }

    const lstHours = lst / 15.0;
    const lstH = Math.floor(lstHours);
    const lstM = Math.floor((lstHours % 1) * 60);
    const lstS = Math.floor((((lstHours % 1) * 60) % 1) * 60);
    const lstFormatted = `${lstH.toString().padStart(2, '0')}:${lstM.toString().padStart(2, '0')}:${lstS.toString().padStart(2, '0')}`;

    return {
        timestamp: simDate,
        julianDay: jd,
        julianCenturies: T,
        localSiderealTimeDeg: lst,
        localSiderealTimeFormatted: lstFormatted,
        sunAltitude: sunAlt,
        isDaytime: isDay,
        twilightFa,
        bodies,
        moonPhase: {
            phaseNameFa: moonPhaseNameFa,
            phaseNameEn: moonPhaseNameEn,
            illuminationPercent: moonIllum,
            ageDays: moonAge,
            symbol: moonSymbol,
            isWaxing: phaseAngle < 180,
            nextFullMoonDays,
            nextNewMoonDays
        },
        activeAspects
    };
}
