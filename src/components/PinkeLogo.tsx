import { cn } from "@/lib/utils";

export default function PinkeLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width="200"
      height="200"
      className={cn(className)}
    >
      <defs>
        <radialGradient
          id="bgGradient"
          cx="50%"
          cy="50%"
          r="50%"
          fx="50%"
          fy="50%"
        >
          <stop
            offset="0%"
            style={{ stopColor: "rgb(236, 72, 153)", stopOpacity: 0.2 }}
          />
          <stop
            offset="100%"
            style={{ stopColor: "rgb(168, 85, 247)", stopOpacity: 0 }}
          />
        </radialGradient>
        <linearGradient id="textGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" style={{ stopColor: "rgb(236, 72, 153)" }} />
          <stop offset="50%" style={{ stopColor: "rgb(168, 85, 247)" }} />
          <stop offset="100%" style={{ stopColor: "rgb(59, 130, 246)" }} />
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect
        width="200"
        height="200"
        fill="url(#bgGradient)"
        rx="20"
        ry="20"
      />
      <g transform="translate(100, 100)">
        <path
          d="M0 -50 L10 -20 L40 -30 L20 0 L30 30 L0 20 L-30 30 L-20 0 L-30 -30 L0 -20 Z"
          fill="url(#textGradient)"
          filter="url(#glow)"
          opacity="0.9"
        />
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0"
          to="360"
          dur="10s"
          repeatCount="indefinite"
        />
      </g>
    </svg>
  );
}
