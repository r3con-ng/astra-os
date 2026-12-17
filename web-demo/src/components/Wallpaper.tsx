import { useId, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { WALLPAPERS, type WallpaperId } from '../config/wallpapers';
import { cx } from '../core/format';

interface WallpaperProps {
  variant: WallpaperId;
  animated?: boolean;
  className?: string;
}

function makeRng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

interface Star {
  x: number;
  y: number;
  r: number;
  o: number;
  twinkle: boolean;
}

function buildStars(variant: WallpaperId): Star[] {
  const seed = { dusk: 17, aurora: 43, ember: 29, daybreak: 61 }[variant];
  const count = variant === 'daybreak' ? 26 : 120;
  const rand = makeRng(seed);
  const stars: Star[] = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({
      x: Math.round(rand() * 1600),
      y: Math.round(rand() * 560),
      r: Number((0.5 + rand() * 1.25).toFixed(2)),
      o: Number((0.22 + rand() * 0.65).toFixed(2)),
      twinkle: rand() > 0.72,
    });
  }
  return stars;
}

interface Petal {
  x: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  turn: number;
  hue: 0 | 1 | 2;
}

function buildPetals(variant: WallpaperId): Petal[] {
  const rand = makeRng({ dusk: 7, aurora: 19, ember: 31, daybreak: 13 }[variant] + 101);
  const count = variant === 'daybreak' ? 9 : 16;
  const petals: Petal[] = [];
  for (let i = 0; i < count; i += 1) {
    petals.push({
      x: Math.round(rand() * 100),
      size: Number((5 + rand() * 7).toFixed(1)),
      duration: Number((20 + rand() * 20).toFixed(1)),
      delay: Number((-rand() * 36).toFixed(1)),
      drift: Math.round(-110 + rand() * 260),
      turn: Math.round(220 + rand() * 520),
      hue: (i % 3) as 0 | 1 | 2,
    });
  }
  return petals;
}

