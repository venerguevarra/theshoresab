import { useId } from 'react';
import geometry from './site-context-geometry.json';
import { phases } from './site-phase-areas.json';
import features from './site-map-features.json';
import units from './phase-one-units.json';
import landscape from './site-landscape.json';
import { lotTransform, planBounds } from './plan-geometry';
import styles from './SitePlan.module.css';

const phaseMarkers = [
  ['1A', 120, 285],
  ['1B', 385, 214],
  ['2', 560, 249],
  ['3', 766, 229],
  ['4', 292, 584],
];
const futureBlocks = geometry.futureBlocks.match(/M[^M]+/g);
const lakeOutline = 'M102,942 L163,864 Q215,880 286,852 C307,854 312,778 334,708 C379,611 440,521 512,480 L549,472 573,474 591,468 619,474 654,483 696,472 713,478 Q834,525 1019,642 L1070,678 V942Z';
const pondOutlines = 'M448 132 Q480 131 507 160 Q533 186 533 220 Q529 247 498 254 Q462 252 431 231 Q406 208 411 181 Q418 151 448 132Z M351 270 Q362 259 372 275 L403 305 Q416 324 393 337 L356 351 Q339 355 338 332 L337 293 Q339 279 351 270Z M853 229 Q877 217 899 229 Q925 245 922 271 L919 308 Q906 323 878 315 Q848 305 836 286 Q828 272 835 255 Q842 238 853 229Z';

