/** Original generative Astra OS artwork, stored as plain SVG text in the virtual filesystem. */

function wrap(width: number, height: number, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${body}</svg>`;
}

function starField(count: number, seed = 7): string {
  let state = seed;
  const rand = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const x = (rand() * 1200).toFixed(1);
    const y = (rand() * 380).toFixed(1);
    const r = (0.6 + rand() * 1.5).toFixed(2);
    const o = (0.25 + rand() * 0.65).toFixed(2);
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#f4f0ff" opacity="${o}"/>`;
  }
  return out;
}

const DUSK_RIDGE = wrap(
  1200,
  750,
  `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0a0c16"/><stop offset=".42" stop-color="#1d1a33"/>
      <stop offset=".68" stop-color="#54374d"/><stop offset=".86" stop-color="#c37a83"/>
      <stop offset="1" stop-color="#f3b39c"/>
    </linearGradient>
    <radialGradient id="sunGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe6d0" stop-opacity=".95"/>
      <stop offset=".35" stop-color="#f9a68f" stop-opacity=".5"/>
      <stop offset="1" stop-color="#f9a68f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)"/>
  ${starField(75, 11)}
  <circle cx="790" cy="560" r="250" fill="url(#sunGlow)"/>
  <circle cx="790" cy="560" r="54" fill="#ffe3cd"/>
  <path d="M0 540 C140 500 240 520 360 548 C470 574 560 540 700 555 C860 572 980 520 1200 548 L1200 750 L0 750 Z" fill="#352740"/>
  <path d="M0 600 C120 560 260 590 420 612 C580 634 700 590 860 610 C1010 628 1100 600 1200 612 L1200 750 L0 750 Z" fill="#221a2e"/>
  <path d="M0 660 C180 620 330 660 520 680 C700 700 900 650 1200 676 L1200 750 L0 750 Z" fill="#120f1b"/>
  <g fill="#08070d">
    <rect x="922" y="536" width="12" height="150" rx="5"/>
    <path d="M928 610 C900 590 868 568 840 540 C884 554 910 574 928 592 Z"/>
    <path d="M928 584 C958 560 990 532 1022 502 C996 546 962 572 930 592 Z"/>
    <path d="M928 562 C910 532 896 500 890 462 C908 494 922 520 930 548 Z"/>
    <path d="M928 548 C948 512 970 478 1000 450 C980 494 954 526 930 556 Z"/>
    <ellipse cx="880" cy="520" rx="72" ry="42"/>
    <ellipse cx="986" cy="486" rx="82" ry="48"/>
    <ellipse cx="930" cy="450" rx="74" ry="52"/>
    <ellipse cx="916" cy="512" rx="104" ry="48"/>
  </g>
  <path d="M0 706 C210 676 380 714 590 724 C800 734 980 700 1200 716 L1200 750 L0 750 Z" fill="#08070d"/>
  <g stroke="#0a0910" stroke-width="3" stroke-linecap="round" opacity=".85">
    <path d="M70 750 C74 710 80 692 94 672"/><path d="M118 750 C120 720 130 700 146 688"/>
    <path d="M310 750 C306 712 314 690 330 674"/><path d="M610 750 C606 722 612 702 626 690"/>
    <path d="M1090 750 C1094 716 1104 694 1122 680"/><path d="M1150 750 C1150 724 1160 704 1178 692"/>
  </g>`,
);

const POLAR_STUDY = wrap(
  1200,
  750,
  `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#050c12"/><stop offset=".5" stop-color="#0b2130"/>
      <stop offset=".8" stop-color="#164654"/><stop offset="1" stop-color="#3b8f96"/>
    </linearGradient>
    <linearGradient id="veil" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7ef7dd" stop-opacity="0"/><stop offset=".45" stop-color="#7ef7dd" stop-opacity=".48"/>
      <stop offset="1" stop-color="#a89bce" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1c5a66"/><stop offset="1" stop-color="#071820"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)"/>
  ${starField(95, 23)}
  <path d="M-40 260 C180 140 340 300 560 210 C760 128 920 260 1240 120 L1240 220 C940 320 760 220 560 292 C340 370 180 240 -40 350 Z" fill="url(#veil)"/>
  <path d="M-40 170 C200 260 400 120 640 190 C880 260 1000 170 1240 210 L1240 250 C980 220 860 310 620 240 C380 170 180 310 -40 220 Z" fill="url(#veil)" opacity=".6"/>
  <path d="M0 520 L170 420 L300 492 L470 380 L640 500 L800 430 L980 512 L1120 440 L1200 500 L1200 590 L0 590 Z" fill="#0b222b"/>
  <path d="M470 380 L425 430 L458 420 L490 452 L520 418 L548 440 Z" fill="#c9f2ee" opacity=".55"/>
  <path d="M170 420 L132 458 L166 448 L190 470 L214 446 L238 462 Z" fill="#c9f2ee" opacity=".4"/>
  <rect y="590" width="1200" height="160" fill="url(#lake)"/>
  <g stroke="#8fe3d6" stroke-opacity=".25" stroke-width="2">
    <path d="M120 624 H420"/><path d="M520 644 H900"/><path d="M260 676 H660"/><path d="M780 700 H1120"/>
  </g>
  <rect y="590" width="1200" height="8" fill="#9ff3e6" opacity=".35"/>
  <g fill="#04111a">
    <path d="M86 750 L118 620 L150 750 Z"/><path d="M140 750 L180 590 L222 750 Z"/><path d="M1010 750 L1052 606 L1094 750 Z"/>
    <path d="M1070 750 L1108 640 L1146 750 Z"/><path d="M960 750 L984 664 L1010 750 Z"/>
  </g>`,
);