export function Wallpaper({ variant, animated = true, className }: WallpaperProps) {
  const rawId = useId().replace(/:/g, '');
  const def = WALLPAPERS[variant];
  const p = def.palette;
  const stars = useMemo(() => buildStars(variant), [variant]);
  const petals = useMemo(() => buildPetals(variant), [variant]);
  const id = (name: string) => `${rawId}-${name}`;
  const url = (name: string) => `url(#${rawId}-${name})`;

  return (
    <div
      className={cx('wallpaper', animated && 'is-animated', `wallpaper--${variant}`, className)}
      data-variant={variant}
      aria-hidden="true"
    >
      <svg className="wallpaper-art" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" focusable="false">
        <defs>
          <linearGradient id={id('sky')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={p.skyTop} />
            <stop offset="0.46" stopColor={p.skyMid} />
            <stop offset="0.72" stopColor={p.skyLow} />
            <stop offset="0.88" stopColor={p.horizon} />
            <stop offset="1" stopColor={p.sunGlow} />
          </linearGradient>
          <radialGradient id={id('sunGlow')} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={p.sun} stopOpacity="0.85" />
            <stop offset="0.32" stopColor={p.sunGlow} stopOpacity="0.42" />
            <stop offset="1" stopColor={p.sunGlow} stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id('haze')} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor={p.haze} stopOpacity="0.34" />
            <stop offset="1" stopColor={p.haze} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={id('aurora1')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8ff5e0" stopOpacity="0" />
            <stop offset="0.45" stopColor="#8ff5e0" stopOpacity="0.55" />
            <stop offset="1" stopColor="#b9a8ff" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('aurora2')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9a8ff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#b9a8ff" stopOpacity="0.4" />
            <stop offset="1" stopColor="#7ef7dd" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={id('lake')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a5663" />
            <stop offset="1" stopColor="#06131b" />
          </linearGradient>
          <linearGradient id={id('vignette')} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#05060c" stopOpacity="0.32" />
            <stop offset="0.3" stopColor="#05060c" stopOpacity="0" />
            <stop offset="0.78" stopColor="#05060c" stopOpacity="0" />
            <stop offset="1" stopColor="#05060c" stopOpacity="0.5" />
          </linearGradient>
        </defs>

        <rect width="1600" height="900" fill={url('sky')} />

        {/* Stars */}
        <g>
          {stars.map((star, index) => (
            <circle
              key={index}
              className={star.twinkle ? 'wp-star wp-star--twinkle' : 'wp-star'}
              cx={star.x}
              cy={star.y}
              r={star.r}
              fill={p.star}
              opacity={star.o}
              style={{ animationDelay: `${(index % 11) * 0.7}s` }}
            />
          ))}
        </g>

        {variant === 'dusk' && (
          <>
            <ellipse cx="1030" cy="520" rx="760" ry="430" fill={url('sunGlow')} />
            <ellipse cx="700" cy="640" rx="860" ry="200" fill={url('haze')} />
            <g opacity="0.5">
              <ellipse cx="360" cy="352" rx="300" ry="16" fill={p.haze} opacity="0.16" />
              <ellipse cx="640" cy="388" rx="380" ry="14" fill={p.haze} opacity="0.12" />
              <ellipse cx="1120" cy="318" rx="340" ry="18" fill={p.coral} opacity="0.12" />
              <ellipse cx="1320" cy="420" rx="280" ry="13" fill={p.haze} opacity="0.14" />
              <ellipse cx="290" cy="470" rx="360" ry="16" fill={p.coral} opacity="0.12" />
            </g>
            <circle cx="1030" cy="552" r="62" fill={p.sun} />
            <circle cx="1030" cy="552" r="98" fill={p.sunGlow} opacity="0.22" />

            {/* Distant ridge */}
            <path
              d="M0 594 L130 560 L250 582 L380 532 L500 570 L630 544 L770 590 L930 556 L1060 584 L1210 546 L1340 578 L1470 550 L1600 570 L1600 900 L0 900 Z"
              fill={p.ridgeFar}
              opacity="0.82"
            />
            {/* Mid ridge */}
            <path
              d="M0 640 C 150 600 300 628 470 652 C 640 676 800 628 980 644 C 1140 658 1250 618 1420 632 C 1500 638 1560 648 1600 642 L1600 900 L0 900 Z"
              fill={p.ridgeMid}
            />
            {/* Ridge where the tree stands */}
            <path
              d="M820 760 C 960 692 1090 678 1230 690 C 1360 700 1480 680 1600 662 L1600 900 L760 900 Z"
              fill={p.ridgeNear}
            />
            {/* Acacia-like tree silhouette */}
            <g className="wp-tree" fill={p.tree} stroke={p.tree} strokeLinecap="round" strokeLinejoin="round">
              <path d="M1218 716 C 1226 668 1234 628 1260 598 C 1290 564 1338 550 1392 554" fill="none" strokeWidth="16" />
              <path d="M1252 618 C 1232 592 1204 578 1168 574" fill="none" strokeWidth="11" />
              <path d="M1284 582 C 1296 550 1326 530 1362 516" fill="none" strokeWidth="9" />
              <path d="M1232 654 C 1214 646 1198 646 1180 652" fill="none" strokeWidth="7" />
              <ellipse cx="1160" cy="558" rx="88" ry="30" />
              <ellipse cx="1256" cy="534" rx="98" ry="36" />
              <ellipse cx="1372" cy="512" rx="102" ry="36" />
              <ellipse cx="1324" cy="562" rx="126" ry="36" />
              <ellipse cx="1432" cy="548" rx="58" ry="28" />
              <ellipse cx="1226" cy="578" rx="92" ry="28" />
              <ellipse cx="1130" cy="596" rx="44" ry="16" />
            </g>
            {/* Foreground bank */}
            <path
              d="M0 744 C 240 712 460 756 700 752 C 960 748 1200 760 1600 726 L1600 900 L0 900 Z"
              fill={p.foreground}
            />
            <g stroke={p.foreground} strokeWidth="4" strokeLinecap="round" opacity="0.95">
              <path d="M84 900 C 88 846 100 818 122 790" fill="none" />
              <path d="M148 900 C 150 862 164 836 184 818" fill="none" />
              <path d="M312 900 C 306 858 316 832 336 808" fill="none" />
              <path d="M520 900 C 520 866 530 846 548 830" fill="none" />
              <path d="M720 900 C 714 870 724 846 742 830" fill="none" />
              <path d="M1470 900 C 1478 860 1490 838 1510 818" fill="none" />
              <path d="M1548 900 C 1550 872 1564 848 1584 834" fill="none" />
            </g>
            {/* Tiny fireflies */}
            <g fill="#ffd18a" opacity="0.8">
              <circle cx="410" cy="744" r="2.4" />
              <circle cx="690" cy="790" r="2" />
              <circle cx="1010" cy="736" r="2.2" />
              <circle cx="1430" cy="726" r="2.4" />
              <circle cx="160" cy="776" r="2" />
            </g>
          </>
        )}

        {variant === 'aurora' && (
          <>
            <ellipse cx="1180" cy="200" rx="420" ry="360" fill={url('sunGlow')} opacity="0.6" />
            <g className="wp-aurora">
              <path
                d="M-120 250 C 180 60 420 300 700 160 C 980 30 1220 210 1720 70 L1720 170 C 1240 300 1000 140 720 280 C 420 420 200 180 -120 350 Z"
                fill={url('aurora1')}
              />
              <path
                d="M-120 330 C 240 200 460 390 760 250 C 1060 110 1280 290 1720 190 L1720 260 C 1320 350 1020 230 760 330 C 460 450 240 300 -120 420 Z"
                fill={url('aurora2')}
                opacity="0.85"
              />
            </g>
            <circle cx="1180" cy="200" r="52" fill={p.sun} />
            <circle cx="1180" cy="200" r="92" fill={p.sun} opacity="0.1" />
            <g opacity="0.55">
              <ellipse cx="380" cy="430" rx="330" ry="15" fill={p.haze} opacity="0.2" />
              <ellipse cx="900" cy="470" rx="420" ry="14" fill={p.haze} opacity="0.16" />
            </g>
            {/* Snowy mountains */}
            <path
              d="M0 610 L150 500 L250 562 L410 428 L560 560 L700 474 L860 590 L1020 498 L1180 594 L1330 510 L1470 590 L1600 522 L1600 900 L0 900 Z"
              fill={p.ridgeFar}
            />
            <g fill="#d5f6f2" opacity="0.55">
              <path d="M410 428 L366 486 L398 474 L420 504 L446 472 L456 492 Z" />
              <path d="M700 474 L668 518 L694 506 L712 530 L732 508 Z" />
              <path d="M1330 510 L1300 548 L1322 538 L1338 558 L1354 538 Z" />
              <path d="M150 500 L122 534 L144 524 L160 544 L178 524 Z" />
            </g>
            <path d="M0 640 C 180 610 360 662 560 648 C 780 632 920 666 1120 652 C 1300 640 1460 662 1600 644 L1600 900 L0 900 Z" fill={p.ridgeMid} />
            {/* Lake */}
            <path d="M0 704 C 260 684 520 706 800 700 C 1060 694 1320 708 1600 690 L1600 900 L0 900 Z" fill={url('lake')} />
            <g stroke={p.sun} strokeOpacity="0.22" strokeWidth="2.5" strokeLinecap="round">
              <path d="M240 740 H470" />
              <path d="M560 766 H900" />
              <path d="M310 796 H640" />
              <path d="M880 818 H1240" />
              <path d="M520 848 H760" />
              <path d="M1140 754 H1370" />
            </g>
            <g fill={p.tree}>
              <path d="M70 900 L104 720 L138 900 Z" />
              <path d="M132 900 L174 676 L216 900 Z" />
              <path d="M44 900 L62 780 L80 900 Z" />
              <path d="M1436 900 L1478 696 L1520 900 Z" />
              <path d="M1508 900 L1544 742 L1580 900 Z" />
              <path d="M1382 900 L1404 776 L1428 900 Z" />
            </g>
            <path d="M0 858 C 300 832 640 868 920 854 C 1180 842 1400 864 1600 846 L1600 900 L0 900 Z" fill={p.foreground} />
          </>
        )}

        {variant === 'ember' && (
          <>
            <ellipse cx="560" cy="560" rx="740" ry="420" fill={url('sunGlow')} />
            <ellipse cx="820" cy="640" rx="900" ry="190" fill={url('haze')} />
            <circle cx="560" cy="552" r="74" fill={p.sun} />
            <circle cx="560" cy="552" r="122" fill={p.sunGlow} opacity="0.24" />
            <g opacity="0.5">
              <ellipse cx="880" cy="392" rx="360" ry="15" fill={p.haze} opacity="0.16" />
              <ellipse cx="1260" cy="460" rx="280" ry="13" fill={p.coral} opacity="0.14" />
              <ellipse cx="330" cy="330" rx="260" ry="12" fill={p.coral} opacity="0.12" />
            </g>
            {/* Birds */}
            <g stroke={p.tree} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.8">
              <path d="M980 300 C 990 288 1000 288 1008 300 C 1016 288 1026 288 1036 300" />
              <path d="M1050 340 C 1058 330 1066 330 1072 340 C 1078 330 1086 330 1094 340" />
              <path d="M930 360 C 936 352 942 352 948 360 C 954 352 960 352 966 360" />
            </g>
            {/* Mesas */}
            <path
              d="M0 596 L90 560 L220 560 L280 584 L360 584 L400 560 L520 560 L570 590 L760 590 L820 548 L980 548 L1040 584 L1220 584 L1290 540 L1420 540 L1470 568 L1600 568 L1600 900 L0 900 Z"
              fill={p.ridgeFar}
              opacity="0.86"
            />
            <path
              d="M0 648 C 160 620 330 654 520 658 C 700 662 860 612 1040 630 C 1200 646 1340 618 1500 634 C 1540 638 1570 642 1600 640 L1600 900 L0 900 Z"
              fill={p.ridgeMid}
            />
            <path
              d="M0 716 C 220 682 430 722 660 724 C 900 726 1090 686 1300 704 C 1420 714 1520 704 1600 690 L1600 900 L0 900 Z"
              fill={p.ridgeNear}
            />
            {/* Desert shrubs */}
            <g stroke={p.tree} strokeLinecap="round" fill="none">
              <path d="M300 730 C 300 704 292 692 282 682 M300 730 C 302 700 310 690 320 680 M300 730 C 300 694 300 684 300 672" strokeWidth="7" />
              <path d="M1290 716 C 1290 690 1282 678 1272 668 M1290 716 C 1292 686 1300 676 1310 666 M1290 716 C 1290 680 1290 670 1290 658" strokeWidth="7" />
              <path d="M980 726 C 980 708 974 698 968 692 M980 726 C 982 704 988 696 996 690" strokeWidth="5" />
            </g>
            <path
              d="M0 770 C 200 730 440 772 660 770 C 900 768 1160 778 1360 754 C 1460 742 1540 744 1600 734 L1600 900 L0 900 Z"
              fill={p.foreground}
            />
            <g fill={p.sun} opacity="0.75">
              <circle cx="240" cy="620" r="2.2" />
              <circle cx="760" cy="670" r="2" />
              <circle cx="1120" cy="640" r="2.6" />
              <circle cx="1460" cy="676" r="2" />
            </g>
          </>
        )}

        {variant === 'daybreak' && (
          <>
            <ellipse cx="1180" cy="260" rx="680" ry="420" fill={url('sunGlow')} opacity="0.85" />
            <ellipse cx="640" cy="620" rx="900" ry="180" fill={url('haze')} />
            <circle cx="1180" cy="240" r="58" fill={p.sun} />
            <circle cx="1180" cy="240" r="108" fill={p.sun} opacity="0.25" />
            <g fill="#fff7ef" opacity="0.55">
              <ellipse cx="360" cy="300" rx="190" ry="26" />
              <ellipse cx="520" cy="320" rx="150" ry="20" />
              <ellipse cx="860" cy="380" rx="230" ry="24" />
              <ellipse cx="1320" cy="420" rx="210" ry="22" />
              <ellipse cx="250" cy="430" rx="170" ry="20" />
            </g>
            <g stroke={p.tree} strokeWidth="3.5" fill="none" strokeLinecap="round" opacity="0.55">
              <path d="M760 250 C 770 238 780 238 788 250 C 796 238 806 238 816 250" />
              <path d="M830 288 C 838 278 846 278 852 288 C 858 278 866 278 874 288" />
            </g>
            <path
              d="M0 590 L140 520 L260 566 L400 470 L540 574 L690 506 L840 592 L1000 518 L1160 596 L1310 526 L1460 588 L1600 540 L1600 900 L0 900 Z"
              fill={p.ridgeFar}
            />
            <path
              d="M0 648 C 180 606 360 658 560 650 C 780 640 930 672 1120 654 C 1300 638 1460 664 1600 646 L1600 900 L0 900 Z"
              fill={p.ridgeMid}
            />
            <path
              d="M0 722 C 240 680 480 726 720 722 C 960 718 1200 730 1400 708 C 1480 700 1550 704 1600 696 L1600 900 L0 900 Z"
              fill={p.ridgeNear}
            />
            <g fill={p.tree}>
              <ellipse cx="330" cy="706" rx="38" ry="20" />
              <ellipse cx="356" cy="696" rx="30" ry="18" />
              <ellipse cx="304" cy="716" rx="26" ry="14" />
              <ellipse cx="1260" cy="700" rx="44" ry="22" />
              <ellipse cx="1292" cy="690" rx="32" ry="18" />
            </g>
            <path
              d="M0 784 C 240 752 500 790 760 786 C 1020 782 1260 792 1600 762 L1600 900 L0 900 Z"
              fill={p.foreground}
            />
            <g stroke={p.foreground} strokeWidth="4" strokeLinecap="round">
              <path d="M110 900 C 114 860 126 836 146 812" fill="none" />
              <path d="M410 900 C 408 868 418 846 436 828" fill="none" />
              <path d="M640 900 C 642 876 652 858 668 844" fill="none" />
              <path d="M1430 900 C 1438 868 1450 846 1468 828" fill="none" />
            </g>
          </>
        )}

        <rect width="1600" height="900" fill={url('vignette')} />
      </svg>

      <div className="wallpaper-petals">
        {petals.map((petal, index) => (
          <span
            key={index}
            className={`wp-petal wp-petal--${petal.hue}`}
            style={
              {
                left: `${petal.x}%`,
                width: `${petal.size}px`,
                height: `${(petal.size * 0.58).toFixed(1)}px`,
                animationDuration: `${petal.duration}s`,
                animationDelay: `${petal.delay}s`,
                '--petal-drift': `${petal.drift}px`,
                '--petal-turn': `${petal.turn}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="wallpaper-grain" />
    </div>
  );
}
