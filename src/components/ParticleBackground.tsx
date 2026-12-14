import React from 'react';

export const ParticleBackground: React.FC = () => (
  <svg
    aria-hidden="true"
    className="butterfly-network-backdrop pointer-events-none fixed inset-0 z-0 h-full w-full opacity-[0.16] max-md:opacity-[0.08]"
    viewBox="0 0 1600 900"
    preserveAspectRatio="xMidYMin slice"
    fill="none"
  >
    <defs>
      <linearGradient id="network-route" x1="185" y1="110" x2="1350" y2="800" gradientUnits="userSpaceOnUse">
        <stop stopColor="#A78BFA" stopOpacity=".5" />
        <stop offset=".52" stopColor="#8B5CF6" stopOpacity=".15" />
        <stop offset="1" stopColor="#38BDF8" stopOpacity=".42" />
      </linearGradient>
      <radialGradient id="network-halo">
        <stop stopColor="#8B5CF6" stopOpacity=".14" />
        <stop offset="1" stopColor="#8B5CF6" stopOpacity="0" />
      </radialGradient>
    </defs>

    <circle cx="1270" cy="210" r="290" fill="url(#network-halo)" />
    <circle cx="270" cy="720" r="270" fill="url(#network-halo)" />

    <g stroke="url(#network-route)" strokeWidth="1">
      <path d="M-70 170C150 145 185 345 400 320S620 145 790 250 985 500 1160 430 1400 275 1670 340" />
      <path d="M-70 625C150 650 235 480 405 520S650 730 835 620 1035 370 1210 435 1440 650 1670 570" />
      <path d="M220-80C280 100 450 140 430 320S330 555 485 720 710 850 760 990" />
      <path d="M1320-80C1220 110 1335 250 1180 385S1000 565 1120 715 1330 825 1360 990" />
      <path d="M790-80C710 110 890 205 800 355S650 570 820 700 970 860 910 990" />
    </g>

    <g className="signal-path" stroke="#C4B5FD" strokeOpacity=".75" strokeWidth="1.5">
      <path d="M-70 170C150 145 185 345 400 320S620 145 790 250 985 500 1160 430 1400 275 1670 340" />
      <path d="M-70 625C150 650 235 480 405 520S650 730 835 620 1035 370 1210 435 1440 650 1670 570" />
      <path d="M220-80C280 100 450 140 430 320S330 555 485 720 710 850 760 990" />
    </g>

    <g fill="#C4B5FD">
      <circle className="signal-node" cx="400" cy="320" r="2.5" />
      <circle className="signal-node" cx="790" cy="250" r="3" style={{ animationDelay: '-1.5s' }} />
      <circle className="signal-node" cx="1160" cy="430" r="2.5" style={{ animationDelay: '-3s' }} />
      <circle className="signal-node" cx="405" cy="520" r="2.5" style={{ animationDelay: '-2s' }} />
      <circle className="signal-node" cx="835" cy="620" r="3" style={{ animationDelay: '-4s' }} />
      <circle className="signal-node" cx="1210" cy="435" r="2.5" style={{ animationDelay: '-2.5s' }} />
      <circle className="signal-node" cx="430" cy="320" r="2" style={{ animationDelay: '-3.5s' }} />
      <circle className="signal-node" cx="1180" cy="385" r="2" style={{ animationDelay: '-1s' }} />
    </g>
  </svg>
);
