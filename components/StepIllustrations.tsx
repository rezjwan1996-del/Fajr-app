import React from 'react';
import Svg, { Path, Circle, Ellipse, Rect, Line } from 'react-native-svg';

const GOLD = '#c8a96e';

// 1. Persoon die rechtop in bed zit (zijaanzicht)
export function IllustratieOpgestaan({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Matras */}
      <Rect x="8" y="68" width="84" height="14" rx="4" fill={GOLD} />
      {/* Kussen */}
      <Ellipse cx="78" cy="65" rx="12" ry="6" fill={GOLD} opacity={0.6} />
      {/* Lichaam rechtop (romp) */}
      <Rect x="30" y="38" width="18" height="28" rx="6" fill={GOLD} />
      {/* Hoofd */}
      <Circle cx="39" cy="28" r="10" fill={GOLD} />
      {/* Arm naar voren */}
      <Path d="M30 48 Q16 52 14 62" stroke={GOLD} strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* Benen liggend */}
      <Path d="M30 66 Q30 76 48 82 L72 82" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// 2. Toilet + wastafel silhouet naast elkaar
export function IllustratieBadkamer({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* === TOILET (links) === */}
      {/* Pot */}
      <Ellipse cx="26" cy="74" rx="16" ry="10" fill={GOLD} />
      {/* Zitting */}
      <Ellipse cx="26" cy="62" rx="16" ry="6" fill={GOLD} opacity={0.7} />
      {/* Stortbak */}
      <Rect x="14" y="38" width="24" height="18" rx="3" fill={GOLD} />
      {/* Knop */}
      <Circle cx="26" cy="40" r="2.5" fill="#fff" opacity={0.6} />

      {/* === WASTAFEL (rechts) === */}
      {/* Bak */}
      <Path d="M62 56 Q58 74 74 74 Q90 74 86 56 Z" fill={GOLD} />
      {/* Rand */}
      <Rect x="58" y="52" width="28" height="6" rx="3" fill={GOLD} />
      {/* Kraan */}
      <Rect x="71" y="40" width="4" height="14" rx="2" fill={GOLD} />
      <Rect x="64" y="38" width="18" height="4" rx="2" fill={GOLD} />
      {/* Afvoer */}
      <Rect x="71" y="74" width="4" height="10" rx="2" fill={GOLD} opacity={0.6} />
    </Svg>
  );
}

// 3. Persoon van opzij die water over gezicht giet
export function IllustratieWudu({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Hoofd */}
      <Circle cx="50" cy="22" r="12" fill={GOLD} />
      {/* Romp */}
      <Path d="M42 34 Q38 60 40 80 L60 80 Q62 60 58 34 Z" fill={GOLD} />
      {/* Linkerarm omhoog naar gezicht */}
      <Path d="M42 42 Q28 32 26 20" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* Rechterarm omhoog naar gezicht */}
      <Path d="M58 42 Q72 32 74 20" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
      {/* Handen */}
      <Ellipse cx="26" cy="18" rx="5" ry="3.5" fill={GOLD} />
      <Ellipse cx="74" cy="18" rx="5" ry="3.5" fill={GOLD} />
      {/* Waterdruppels */}
      <Path d="M34 14 Q33 8 36 6" stroke={GOLD} strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.6} />
      <Path d="M38 10 Q37 4 40 2" stroke={GOLD} strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.5} />
      <Path d="M66 14 Q67 8 64 6" stroke={GOLD} strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.6} />
      <Path d="M62 10 Q63 4 60 2" stroke={GOLD} strokeWidth="2" strokeLinecap="round" fill="none" opacity={0.5} />
      {/* Benen */}
      <Path d="M40 80 L38 96" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
      <Path d="M60 80 L62 96" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}

// 4. Persoon in sujood (zijaanzicht)
export function IllustratieSujood({ size = 100 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* Gebedskleed / vloer */}
      <Rect x="8" y="82" width="84" height="6" rx="3" fill={GOLD} opacity={0.4} />
      {/* Hoofd op vloer */}
      <Circle cx="22" cy="76" r="8" fill={GOLD} />
      {/* Armen gestrekt naar voren */}
      <Path d="M22 76 Q20 68 14 66" stroke={GOLD} strokeWidth="5" strokeLinecap="round" fill="none" />
      <Path d="M22 76 Q24 66 30 64" stroke={GOLD} strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* Romp schuin omlaag */}
      <Path d="M30 72 Q46 58 56 52" stroke={GOLD} strokeWidth="10" strokeLinecap="round" fill="none" />
      {/* Heupen omhoog */}
      <Circle cx="60" cy="50" r="8" fill={GOLD} />
      {/* Benen gekruist/gebogen naar achteren */}
      <Path d="M64 54 Q76 62 78 76" stroke={GOLD} strokeWidth="8" strokeLinecap="round" fill="none" />
      <Path d="M78 76 Q82 82 76 84" stroke={GOLD} strokeWidth="6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}
