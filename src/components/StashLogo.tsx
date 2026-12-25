import type { SVGProps } from "react";

export function StashLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={32}
      height={32}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      {...props}
    >
      <defs>
        <linearGradient
          id="stash-bg"
          x1="0"
          y1="0"
          x2="64"
          y2="64"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#13201E" />
          <stop offset="100%" stopColor="#0A0E0D" />
        </linearGradient>
        <linearGradient
          id="stash-s"
          x1="43"
          y1="14"
          x2="21"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#7EF4E4" />
          <stop offset="48%" stopColor="#2AC0B2" />
          <stop offset="100%" stopColor="#0D6C6C" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="14" fill="url(#stash-bg)" />
      <path
        d="M42 19.875C40.375 16 36.25 15.25 31.5 15.25C24.875 15.25 21.625 18.5 21.625 23C21.625 27.75 26.125 29.875 32 31.75C38 33.625 42.375 35.875 42.375 40.875C42.375 45.875 38.75 48.75 32.375 48.75C27.25 48.75 23.25 47.625 21.625 43.875"
        stroke="url(#stash-s)"
        strokeWidth="7.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
