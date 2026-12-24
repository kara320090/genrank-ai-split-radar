"use client";

import {
  AUDIOGRAM_FREQUENCIES,
  HEARING_MODES,
  SPEECH_CONSONANTS,
  getThresholdCurve,
  type HearingLossLevel,
  type HearingMode,
} from "@/lib/hearing";

type Props = {
  mode: HearingMode;
  loss: HearingLossLevel;
};

const W = 680;
const H = 230;
const PAD_L = 48;
const PAD_R = 24;
const PAD_T = 22;
const PAD_B = 34;

function freqToX(freq: number): number {
  const minLog = Math.log2(250);
  const maxLog = Math.log2(8000);
  const t = (Math.log2(freq) - minLog) / (maxLog - minLog);
  return PAD_L + t * (W - PAD_L - PAD_R);
}

function dbToY(db: number): number {
  const clamped = Math.max(0, Math.min(100, db));
  return PAD_T + (clamped / 100) * (H - PAD_T - PAD_B);
}

function buildPath(dbs: number[]): string {
  return AUDIOGRAM_FREQUENCIES.map((f, i) => {
    const x = freqToX(f).toFixed(1);
    const y = dbToY(dbs[i]).toFixed(1);
    return `${i === 0 ? "M" : "L"}${x},${y}`;
  }).join(" ");
}

const MODE_COLOR: Record<HearingMode, string> = {
  normal: "#1c1917",
  presbycusis: "#c2410c",
  amplifier: "#b91c1c",
  fitted: "#0f766e",
};

export function AudiogramCanvas({ mode, loss }: Props) {
  const normalCurve = getThresholdCurve("normal", loss);
  const activeCurve = getThresholdCurve(mode, loss);
  const modeMeta = HEARING_MODES.find((m) => m.id === mode)!;
  const color = MODE_COLOR[mode];

  return (
    <div className="hl-audiogram">
      <div className="hl-audiogram-head">
        <span>
          <strong>청력도 (Audiogram)</strong> · {modeMeta.label}
        </span>
        <span>아래로 내려갈수록 잘 안 들리는 구간 (특히 오른쪽 2~8kHz 자음 영역)</span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${modeMeta.label} ${loss} 청력도 그래프`}
      >
        {/* Horizontal dB grid */}
        {[0, 20, 40, 60, 80, 100].map((db) => {
          const y = dbToY(db);
          return (
            <g key={db}>
              <line
                x1={PAD_L}
                y1={y}
                x2={W - PAD_R}
                y2={y}
                stroke="#e4ddd1"
                strokeWidth={db === 0 ? 1.4 : 1}
              />
              <text
                x={PAD_L - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#57534e"
              >
                {db}dB
              </text>
            </g>
          );
        })}

        {/* Vertical frequency grid */}
        {AUDIOGRAM_FREQUENCIES.map((freq) => {
          const x = freqToX(freq);
          return (
            <g key={freq}>
              <line
                x1={x}
                y1={PAD_T}
                x2={x}
                y2={H - PAD_B}
                stroke="#ece6db"
                strokeWidth="1"
              />
              <text
                x={x}
                y={H - 12}
                textAnchor="middle"
                fontSize="11"
                fill="#57534e"
              >
                {freq >= 1000 ? `${freq / 1000}kHz` : `${freq}Hz`}
              </text>
            </g>
          );
        })}

        {/* Korean speech banana soft zone */}
        <path
          d={`M${freqToX(250)},${dbToY(32)} Q${freqToX(1000)},${dbToY(20)} ${freqToX(6000)},${dbToY(20)} L${freqToX(6000)},${dbToY(46)} Q${freqToX(1500)},${dbToY(58)} ${freqToX(250)},${dbToY(52)} Z`}
          fill="#0f766e"
          fillOpacity="0.08"
          stroke="#0f766e"
          strokeOpacity="0.22"
          strokeDasharray="4 3"
        />

        {/* Korean consonant markers */}
        {SPEECH_CONSONANTS.map((c) => {
          const cx = freqToX(c.freq);
          const cy = dbToY(c.db);
          const lost =
            mode === "presbycusis" || mode === "amplifier"
              ? c.freq >= 2000
              : false;
          return (
            <text
              key={c.label}
              x={cx}
              y={cy}
              textAnchor="middle"
              fontSize="12"
              fontWeight="700"
              fill={lost ? "#c2410c" : "#0f766e"}
            >
              {c.label}
            </text>
          );
        })}

        {/* Normal reference line */}
        {mode !== "normal" && (
          <path
            d={buildPath(normalCurve)}
            fill="none"
            stroke="#a8a29e"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}

        {/* Active curve */}
        <path
          d={buildPath(activeCurve)}
          fill="none"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data dots */}
        {AUDIOGRAM_FREQUENCIES.map((f, i) => {
          const x = freqToX(f);
          const y = dbToY(activeCurve[i]);
          return (
            <circle
              key={f}
              cx={x}
              cy={y}
              r="5"
              fill="#fffdf9"
              stroke={color}
              strokeWidth="2.5"
            />
          );
        })}
      </svg>
    </div>
  );
}
