import { BUILDINGS, DISTRICTS, ROAD_SEGMENTS } from '../../data/cityData';
import { useCityStore } from '../../store/useCityStore';

export function WebGLFallback() {
  const {
    selectedDistrictId,
    selectDistrict,
    selectedBuildingId,
    selectBuilding,
    demoAlertActive,
  } = useCityStore();

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#070B12] bg-urban-grid flex items-center justify-center p-6">
      <div className="max-w-3xl w-full rounded-xl border border-[#57D9FF]/20 bg-[#0B1421]/95 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-mono-tabular text-[#57D9FF]">2D Spatial Schematic Fallback</p>
            <h2 className="font-display text-xl font-semibold text-[#F4F8FC]">
              NEOVARA Interactive Urban Blueprint
            </h2>
          </div>
          <span className="text-xs text-[#8795A7]">
            WebGL unavailable on this device · Interactive schematic active
          </span>
        </div>

        <div className="mt-4">
          <svg viewBox="-65 -50 130 100" className="w-full h-[360px] rounded-lg bg-[#070B12] border border-white/10">
            {/* Canal */}
            <rect x="-65" y="14.2" width="130" height="3.6" fill="#0B2A42" />
            {/* Roads */}
            {ROAD_SEGMENTS.map((r) => (
              <line
                key={r.id}
                x1={r.waypoints[0][0]}
                y1={r.waypoints[0][1]}
                x2={r.waypoints[1][0]}
                y2={r.waypoints[1][1]}
                stroke="#1F3044"
                strokeWidth="2"
              />
            ))}
            {/* Districts */}
            {DISTRICTS.map((d) => {
              const active = selectedDistrictId === d.id;
              return (
                <g
                  key={d.id}
                  className="cursor-pointer"
                  onClick={() => selectDistrict(active ? null : d.id)}
                >
                  <circle
                    cx={d.center[0]}
                    cy={d.center[2]}
                    r={d.radius}
                    fill={active ? 'rgba(87, 217, 255, 0.14)' : 'rgba(23, 35, 49, 0.45)'}
                    stroke={d.accentColor}
                    strokeOpacity={active ? 0.95 : 0.35}
                    strokeWidth={active ? 0.8 : 0.4}
                  />
                  <text
                    x={d.center[0]}
                    y={d.center[2] - d.radius + 3.8}
                    textAnchor="middle"
                    fill="#F4F8FC"
                    fontSize="2.7"
                    fontWeight="600"
                  >
                    {d.name}
                  </text>
                </g>
              );
            })}
            {/* Buildings */}
            {BUILDINGS.map((b) => {
              const isSel = selectedBuildingId === b.id;
              return (
                <rect
                  key={b.id}
                  x={b.position[0] - b.width / 2}
                  y={b.position[1] - b.depth / 2}
                  width={b.width}
                  height={b.depth}
                  rx="0.6"
                  fill={isSel ? '#57D9FF' : '#26415E'}
                  stroke="#A9EDFF"
                  strokeWidth={isSel ? 0.6 : 0.2}
                  className="cursor-pointer"
                  onClick={() => selectBuilding(b.id)}
                />
              );
            })}
            {demoAlertActive && (
              <circle cx="20" cy="14" r="4.5" fill="none" stroke="#FF5B67" strokeWidth="0.9" />
            )}
          </svg>
        </div>
      </div>
    </div>
  );
}
