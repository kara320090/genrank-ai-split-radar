"use client";

import { kelvinToCssRgb, type DeskLightEvaluation } from "@/lib/light";

interface Props {
  evaluation: DeskLightEvaluation;
  lampName: string;
}

export function DeskLampStage({ evaluation, lampName }: Props) {
  const { roomLux, lampLuxAtDesk, totalLux, contrastRatio, effectiveKelvin, heightCm, verdict, lamp } =
    evaluation;

  // Map room brightness (20..600 lx) into calm warm-paper vs dusk wall tones
  const darkness = Math.max(0, Math.min(1, 1 - Math.log10(Math.max(15, roomLux)) / Math.log10(650)));
  const wallBg =
    darkness > 0.72 ? "#211f1c" : darkness > 0.45 ? "#38342e" : darkness > 0.2 ? "#6e685d" : "#d8d1c2";
  const deskTop = darkness > 0.65 ? "#493e32" : "#b59d82";
  const deskEdge = darkness > 0.65 ? "#2e271f" : "#8f785f";
  const rulerInk = darkness > 0.35 ? "#e7e0d3" : "#3a352f";

  // Map height (30..60cm) to lamp head Y position
  const headY = 128 - ((heightCm - 30) / 30) * 62; // 30cm -> 128, 60cm -> 66
  const coneHalfW = Math.min(155, 68 + ((heightCm - 30) / 30) * 44 + (lamp.beamWidthCm - 55) * 0.45);
  const lampColor = kelvinToCssRgb(effectiveKelvin);
  const coneOpacity = Math.max(0.14, Math.min(0.46, lampLuxAtDesk / 1450));

  const pageFill =
    verdict === "dim" ? "#a6a198" : verdict === "glare" || verdict === "too-bright-sleep" ? "#fffef6" : "#f9f6ef";
  const textLineFill = verdict === "dim" ? "#5f5a52" : "#332e29";

  const statusColor =
    verdict === "pass" ? "#0f766e" : verdict === "glare" ? "#b45309" : "#b91c1c";

  const centerX = 240;
  const deskY = 186;

  return (
    <div className="dl-stage-wrap">
      <svg
        className="dl-stage-svg"
        viewBox="0 0 480 240"
        role="img"
        aria-label={`${lampName} 높이 ${heightCm}cm 조명 시뮬레이션: 예상 책상 ${totalLux}럭스, 대비 ${contrastRatio}대 1`}
      >
        {/* Room wall */}
        <rect x="0" y="0" width="480" height={deskY} fill={wallBg} />

        {/* Subtle wall grid ticks */}
        <line x1="0" y1="60" x2="480" y2="60" stroke={rulerInk} strokeOpacity="0.1" strokeWidth="1" />
        <line x1="0" y1="120" x2="480" y2="120" stroke={rulerInk} strokeOpacity="0.1" strokeWidth="1" />

        {/* Height ruler on left */}
        <line x1="42" y1={headY} x2="42" y2={deskY} stroke={rulerInk} strokeWidth="1.2" strokeDasharray="3 3" />
        <line x1="36" y1={headY} x2="48" y2={headY} stroke={rulerInk} strokeWidth="1.5" />
        <line x1="36" y1={deskY} x2="48" y2={deskY} stroke={rulerInk} strokeWidth="1.5" />
        <text
          x="52"
          y={(headY + deskY) / 2 + 4}
          fill={rulerInk}
          fontSize="12"
          fontWeight="700"
          fontFamily="Pretendard, sans-serif"
        >
          {heightCm} cm
        </text>

        {/* Room lux badge top-left */}
        <rect x="14" y="14" width="122" height="24" rx="5" fill="#fffdf8" fillOpacity="0.92" />
        <text
          x="23"
          y="30"
          fill="#1a1816"
          fontSize="11.5"
          fontWeight="700"
          fontFamily="Pretendard, sans-serif"
        >
          방 배경 {roomLux} lx
        </text>

        {/* Contrast pill top-right */}
        <rect x="330" y="14" width="136" height="24" rx="5" fill={statusColor} />
        <text
          x="398"
          y="30"
          textAnchor="middle"
          fill="#fffdf8"
          fontSize="11.5"
          fontWeight="700"
          fontFamily="Pretendard, sans-serif"
        >
          대비 {contrastRatio}:1 (한도 3:1)
        </text>

        {/* Flat layered architectural light cone (zero CSS gradient) */}
        <polygon
          points={`${centerX - 42},${headY + 10} ${centerX + 42},${headY + 10} ${centerX + coneHalfW},${deskY} ${centerX - coneHalfW},${deskY}`}
          fill={lampColor}
          fillOpacity={coneOpacity * 0.45}
        />
        <polygon
          points={`${centerX - 28},${headY + 10} ${centerX + 28},${headY + 10} ${centerX + coneHalfW * 0.62},${deskY} ${centerX - coneHalfW * 0.62},${deskY}`}
          fill={lampColor}
          fillOpacity={coneOpacity * 0.72}
        />

        {/* Desk lamp stand arm */}
        <path
          d={`M 380 ${deskY} L 380 ${headY + 16} Q 380 ${headY - 8} 352 ${headY - 8} L ${centerX + 34} ${headY - 8}`}
          fill="none"
          stroke="#1a1816"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d={`M 380 ${deskY} L 380 ${headY + 16} Q 380 ${headY - 8} 352 ${headY - 8} L ${centerX + 34} ${headY - 8}`}
          fill="none"
          stroke="#c9c0b0"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Base */}
        <rect x="352" y={deskY - 8} width="56" height="8" rx="3" fill="#1a1816" />
        {/* Head */}
        <rect x={centerX - 48} y={headY - 12} width="96" height="16" rx="6" fill="#1a1816" />
        {/* Emitter strip */}
        <rect x={centerX - 38} y={headY + 4} width="76" height="5" rx="2" fill={lampColor} />

        {/* Desk top */}
        <rect x="0" y={deskY} width="480" height="54" fill={deskTop} />
        <rect x="0" y={deskY} width="480" height="5" fill={deskEdge} />

        {/* Illuminated hotspot ellipse on desk */}
        <ellipse
          cx={centerX}
          cy={deskY + 12}
          rx={coneHalfW * 0.78}
          ry="10"
          fill={lampColor}
          fillOpacity={Math.min(0.65, coneOpacity + 0.12)}
        />

        {/* Open Korean reading book on desk */}
        <polygon points="154,218 238,200 238,228 154,232" fill={pageFill} stroke="#78716c" strokeWidth="1" />
        <polygon points="326,218 242,200 242,228 326,232" fill={pageFill} stroke="#78716c" strokeWidth="1" />
        <line x1="172" y1="216" x2="226" y2="207" stroke={textLineFill} strokeWidth="2" strokeOpacity="0.55" />
        <line x1="172" y1="222" x2="226" y2="214" stroke={textLineFill} strokeWidth="2" strokeOpacity="0.4" />
        <line x1="254" y1="207" x2="308" y2="216" stroke={textLineFill} strokeWidth="2" strokeOpacity="0.55" />
        <line x1="254" y1="214" x2="308" y2="222" stroke={textLineFill} strokeWidth="2" strokeOpacity="0.4" />

        {/* Desk glare indicator badge above desk edge */}
        {verdict === "glare" && (
          <g>
            <rect x="164" y="160" width="152" height="20" rx="4" fill="#b45309" />
            <text
              x="240"
              y="174"
              textAnchor="middle"
              fill="#fffdf8"
              fontSize="10.5"
              fontWeight="700"
              fontFamily="Pretendard, sans-serif"
            >
              주변이 어두워 눈부심 발생
            </text>
          </g>
        )}

        {/* Total lux label bottom-right */}
        <rect x="342" y="205" width="124" height="24" rx="5" fill="#1a1816" fillOpacity="0.88" />
        <text
          x="404"
          y="221"
          textAnchor="middle"
          fill="#fffdf8"
          fontSize="11.5"
          fontWeight="700"
          fontFamily="Pretendard, sans-serif"
        >
          책상 약 {totalLux} lx
        </text>
      </svg>
    </div>
  );
}
