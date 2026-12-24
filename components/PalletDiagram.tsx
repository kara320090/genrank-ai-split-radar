"use client";

import type { ParkingEvaluation, TowerLimit } from "@/lib/tower";

type Props = {
  carName: string;
  limit: TowerLimit;
  evaluation: ParkingEvaluation;
};

export function PalletDiagram({ carName, limit, evaluation }: Props) {
  const { effective, margins } = evaluation;

  // Front view (Width x Height) scaled to fit viewport
  const fvW = 300;
  const fvH = 210;
  const maxW = Math.max(limit.width, effective.width) * 1.18;
  const maxH = Math.max(limit.height, effective.height) * 1.24;
  const scaleF = Math.min((fvW - 60) / maxW, (fvH - 58) / maxH);
  const floorY = fvH - 30;
  const cx = fvW / 2;

  const limW = limit.width * scaleF;
  const limH = limit.height * scaleF;
  const carW = effective.width * scaleF;
  const carH = effective.height * scaleF;

  const widthFail = margins.width < 0;
  const heightFail = margins.height < 0;
  const frontFail = widthFail || heightFail;

  // Side view (Length x Height)
  const svW = 340;
  const svH = 210;
  const maxL = Math.max(limit.length, effective.length) * 1.16;
  const scaleS = Math.min((svW - 56) / maxL, (svH - 64) / maxH);
  const floorYS = svH - 30;
  const cxS = svW / 2;

  const limL = limit.length * scaleS;
  const limHS = limit.height * scaleS;
  const carL = effective.length * scaleS;
  const carHS = effective.height * scaleS;

  const lengthFail = margins.length < 0;
  const weightFail = margins.weight < 0;
  const sideFail = lengthFail || heightFail;

  const weightRatio = Math.min(1.25, effective.weight / Math.max(1, limit.weight));
  const barPct = Math.min(100, (effective.weight / Math.max(1, limit.weight * 1.25)) * 100);
  const limitPct = (1 / 1.25) * 100;

  return (
    <div className="cad-wrap" aria-label={`${carName} 기계식 주차 팔레트 단면도`}>
      <div className="cad-grid">
        {/* Front elevation */}
        <figure className="cad-panel">
          <figcaption>
            <span>정면도 (전폭 × 전고)</span>
            <strong className={frontFail ? "bad" : "ok"}>
              {frontFail ? "간섭 발생" : "여유 확보"}
            </strong>
          </figcaption>
          <svg viewBox={`0 0 ${fvW} ${fvH}`} role="img" aria-label={`정면도: 차량 ${effective.width}x${effective.height}mm vs 한계 ${limit.width}x${limit.height}mm`}>
            {/* Subtle CAD grid */}
            <defs>
              <pattern id="cadgrid-f" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#dde1e4" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width={fvW} height={fvH} fill="url(#cadgrid-f)" />

            {/* Floor / pallet rail */}
            <line x1="14" y1={floorY} x2={fvW - 14} y2={floorY} stroke="#1f2937" strokeWidth="2.5" />

            {/* Pallet limit box */}
            <rect
              x={cx - limW / 2}
              y={floorY - limH}
              width={limW}
              height={limH}
              fill={frontFail ? "rgba(217,119,6,0.06)" : "rgba(15,118,110,0.07)"}
              stroke="#d97706"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x={cx}
              y={Math.min(floorY - limH, floorY - carH) - 9}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#b45309"
            >
              한계 {limit.width.toLocaleString()} × {limit.height.toLocaleString()}mm
            </text>

            {/* Car body silhouette */}
            <g>
              {/* Tires */}
              <rect x={cx - carW * 0.44} y={floorY - Math.max(8, carH * 0.16)} width={Math.max(8, carW * 0.16)} height={Math.max(8, carH * 0.16)} rx="2" fill="#182125" />
              <rect x={cx + carW * 0.28} y={floorY - Math.max(8, carH * 0.16)} width={Math.max(8, carW * 0.16)} height={Math.max(8, carH * 0.16)} rx="2" fill="#182125" />
              {/* Lower body */}
              <rect
                x={cx - carW / 2}
                y={floorY - carH * 0.56}
                width={carW}
                height={carH * 0.48}
                rx="4"
                fill={frontFail ? "rgba(185,28,28,0.22)" : "rgba(15,118,110,0.22)"}
                stroke={frontFail ? "#b91c1c" : "#0f766e"}
                strokeWidth="2"
              />
              {/* Cabin roof */}
              <path
                d={`M ${cx - carW * 0.42} ${floorY - carH * 0.56} L ${cx - carW * 0.30} ${floorY - carH} L ${cx + carW * 0.30} ${floorY - carH} L ${cx + carW * 0.42} ${floorY - carH * 0.56} Z`}
                fill={heightFail ? "rgba(185,28,28,0.34)" : "rgba(15,118,110,0.30)"}
                stroke={heightFail ? "#b91c1c" : "#0f766e"}
                strokeWidth="2"
              />
              {/* Windshield highlight */}
              <path
                d={`M ${cx - carW * 0.34} ${floorY - carH * 0.60} L ${cx - carW * 0.25} ${floorY - carH * 0.90} L ${cx + carW * 0.25} ${floorY - carH * 0.90} L ${cx + carW * 0.34} ${floorY - carH * 0.60} Z`}
                fill="rgba(255,255,255,0.65)"
              />
            </g>

            {/* Overflow hazard strip for height */}
            {heightFail && (
              <rect
                x={cx - carW * 0.36}
                y={floorY - carH - 2}
                width={carW * 0.72}
                height={Math.max(4, carH - limH + 2)}
                fill="rgba(185,28,28,0.45)"
                stroke="#991b1b"
                strokeWidth="1"
              />
            )}

            {/* Bottom dimension label */}
            <text
              x={cx}
              y={fvH - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={widthFail ? "#b91c1c" : "#0f766e"}
            >
              전폭 {effective.width.toLocaleString()}mm (
              {widthFail ? `+${Math.abs(margins.width)}mm 초과` : `여유 ${margins.width}mm`})
            </text>
          </svg>
        </figure>

        {/* Side elevation */}
        <figure className="cad-panel">
          <figcaption>
            <span>측면도 (전장 × 전고)</span>
            <strong className={sideFail ? "bad" : "ok"}>
              {lengthFail
                ? `전장 +${Math.abs(margins.length)}mm 초과`
                : heightFail
                ? `전고 +${Math.abs(margins.height)}mm 초과`
                : `여유 ${Math.min(margins.length, margins.height)}mm`}
            </strong>
          </figcaption>
          <svg viewBox={`0 0 ${svW} ${svH}`} role="img" aria-label={`측면도: 차량 전장 ${effective.length}mm vs 한계 ${limit.length}mm`}>
            <defs>
              <pattern id="cadgrid-s" width="16" height="16" patternUnits="userSpaceOnUse">
                <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#dde1e4" strokeWidth="0.6" />
              </pattern>
            </defs>
            <rect width={svW} height={svH} fill="url(#cadgrid-s)" />
            <line x1="14" y1={floorYS} x2={svW - 14} y2={floorYS} stroke="#1f2937" strokeWidth="2.5" />

            {/* Limit box */}
            <rect
              x={cxS - limL / 2}
              y={floorYS - limHS}
              width={limL}
              height={limHS}
              fill={sideFail ? "rgba(217,119,6,0.06)" : "rgba(15,118,110,0.07)"}
              stroke="#d97706"
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <text
              x={cxS}
              y={Math.min(floorYS - limHS, floorYS - carHS) - 9}
              textAnchor="middle"
              fontSize="10"
              fontWeight="700"
              fill="#b45309"
            >
              한계 길이 {limit.length.toLocaleString()}mm · 높이 {limit.height.toLocaleString()}mm
            </text>

            {/* Car side silhouette */}
            <g>
              <rect
                x={cxS - carL / 2}
                y={floorYS - carHS * 0.52}
                width={carL}
                height={carHS * 0.42}
                rx="6"
                fill={sideFail ? "rgba(185,28,28,0.22)" : "rgba(15,118,110,0.22)"}
                stroke={sideFail ? "#b91c1c" : "#0f766e"}
                strokeWidth="2"
              />
              <path
                d={`M ${cxS - carL * 0.36} ${floorYS - carHS * 0.52} L ${cxS - carL * 0.22} ${floorYS - carHS} L ${cxS + carL * 0.24} ${floorYS - carHS} L ${cxS + carL * 0.36} ${floorYS - carHS * 0.52} Z`}
                fill={heightFail ? "rgba(185,28,28,0.34)" : "rgba(15,118,110,0.30)"}
                stroke={heightFail ? "#b91c1c" : "#0f766e"}
                strokeWidth="2"
              />
              {/* Side windows */}
              <path
                d={`M ${cxS - carL * 0.29} ${floorYS - carHS * 0.57} L ${cxS - carL * 0.18} ${floorYS - carHS * 0.89} L ${cxS + carL * 0.20} ${floorYS - carHS * 0.89} L ${cxS + carL * 0.30} ${floorYS - carHS * 0.57} Z`}
                fill="rgba(255,255,255,0.65)"
              />
              {/* Wheels */}
              <circle cx={cxS - carL * 0.30} cy={floorYS - carHS * 0.14} r={Math.max(6, carHS * 0.14)} fill="#182125" />
              <circle cx={cxS + carL * 0.30} cy={floorYS - carHS * 0.14} r={Math.max(6, carHS * 0.14)} fill="#182125" />
            </g>

            {/* Bottom dimension label */}
            <text
              x={cxS}
              y={svH - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={lengthFail ? "#b91c1c" : "#0f766e"}
            >
              전장 {effective.length.toLocaleString()}mm (
              {lengthFail ? `+${Math.abs(margins.length)}mm 초과` : `여유 ${margins.length}mm`})
            </text>
          </svg>
        </figure>
      </div>

      {/* Weight / Load Capacity Gauge */}
      <div className="load-gauge">
        <div className="load-head">
          <span>
            공차중량 하중 계기판{" "}
            <strong className={weightFail ? "bad" : "ok"}>
              {effective.weight.toLocaleString()}kg / 한계 {limit.weight.toLocaleString()}kg
            </strong>
          </span>
          <span className={weightFail ? "load-pill bad" : "load-pill ok"}>
            {weightFail
              ? `하중 +${Math.abs(margins.weight).toLocaleString()}kg 초과`
              : `하중 여유 ${margins.weight.toLocaleString()}kg`}
          </span>
        </div>
        <div className="load-track" role="meter" aria-valuenow={effective.weight} aria-valuemin={0} aria-valuemax={limit.weight}>
          <div
            className={weightFail ? "load-fill bad" : "load-fill ok"}
            style={{ width: `${barPct}%` }}
            data-ratio={weightRatio.toFixed(2)}
          />
          <div className="load-limit-line" style={{ left: `${limitPct}%` }} title={`한계 ${limit.weight}kg`} />
        </div>
      </div>
    </div>
  );
}