// Drawn in the north-up coordinate space of Whole site 2025.pdf.
// Road corridors and proposed blocks are traced from the site drawing, merged and clipped
// against the registered lots and water so that their rendered boundaries are disjoint.
export default function SiteContext({ view }) {
  const clipId = useId();
  const phaseView = view === 'phase';
  const visibleMarkers = phaseView ? phaseMarkers.filter(([label]) => label === '1A') : phaseMarkers;
  return (
    <g aria-hidden="true" className={styles.siteContext} clipPath={phaseView ? `url(#${clipId}-phase-context)` : undefined}>
      <path className={styles.lake} d={lakeOutline} />
      <path className={styles.surveyLine} d="M69 58 121 56 151 466 169 865 M142 24 1040 0 M142 41 1040 16 M142 54 1040 29 M148 67 994 39 1021 882 M116 899 1033 874" />
      <g data-map-feature="roads" mask={`url(#${clipId}-roads)`}>
        <path className={styles.roadEdge} d={`${features.roadCorridors} ${features.roadAllowance}`} />
        <path className={styles.road} d={`${features.roadCorridors} ${features.roadAllowance}`} />
      </g>
      <path className={styles.pond} data-map-feature="phase-4-pond" d={features.phaseFourPond} />
      <defs>
        <clipPath id={`${clipId}-phase-context`} clipPathUnits="userSpaceOnUse">
          <rect x={planBounds.phase[0]} y={planBounds.phase[1]} width={planBounds.phase[2]} height={planBounds.phase[3]} />
        </clipPath>
        <mask id={`${clipId}-trees`} maskUnits="userSpaceOnUse" x="90" y="-15" width="1000" height="970">
          <rect x="90" y="-15" width="1000" height="970" fill="white" />
          <g fill="black" stroke="black" strokeWidth="8" strokeLinejoin="round">
            <path d={geometry.futureBlocks} fillRule="evenodd" />
            <path d={`${lakeOutline} ${pondOutlines} ${features.phaseFourPond}`} />
          </g>
          <path d={`${features.roadCorridors} ${features.roadAllowance}`} fill="none" stroke="black" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" />
          <g transform={`matrix(${lotTransform.join(' ')})`} fill="black" stroke="black" strokeWidth="28" strokeLinejoin="round">
            {units.map(({ number, points }) => <polygon key={number} points={points} />)}
          </g>
          {features.labels.map(({ text, x, y, rotate }) => (
            <rect key={`${text}-${x}`} x={x - text.length * 3.4 - 5} y={y - 14} width={text.length * 6.8 + 10} height="22" fill="black" transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined} />
          ))}
          {phaseMarkers.map(([label, x, y]) => <circle key={label} cx={x} cy={y} r="22" fill="black" />)}
        </mask>
        <mask id={`${clipId}-blocks`} maskUnits="userSpaceOnUse" x="90" y="-15" width="1000" height="970">
          <rect x="90" y="-15" width="1000" height="970" fill="white" />
          <path d={`${lakeOutline} ${pondOutlines} ${features.phaseFourPond}`} fill="black" stroke="black" strokeWidth="2.5" />
          <g transform={`matrix(${lotTransform.join(' ')})`} fill="black" stroke="black" strokeWidth="8" strokeLinejoin="round">
            {units.map(({ number, points }) => <polygon key={number} points={points} />)}
          </g>
        </mask>
        <mask id={`${clipId}-roads`} maskUnits="userSpaceOnUse" x="90" y="-15" width="1000" height="970">
          <rect x="90" y="-15" width="1000" height="970" fill="white" />
          <g fill="black" stroke="black" strokeWidth="2.5" strokeLinejoin="round">
            <path d={geometry.futureBlocks} fillRule="evenodd" />
            <path d={`${lakeOutline} ${pondOutlines} ${features.phaseFourPond}`} />
          </g>
          <g transform={`matrix(${lotTransform.join(' ')})`} fill="black" stroke="black" strokeWidth="8" strokeLinejoin="round" data-road-exclusion="registered-lots">
            {units.map(({ number, points }) => <polygon key={number} points={points} />)}
          </g>
        </mask>
        {phases.flatMap(({ phase, clippedBlocks }) => clippedBlocks.map(({ block, bounds: [x, y, width, height] }) => (
          <clipPath key={`${phase}-${block}`} id={`${clipId}-${phase}-${block}`} clipPathUnits="userSpaceOnUse">
            <rect x={x + 0.25} y={y} width={width - 0.5} height={height} />
          </clipPath>
        )))}
      </defs>
      {!phaseView && phases.map(({ phase, colorVariable, blocks, clippedBlocks }) => (
        <g key={phase} data-phase-area={phase} mask={`url(#${clipId}-blocks)`} style={{ '--phase-color': `var(${colorVariable})` }}>
          <path className={styles.proposed} d={blocks.map((index) => futureBlocks[index]).join(' ')} fillRule="evenodd" />
          {clippedBlocks.map(({ block }) => (
            <path key={block} className={styles.proposed} d={futureBlocks[block]} fillRule="evenodd" clipPath={`url(#${clipId}-${phase}-${block})`} />
          ))}
        </g>
      ))}
      <path className={styles.pond} d={pondOutlines} />
      <g data-map-feature="trees" mask={`url(#${clipId}-trees)`}>
        {landscape.areas.flatMap(({ name, trees }) => trees.map(([x, y, variant]) => (
          <g key={`${name}-${x}-${y}`} data-map-tree="illustrative" transform={`translate(${x} ${y}) rotate(${variant * 37}) scale(${variant === 0 ? 1.1 : 0.9})`}>
            <path className={styles.treeCrown} d="M0 -4.8 C1.6 -5.6 3.6 -4.3 3.4 -2.7 C5.4 -2.2 5.3 .6 3.8 1.4 C4.2 3.5 2.1 4.7 .5 3.8 C-1 5 -3.4 4 -3.3 2.3 C-5.5 1.9 -5.3 -.8 -3.8 -1.7 C-4.4 -3.7 -2 -5.2 0 -4.8Z" />
            <path className={styles.treeBranches} d="M0 2.7 -.3 -2.8 M-.1 .8 2.4 -.8 M-.2 -.7 -2.4 -2" />
          </g>
        )))}
      </g>
      {!phaseView && <text className={styles.lakeLabel} x="656" y="713" textAnchor="middle">Isle Lake</text>}
      <g transform={phaseView ? 'translate(-885 22)' : undefined}>
        <path className={styles.north} d="M1019 53 1011 73 1019 69 1027 73Z" />
        <text className={styles.north} x="1019" y="87" textAnchor="middle">N</text>
      </g>
      {visibleMarkers.map(([label, x, y]) => (
        <g key={label} className={styles.phaseMarker} data-phase={label} transform={`translate(${x} ${y})`} style={{ '--phase-color': `var(${phases.find(({ phase }) => phase === label)?.colorVariable ?? '--map-lot'})` }}>
          <circle r={label === '1A' ? (phaseView ? 10 : 16) : 12} />
          <text textAnchor="middle" dominantBaseline="central">{label}</text>
        </g>
      ))}
      {features.labels.filter(({ views }) => views.includes(view)).map(({ text, x, y, rotate, kind }) => (
        <text key={`${text}-${x}-${y}`} className={styles.featureLabel} data-map-label={kind} x={x} y={y} textAnchor="middle" transform={rotate ? `rotate(${rotate} ${x} ${y})` : undefined}>{text}</text>
      ))}
    </g>
  );
}