const EMBER_VALLEY = wrap(
  1200,
  750,
  `
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#120b12"/><stop offset=".45" stop-color="#321725"/>
      <stop offset=".78" stop-color="#8a3a3c"/><stop offset="1" stop-color="#e88a5c"/>
    </linearGradient>
    <radialGradient id="sun" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#ffe6b8"/><stop offset=".5" stop-color="#ffb266" stop-opacity=".55"/>
      <stop offset="1" stop-color="#ffb266" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="750" fill="url(#sky)"/>
  ${starField(55, 41)}
  <circle cx="420" cy="540" r="230" fill="url(#sun)"/>
  <circle cx="420" cy="540" r="68" fill="#ffe8bf"/>
  <path d="M0 560 L180 470 L340 552 L500 460 L680 560 L860 492 L1040 566 L1200 500 L1200 750 L0 750 Z" fill="#4a1f29"/>
  <path d="M0 620 L210 560 L420 634 L640 560 L830 630 L1020 574 L1200 624 L1200 750 L0 750 Z" fill="#2a1119"/>
  <g fill="#180a10">
    <path d="M0 750 L0 668 C240 640 420 690 620 692 C820 694 1000 654 1200 680 L1200 750 Z"/>
    <path d="M920 682 C916 640 936 606 970 584 C950 620 956 648 974 668 Z"/>
    <path d="M116 710 C126 674 154 652 192 648 C162 662 152 688 154 716 Z"/>
  </g>
  <g fill="#ffd9a8" opacity=".7">
    <circle cx="240" cy="656" r="2.5"/><circle cx="520" cy="668" r="2"/><circle cx="760" cy="646" r="2.5"/><circle cx="1060" cy="660" r="2"/>
  </g>`,
);

const ORBIT_MAP = wrap(
  1200,
  750,
  `
  <defs>
    <radialGradient id="core" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#f4f0ff"/><stop offset=".3" stop-color="#c8b6ff"/>
      <stop offset="1" stop-color="#c8b6ff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="750" fill="#0d0f1b"/>
  ${starField(140, 67)}
  <g fill="none" stroke="#a89bce" stroke-opacity=".38">
    <ellipse cx="600" cy="375" rx="470" ry="170" transform="rotate(-18 600 375)"/>
    <ellipse cx="600" cy="375" rx="360" ry="250" transform="rotate(24 600 375)"/>
    <ellipse cx="600" cy="375" rx="210" ry="310" transform="rotate(-8 600 375)"/>
  </g>
  <circle cx="600" cy="375" r="130" fill="url(#core)" opacity=".85"/>
  <circle cx="600" cy="375" r="34" fill="#f4f0ff"/>
  <g fill="#fa9c9c">
    <circle cx="248" cy="474" r="9"/><circle cx="932" cy="298" r="11"/><circle cx="656" cy="118" r="7"/><circle cx="470" cy="612" r="8"/>
  </g>
  <g stroke="#c8b6ff" stroke-opacity=".55" stroke-width="1.5" fill="none">
    <path d="M248 474 L420 340 L600 375 L760 250 L932 298"/>
    <path d="M600 375 L656 118"/><path d="M600 375 L470 612"/>
  </g>
  <g fill="#f4f0ff">
    <circle cx="420" cy="340" r="4"/><circle cx="760" cy="250" r="4"/><circle cx="310" cy="250" r="3"/><circle cx="870" cy="540" r="3"/>
  </g>
  <text x="600" y="704" text-anchor="middle" fill="#a89bce" font-family="monospace" font-size="20" letter-spacing="6">ASTRA · LEARNING ORBIT</text>`,
);

export interface SeededArtwork {
  name: string;
  svg: string;
}

export const SEEDED_ARTWORKS: SeededArtwork[] = [
  { name: 'dusk-ridge.svg', svg: DUSK_RIDGE },
  { name: 'polar-study.svg', svg: POLAR_STUDY },
  { name: 'ember-valley.svg', svg: EMBER_VALLEY },
  { name: 'learning-orbit.svg', svg: ORBIT_MAP },
];

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
