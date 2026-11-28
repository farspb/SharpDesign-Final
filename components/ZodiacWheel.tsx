import React, { useMemo } from 'react';
import {
  CosmicObservatorySnapshot,
  Language,
  PlanetaryPosition,
  PlanetId,
  Theme,
  ZodiacSignId,
} from '../types';
import { DICTIONARY } from '../constants';

interface ZodiacWheelProps {
  observatory: CosmicObservatorySnapshot | null;
  selectedPlanet: PlanetId | null;
  onSelectPlanet: (planet: PlanetId | null) => void;
  showGenesis: boolean;
  onToggleGenesis: (show: boolean) => void;
  language: Language;
  theme: Theme;
}

const ZODIAC_ORDER: { id: ZodiacSignId; glyph: string; element: 'fire' | 'earth' | 'air' | 'water' }[] = [
  { id: 'aries', glyph: '♈', element: 'fire' },
  { id: 'taurus', glyph: '♉', element: 'earth' },
  { id: 'gemini', glyph: '♊', element: 'air' },
  { id: 'cancer', glyph: '♋', element: 'water' },
  { id: 'leo', glyph: '♌', element: 'fire' },
  { id: 'virgo', glyph: '♍', element: 'earth' },
  { id: 'libra', glyph: '♎', element: 'air' },
  { id: 'scorpio', glyph: '♏', element: 'water' },
  { id: 'sagittarius', glyph: '♐', element: 'fire' },
  { id: 'capricorn', glyph: '♑', element: 'earth' },
  { id: 'aquarius', glyph: '♒', element: 'air' },
  { id: 'pisces', glyph: '♓', element: 'water' },
];

const PLANET_META: Record<PlanetId, { glyph: string; color: string; short: string }> = {
  sun: { glyph: '☉', color: '#F59E0B', short: 'SU' },
  moon: { glyph: '☽', color: '#38BDF8', short: 'MO' },
  mercury: { glyph: '☿', color: '#A78BFA', short: 'ME' },
  venus: { glyph: '♀', color: '#34D399', short: 'VE' },
  mars: { glyph: '♂', color: '#F43F5E', short: 'MA' },
  jupiter: { glyph: '♃', color: '#FBBF24', short: 'JU' },
  saturn: { glyph: '♄', color: '#94A3B8', short: 'SA' },
  uranus: { glyph: '♅', color: '#22D3EE', short: 'UR' },
  neptune: { glyph: '♆', color: '#60A5FA', short: 'NE' },
  pluto: { glyph: '♇', color: '#C084FC', short: 'PL' },
};

// Polar helper: 0° Aries starts on the left (180°) and runs counter-clockwise (astrological convention)
function degToRad(eclipticLon: number): number {
  return ((180 - eclipticLon) * Math.PI) / 180;
}

function polarToXY(cx: number, cy: number, r: number, eclipticLon: number) {
  const rad = degToRad(eclipticLon);
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

// Adjust angular positions slightly if planets sit within 7° of each other so icons never overlap
function spreadVisualLongitudes(planets: PlanetaryPosition[]): Map<PlanetId, number> {
  const sorted = [...planets].sort((a, b) => a.longitude - b.longitude);
  const visual = new Map<PlanetId, number>();
  const minSep = 8.5;

  const adjusted = sorted.map((p) => ({ id: p.id, lon: p.longitude }));
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < adjusted.length; i++) {
      const nextIdx = (i + 1) % adjusted.length;
      let diff = adjusted[nextIdx].lon - adjusted[i].lon;
      if (nextIdx === 0) diff += 360;
      if (diff < minSep) {
        const push = (minSep - diff) / 2;
        adjusted[i].lon = (adjusted[i].lon - push + 360) % 360;
        adjusted[nextIdx].lon = (adjusted[nextIdx].lon + push) % 360;
      }
    }
  }
  adjusted.forEach((a) => visual.set(a.id, a.lon));
  return visual;
}

