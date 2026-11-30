import { MAP_SHAPES, ULLEUNG_INSET } from '../data/mapPaths';
import { REGION_BY_ID } from '../data/regions';
import type { GameState } from '../sim/types';
import { cx } from './ui';

export function KoreaMap({
  game,
  selectedId,
  onSelect,
  compact,
}: {
  game: GameState;
  selectedId: string | null;
  onSelect: (id: string) => void;
  compact?: boolean;
}) {
  const parties = game.parties;
  const byId = Object.fromEntries(MAP_SHAPES.map((s) => [s.id, s]));

  return (
    <div className="relative h-full w-full">
      <svg viewBox="170 8 452 792" className="h-full w-full select-none" role="img" aria-label="대한민국 14개 권역 지도">
        <defs>
          <radialGradient id="mapGlow" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#070D18" stopOpacity="0" />
          </radialGradient>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="mapShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000" floodOpacity="0.45" />
          </filter>
        </defs>

        <rect x="0" y="0" width="620" height="800" fill="url(#mapGlow)" />

        {/* 울릉·독도 인셋 */}
        <g pointerEvents="none">
          <rect
            x={ULLEUNG_INSET.x}
            y={ULLEUNG_INSET.y}
            width={ULLEUNG_INSET.w}
            height={ULLEUNG_INSET.h}
            rx="12"
            fill="#0B1A2E"
            stroke="#38BDF855"
            strokeDasharray="5 5"
          />
          <text x={ULLEUNG_INSET.x + 10} y={ULLEUNG_INSET.y + 17} fontSize="11" fill="#7DD3FC">
            울릉·독도
          </text>
        </g>

        {/* 경계 이음새 제거용 밑칠 — 인접 권역 사이 틈을 같은 색 외곽선으로 덮는다 */}
        <g pointerEvents="none">
          {MAP_SHAPES.map((shape) => {
            const region = game.regions.find((r) => r.id === shape.id);
            const color = parties.find((p) => p.id === region?.mayor.partyId)?.color ?? '#6B7280';
            return <path key={`seam-${shape.id}`} d={shape.path} fill={color} stroke={color} strokeWidth={2.4} strokeLinejoin="round" opacity={0.55} />;
          })}
        </g>

        {MAP_SHAPES.map((shape) => {
          const region = game.regions.find((r) => r.id === shape.id);
          if (!region) return null;
          const def = REGION_BY_ID[shape.id];
          const mayorParty = parties.find((p) => p.id === region.mayor.partyId);
          const color = mayorParty?.color ?? '#6B7280';
          const isSelected = selectedId === shape.id;
          const isPlayer = region.isPlayer || game.player.regionId === shape.id;
          const leadShare = region.support[region.mayor.partyId] ?? 0;
          return (
            <g key={shape.id} className="cursor-pointer" onClick={() => onSelect(shape.id)}>
              <path
                d={shape.path}
                fill={color}
                fillOpacity={isSelected ? 0.95 : isPlayer ? 0.82 : 0.58 + Math.min(0.2, leadShare / 300)}
                stroke={isSelected ? '#FDE68A' : isPlayer ? '#FCD34D' : '#0B1220'}
                strokeWidth={isSelected ? 3.4 : isPlayer ? 2.6 : 1}
                strokeLinejoin="round"
                filter={isSelected ? 'url(#softGlow)' : 'url(#mapShadow)'}
                className="transition-all duration-200 hover:brightness-125"
                tabIndex={0}
                role="button"
                aria-label={`${def?.name ?? shape.id} 선택`}
              />
              {shape.small ? (
                <g pointerEvents="none">
                  <line
                    x1={shape.anchorX ?? shape.labelX}
                    y1={shape.anchorY ?? shape.labelY}
                    x2={shape.labelX}
                    y2={shape.labelY}
                    stroke="#F8FAFC"
                    strokeOpacity={0.45}
                    strokeWidth={1}
                    strokeDasharray="2 2"
                  />
                  <circle cx={shape.anchorX ?? shape.labelX} cy={shape.anchorY ?? shape.labelY} r={2.4} fill={color} stroke="#0B1220" strokeWidth={1} />
                  <rect
                    x={shape.labelX - ((def?.short.length ?? 2) * 7 + 10)}
                    y={shape.labelY - 11}
                    width={(def?.short.length ?? 2) * 14 + 20}
                    height={22}
                    rx={11}
                    fill="#0B1220"
                    fillOpacity={0.88}
                    stroke={isSelected ? '#FDE68A' : color}
                    strokeOpacity={0.8}
                    strokeWidth={1}
                  />
                  <text x={shape.labelX} y={shape.labelY + 5} textAnchor="middle" fontSize={14} fontWeight={800} fill="#F8FAFC">
                    {def?.short ?? shape.id}
                  </text>
                </g>
              ) : (
                <text
                  x={shape.labelX}
                  y={shape.labelY}
                  textAnchor="middle"
                  fontSize={shape.labelSize ?? 19}
                  fontWeight={isSelected || isPlayer ? 800 : 600}
                  fill="#F8FAFC"
                  pointerEvents="none"
                  style={{ paintOrder: 'stroke', stroke: '#0B1220AA', strokeWidth: 3 }}
                >
                  {def?.short ?? shape.id}
                </text>
              )}
              {!shape.small && (
                <text
                  x={shape.labelX}
                  y={shape.labelY + 18}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#E2E8F0"
                  opacity="0.8"
                  pointerEvents="none"
                  style={{ paintOrder: 'stroke', stroke: '#0B1220AA', strokeWidth: 2.5 }}
                >
                  {region.pop >= 1 ? `${region.pop.toFixed(0)}만` : `${region.pop.toFixed(1)}만`}
                </text>
              )}
            </g>
          );
        })}

        {/* 내 도시 표식 */}
        {(() => {
          const shape = byId[game.player.regionId];
          if (!shape) return null;
          const px = shape.small ? shape.anchorX ?? shape.labelX : shape.labelX;
          const py = shape.small ? shape.anchorY ?? shape.labelY : shape.labelY + 30;
          return (
            <g pointerEvents="none">
              <circle cx={px} cy={py} r="5" fill="#FCD34D">
                <animate attributeName="r" values="4;7;4" dur="1.8s" repeatCount="indefinite" />
              </circle>
            </g>
          );
        })()}

        {!compact && (
          <text x="180" y="780" fontSize="12" fill="#64748B">
            색상 = 시장 정당 · 노란 테두리 = 내 도시
          </text>
        )}
      </svg>
    </div>
  );
}

export function PartyLegend({ game, className }: { game: GameState; className?: string }) {
  return (
    <div className={cx('flex flex-wrap items-center gap-2 text-[10px] text-slate-400', className)}>
      {game.parties.map((p) => (
        <span key={p.id} className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full" style={{ background: p.color }} />
          {p.short} {p.support.toFixed(1)}%
        </span>
      ))}
    </div>
  );
}
