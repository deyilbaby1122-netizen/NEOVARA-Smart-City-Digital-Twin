interface NeovaraLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function NeovaraLogo({
  size = 28,
  showWordmark = true,
  className = '',
}: NeovaraLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Outer architectural hexagon frame */}
        <path
          d="M20 3L34.72 11.5V28.5L20 37L5.28 28.5V11.5L20 3Z"
          stroke="#57D9FF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Connected urban skyline & neural N geometry */}
        <path
          d="M12.5 27.5V14.5L20 23.5V11.5"
          stroke="#F4F8FC"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20 23.5L27.5 14.5V27.5"
          stroke="#57D9FF"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Interconnected district nodes */}
        <circle cx="12.5" cy="14.5" r="2" fill="#A9EDFF" />
        <circle cx="20" cy="11.5" r="2.2" fill="#57D9FF" />
        <circle cx="27.5" cy="14.5" r="2" fill="#A9EDFF" />
        <line
          x1="12.5"
          y1="27.5"
          x2="27.5"
          y2="27.5"
          stroke="#57D9FF"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>

      {showWordmark && (
        <span className="font-display text-lg font-bold tracking-[0.12em] text-[#F4F8FC] whitespace-nowrap">
          NEOVARA
        </span>
      )}
    </div>
  );
}