export const ZodiacWheel: React.FC<ZodiacWheelProps> = ({
  observatory,
  selectedPlanet,
  onSelectPlanet,
  showGenesis,
  onToggleGenesis,
  language,
  theme,
}) => {
  const c = DICTIONARY[language].cosmic;
  const isDark = theme === 'dark';

  const size = 540;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 246;
  const rZodiacInner = 204;
  const rTransitRing = 172;
  const rGenesisRing = 128;
  const rInnerHub = 74;

  const transitVisualMap = useMemo(
    () => (observatory ? spreadVisualLongitudes(observatory.planets) : new Map<PlanetId, number>()),
    [observatory]
  );

  const genesisVisualMap = useMemo(
    () =>
      observatory
        ? spreadVisualLongitudes(
            observatory.genesisPlanets.filter((p) =>
              ['sun', 'moon', 'jupiter', 'saturn', 'pluto'].includes(p.id)
            )
          )
        : new Map<PlanetId, number>(),
    [observatory]
  );

  const transitLookup = useMemo(() => {
    const map = new Map<PlanetId, PlanetaryPosition>();
    observatory?.planets.forEach((p) => map.set(p.id, p));
    return map;
  }, [observatory]);

  const genesisLookup = useMemo(() => {
    const map = new Map<PlanetId, PlanetaryPosition>();
    observatory?.genesisPlanets.forEach((p) => map.set(p.id, p));
    return map;
  }, [observatory]);

  const selectedPos = selectedPlanet ? transitLookup.get(selectedPlanet) : null;

  const strokeSubtle = isDark ? '#1E293B' : '#CBD5E1';
  const ringBg = isDark ? '#0B0F17' : '#F8FAFC';
  const hubBg = isDark ? '#121824' : '#FFFFFF';
  const labelColor = isDark ? '#CBD5E1' : '#334155';
  const mutedText = isDark ? '#64748B' : '#64748B';

  const elementTint = (el: 'fire' | 'earth' | 'air' | 'water') => {
    if (el === 'fire') return isDark ? 'rgba(245, 158, 11, 0.08)' : 'rgba(245, 158, 11, 0.07)';
    if (el === 'earth') return isDark ? 'rgba(16, 185, 129, 0.07)' : 'rgba(16, 185, 129, 0.06)';
    if (el === 'air') return isDark ? 'rgba(56, 189, 248, 0.07)' : 'rgba(56, 189, 248, 0.06)';
    return isDark ? 'rgba(139, 92, 246, 0.08)' : 'rgba(139, 92, 246, 0.06)';
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121824] p-4 sm:p-5 space-y-4">
      {/* Header + Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
            {c.wheelTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{c.wheelSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleGenesis(!showGenesis)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
              showGenesis
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            {showGenesis ? c.showGenesisLabel : c.transitOnlyLabel}
          </button>

          {selectedPlanet && (
            <button
              type="button"
              onClick={() => onSelectPlanet(null)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {c.allPlanetsLabel}
            </button>
          )}
        </div>
      </div>

      {/* Main SVG Wheel */}
      <div className="w-full max-w-[520px] mx-auto select-none" dir="ltr">
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto block">
          {/* Outer Base Circle */}
          <circle cx={cx} cy={cy} r={rOuter} fill={ringBg} stroke={strokeSubtle} strokeWidth="1.2" />

          {/* 12 Zodiac Sectors */}
          {ZODIAC_ORDER.map((sign, idx) => {
            const startLon = idx * 30;
            const endLon = startLon + 30;
            const midLon = startLon + 15;

            const p1 = polarToXY(cx, cy, rOuter, startLon);
            const p2 = polarToXY(cx, cy, rOuter, endLon);
            const p3 = polarToXY(cx, cy, rZodiacInner, endLon);
            const p4 = polarToXY(cx, cy, rZodiacInner, startLon);

            // Arc path (counter-clockwise in ecliptic lon -> sweepFlag = 0 in SVG)
            const pathD = [
              `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
              `A ${rOuter} ${rOuter} 0 0 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
              `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
              `A ${rZodiacInner} ${rZodiacInner} 0 0 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
              'Z',
            ].join(' ');

            const labelPos = polarToXY(cx, cy, (rOuter + rZodiacInner) / 2, midLon);

            return (
              <g key={sign.id}>
                <path
                  d={pathD}
                  fill={elementTint(sign.element)}
                  stroke={strokeSubtle}
                  strokeWidth="1"
                />
                <text
                  x={labelPos.x}
                  y={labelPos.y + 5}
                  textAnchor="middle"
                  fontSize="16"
                  fill={labelColor}
                >
                  {sign.glyph}
                </text>
              </g>
            );
          })}

          {/* Inner Orbital Guide Rings */}
          <circle
            cx={cx}
            cy={cy}
            r={rZodiacInner}
            fill="none"
            stroke={strokeSubtle}
            strokeWidth="1.2"
          />
          <circle
            cx={cx}
            cy={cy}
            r={rTransitRing}
            fill="none"
            stroke={strokeSubtle}
            strokeDasharray="3 4"
            strokeWidth="1"
          />
          {showGenesis && (
            <circle
              cx={cx}
              cy={cy}
              r={rGenesisRing}
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.35"
              strokeDasharray="2 4"
              strokeWidth="1"
            />
          )}

          {/* Degree Tick Marks every 10° along Zodiac Inner Rim */}
          {Array.from({ length: 36 }).map((_, i) => {
            const lon = i * 10;
            const inner = polarToXY(cx, cy, rZodiacInner - (i % 3 === 0 ? 7 : 4), lon);
            const outer = polarToXY(cx, cy, rZodiacInner, lon);
            return (
              <line
                key={`tick-${lon}`}
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={strokeSubtle}
                strokeWidth={i % 3 === 0 ? '1.2' : '0.8'}
              />
            );
          })}

          {/* Aspect Geometry Chords */}
          {observatory?.aspects.map((asp) => {
            if (!showGenesis && asp.target === 'genesis') return null;
            const lonA = transitVisualMap.get(asp.planetA);
            const lonB =
              asp.target === 'genesis'
                ? genesisVisualMap.get(asp.planetB)
                : transitVisualMap.get(asp.planetB);
            if (lonA === undefined || lonB === undefined) return null;

            const isHighlighted =
              !selectedPlanet ||
              asp.planetA === selectedPlanet ||
              asp.planetB === selectedPlanet;

            const ptA = polarToXY(cx, cy, rTransitRing - 14, lonA);
            const ptB = polarToXY(
              cx,
              cy,
              asp.target === 'genesis' ? rGenesisRing : rTransitRing - 14,
              lonB
            );

            const color =
              asp.polarity === 'harmonic'
                ? '#10B981'
                : asp.polarity === 'tense'
                ? '#EF4444'
                : '#F59E0B';

            return (
              <line
                key={asp.id}
                x1={ptA.x}
                y1={ptA.y}
                x2={ptB.x}
                y2={ptB.y}
                stroke={color}
                strokeWidth={isHighlighted ? '1.4' : '0.7'}
                strokeOpacity={isHighlighted ? 0.65 : 0.14}
                strokeDasharray={asp.target === 'genesis' ? '4 3' : undefined}
              />
            );
          })}

          {/* Optional Bitcoin Genesis Natal Markers (2009-01-03) */}
          {showGenesis &&
            ['sun', 'moon', 'jupiter', 'saturn', 'pluto'].map((pid) => {
              const id = pid as PlanetId;
              const nat = genesisLookup.get(id);
              const vLon = genesisVisualMap.get(id);
              if (!nat || vLon === undefined) return null;
              const pos = polarToXY(cx, cy, rGenesisRing, vLon);
              const meta = PLANET_META[id];

              return (
                <g key={`genesis-${id}`}>
                  <rect
                    x={pos.x - 8}
                    y={pos.y - 8}
                    width="16"
                    height="16"
                    rx="3"
                    transform={`rotate(45 ${pos.x} ${pos.y})`}
                    fill={hubBg}
                    stroke="#F59E0B"
                    strokeOpacity="0.8"
                    strokeWidth="1.2"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 4}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#F59E0B"
                    fontWeight="700"
                  >
                    {meta.glyph}
                  </text>
                </g>
              );
            })}

          {/* Live Transit Planet Nodes */}
          {observatory?.planets.map((planet) => {
            const vLon = transitVisualMap.get(planet.id) ?? planet.longitude;
            const pos = polarToXY(cx, cy, rTransitRing, vLon);
            const exactPos = polarToXY(cx, cy, rZodiacInner - 2, planet.longitude);
            const meta = PLANET_META[planet.id];
            const isSelected = selectedPlanet === planet.id;

            return (
              <g
                key={planet.id}
                onClick={() => onSelectPlanet(isSelected ? null : planet.id)}
                className="cursor-pointer"
              >
                {/* Exact ecliptic degree pointer tick */}
                <line
                  x1={pos.x}
                  y1={pos.y}
                  x2={exactPos.x}
                  y2={exactPos.y}
                  stroke={meta.color}
                  strokeOpacity={isSelected ? '0.9' : '0.45'}
                  strokeWidth="1"
                />

                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={isSelected ? 17 : 14}
                  fill={hubBg}
                  stroke={meta.color}
                  strokeWidth={isSelected ? '2.2' : '1.5'}
                />
                <text
                  x={pos.x}
                  y={pos.y + 4.5}
                  textAnchor="middle"
                  fontSize="13.5"
                  fill={meta.color}
                  fontWeight="700"
                >
                  {meta.glyph}
                </text>

                {planet.retrograde && (
                  <text
                    x={pos.x + 12}
                    y={pos.y - 9}
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="700"
                    fill="#F43F5E"
                  >
                    R
                  </text>
                )}
              </g>
            );
          })}

          {/* Central Observatory Hub */}
          <circle cx={cx} cy={cy} r={rInnerHub} fill={hubBg} stroke={strokeSubtle} strokeWidth="1.2" />

          {selectedPos ? (
            <g>
              <text
                x={cx}
                y={cy - 18}
                textAnchor="middle"
                fontSize="20"
                fill={PLANET_META[selectedPos.id].color}
              >
                {PLANET_META[selectedPos.id].glyph}
              </text>
              <text
                x={cx}
                y={cy + 3}
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill={labelColor}
              >
                {PLANET_META[selectedPos.id].short} · {selectedPos.degreeInSign.toFixed(1)}°
              </text>
              <text
                x={cx}
                y={cy + 20}
                textAnchor="middle"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={selectedPos.retrograde ? '#F43F5E' : mutedText}
              >
                {selectedPos.retrograde ? 'Rx' : `${selectedPos.speedDegPerDay.toFixed(2)}°/d`}
              </text>
            </g>
          ) : (
            <g>
              <text
                x={cx}
                y={cy - 12}
                textAnchor="middle"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={mutedText}
              >
                LUNAR ILLUM
              </text>
              <text
                x={cx}
                y={cy + 10}
                textAnchor="middle"
                fontSize="18"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
                fill="#38BDF8"
              >
                {observatory ? `${observatory.moonIlluminationPct}%` : '—'}
              </text>
              <text
                x={cx}
                y={cy + 27}
                textAnchor="middle"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={mutedText}
              >
                {observatory ? `${observatory.moonPhaseAngle}°` : ''}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Selected Planet Telemetry Bar or Compact Legend */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
        {selectedPos ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {c.planets[selectedPos.id]}
            </span>
            <span>·</span>
            <span>{c.signs[selectedPos.sign]}</span>
            <span>·</span>
            <span className="font-mono tabular-nums">{selectedPos.degreeInSign.toFixed(2)}°</span>
            <span>·</span>
            <span className={selectedPos.retrograde ? 'text-rose-500 font-semibold' : 'text-emerald-500'}>
              {selectedPos.retrograde ? c.retrogradeTag : c.directTag}
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-500 inline-block" />
              <span>{c.polarityHarmonic}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-rose-500 inline-block" />
              <span>{c.polarityTense}</span>
            </span>
          </div>
        )}
        {observatory && (
          <span className="font-mono text-[11px] text-slate-500">
            {c.moonPhases[observatory.moonPhaseKey]}
          </span>
        )}
      </div>
    </div>
  );
};
