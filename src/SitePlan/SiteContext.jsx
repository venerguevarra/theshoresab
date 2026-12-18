import geometry from './site-context-geometry.json';
import styles from './SitePlan.module.css';

const phaseMarkers = [
  ['1A', 140, 285],
  ['1B', 385, 214],
  ['2', 560, 249],
  ['3', 766, 229],
  ['4', 292, 584],
];

// Drawn in the north-up coordinate space of Whole site 2025.pdf.
// Road corridors and proposed blocks are traced from the site drawing, merged and clipped
// against the registered lots and water so that their rendered boundaries are disjoint.
export default function SiteContext({ view, rotated }) {
  const phaseView = view === 'phase';
  const lakeX = phaseView ? 465 : 656;
  const lakeY = phaseView ? (rotated ? 610 : 651) : 713;
  const visibleMarkers = phaseView ? phaseMarkers.filter(([label]) => ['1A', '1B', '4'].includes(label)) : phaseMarkers;
  return (
    <g aria-hidden="true" className={styles.siteContext} transform={rotated ? 'rotate(90)' : undefined}>
      <path className={styles.lake} d="M102,942 L163,864 Q215,880 286,852 C307,854 312,778 334,708 C379,611 440,521 512,480 L549,472 573,474 591,468 619,474 654,483 696,472 713,478 Q834,525 1019,642 L1070,678 V942Z" />
      <path className={styles.surveyLine} d="M69 58 121 56 151 466 169 865 M142 24 1040 0 M142 41 1040 16 M142 54 1040 29 M148 67 994 39 1021 882 M116 899 1033 874" />
      <path className={styles.proposed} d={geometry.futureBlocks} fillRule="evenodd" />
      <path className={styles.pond} d="M448 132 Q480 131 507 160 Q533 186 533 220 Q529 247 498 254 Q462 252 431 231 Q406 208 411 181 Q418 151 448 132Z M351 270 Q362 259 372 275 L403 305 Q416 324 393 337 L356 351 Q339 355 338 332 L337 293 Q339 279 351 270Z M853 229 Q877 217 899 229 Q925 245 922 271 L919 308 Q906 323 878 315 Q848 305 836 286 Q828 272 835 255 Q842 238 853 229Z" />
      <text className={styles.lakeLabel} x={lakeX} y={lakeY} transform={rotated ? `rotate(-90 ${lakeX} ${lakeY})` : undefined} textAnchor="middle">Isle Lake</text>
      <g transform={phaseView ? 'translate(-885 22)' : undefined}>
        <path className={styles.north} d="M1019 53 1011 73 1019 69 1027 73Z" />
        <text className={styles.north} x="1019" y="87" transform={rotated ? "rotate(-90 1019 87)" : undefined} textAnchor="middle">N</text>
      </g>
      {visibleMarkers.map(([label, x, y]) => (
        <g key={label} className={styles.phaseMarker} data-phase={label} transform={`translate(${x} ${y})`}>
          <circle r={label === '1A' ? 16 : 12} />
          <text textAnchor="middle" dominantBaseline="central" transform={rotated ? 'rotate(-90)' : undefined}>{label}</text>
        </g>
      ))}
    </g>
  );
}
