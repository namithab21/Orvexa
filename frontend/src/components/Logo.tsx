import React from 'react';

export const OrvexaLogo: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-label="Orvexa Shield Logo"
    className="shrink-0"
  >
    <path
      d="M20 3L6 9.2V19.6C6 28.4 11.98 36.12 20 38.4C28.02 36.12 34 28.4 34 19.6V9.2L20 3Z"
      fill="#10B981"
      fillOpacity="0.12"
      stroke="#10B981"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M13 20.5V19.5M16.5 23.5V16.5M20 26V14M23.5 23.5V16.5M27 20.5V19.5"
      stroke="#10B981"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);
