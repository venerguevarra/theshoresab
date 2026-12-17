import { useRef, useState } from 'react';
import { ActionIcon, Badge, Button, Paper, Select, Text, Title } from '@mantine/core';
import units from './phase-one-units.json';
import inventory from './phase-one-inventory.json';
import styles from './SitePlan.module.css';

const assetBase = import.meta.env.BASE_URL;
const bounds = [64, 16, 668, 1480];
const options = units.map(({ number }) => ({ value: String(number), label: `Unit ${number}` }));
const numberFormat = new Intl.NumberFormat('en-CA');

function planViewport(selected, zoom) {
  const [x, y, width, height] = bounds;
  const [centerX, centerY] = selected?.center ?? [x + width / 2, y + height / 2];
  const visibleWidth = width / zoom;
  const visibleHeight = height / zoom;
  return [
    Math.max(x, Math.min(x + width - visibleWidth, centerX - visibleWidth / 2)),
    Math.max(y, Math.min(y + height - visibleHeight, centerY - visibleHeight / 2)),
    visibleWidth,
    visibleHeight,
  ].join(' ');
}

function UnitPlan({ selected, zoom, showSurvey, onSelect }) {
  const map = useRef(null);

  function handleKey(event, number) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect(number);
      return;
    }

    const offsets = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const next = Math.max(1, Math.min(units.length, number + offsets[event.key]));
    onSelect(next, false);
    map.current.querySelector(`[data-unit="${next}"]`)?.focus();
  }

  return (
    <svg
      ref={map}
      className={showSurvey ? `${styles.unitPlan} ${styles.survey}` : styles.unitPlan}
      viewBox={planViewport(selected, zoom)}
      role="group"
      aria-label="Phase 1A unit map"
    >
      {showSurvey && (
        <image
          href={`${assetBase}images/phase-1a-registered-plan.webp`}
          width="962"
          height="1650"
          aria-hidden="true"
        />
      )}
      <g aria-hidden="true" className={styles.north}>
        <path d="M662 50 650 81 662 75 674 81Z" />
        <text x="662" y="106" textAnchor="middle">N</text>
      </g>
      {units.map((unit) => {
        const isSelected = selected?.number === unit.number;
        return (
          <g
            key={unit.number}
            data-unit={unit.number}
            className={styles.plot}
            role="button"
            aria-label={`Select unit ${unit.number}`}
            aria-pressed={isSelected}
            tabIndex={unit.number === (selected?.number ?? 1) ? 0 : -1}
            onClick={() => onSelect(unit.number)}
            onKeyDown={(event) => handleKey(event, unit.number)}
          >
            <polygon points={unit.points} />
            {!showSurvey && <text x={unit.center[0]} y={unit.center[1]} aria-hidden="true">{unit.number}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function UnitDetails({ unit, actionRadius, actionClassName, detailsRef }) {
  const details = inventory[unit?.number];

  return (
    <Paper component="aside" ref={detailsRef} className={styles.details} bg="white" radius="lg" withBorder p="xl">
      <div aria-live="polite">
        <Text className={styles.phaseLabel} size="sm">Phase 1A</Text>
        <Title order={3}>{unit ? `Unit ${unit.number}` : 'Choose a unit'}</Title>
        {unit && (
          <>
            <Badge variant="default" size="md" className={styles.status}>
              {details?.status ?? 'Status to be confirmed'}
            </Badge>
            <dl className={styles.properties}>
              <div><dt>Area</dt><dd>{details?.areaM2 ? `${numberFormat.format(details.areaM2)} m²` : 'To be confirmed'}</dd></div>
              <div><dt>Frontage</dt><dd>{details?.frontageM ? `${numberFormat.format(details.frontageM)} m` : 'To be confirmed'}</dd></div>
              <div><dt>Price</dt><dd>{details?.priceCad ? `$${numberFormat.format(details.priceCad)} CAD` : 'To be announced'}</dd></div>
            </dl>
          </>
        )}
      </div>
      {unit ? (
        <Button
          component="a"
          href={`#/contact?unit=${unit.number}`}
          size="md"
          radius={actionRadius}
          className={actionClassName}
        >
          Ask about unit {unit.number}
        </Button>
      ) : (
        <Text className={styles.muted}>Select a lot on the plan or search by unit number to see its details.</Text>
      )}
    </Paper>
  );
}

export default function SitePlan({ actionRadius, actionClassName }) {
  const [view, setView] = useState('phase');
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [showSurvey, setShowSurvey] = useState(false);
  const detailsRef = useRef(null);
  const selected = units.find(({ number }) => number === selectedNumber);

  function selectUnit(number, scrollToDetails = true) {
    setSelectedNumber(number);
    if (number && scrollToDetails && window.matchMedia('(width < 56rem)').matches) {
      requestAnimationFrame(() => detailsRef.current?.scrollIntoView({ block: 'nearest' }));
    }
  }

  return (
    <section className={styles.section} aria-labelledby="site-plan-heading">
      <Title order={2} id="site-plan-heading">Explore the site plan</Title>
      <div className={styles.views} aria-label="Site plan view" role="group">
        <Button variant="default" aria-pressed={view === 'phase'} onClick={() => setView('phase')}>Phase 1A</Button>
        <Button variant="default" aria-pressed={view === 'whole'} onClick={() => setView('whole')}>Whole site</Button>
      </div>
      {view === 'phase' ? (
        <div className={styles.layout}>
          <Paper className={styles.mapCard} bg="white" radius="lg" withBorder>
            <div className={styles.toolbar}>
              <Select
                label="Find a unit"
                placeholder="Search by unit number"
                searchable
                clearable
                nothingFoundMessage="No matching unit"
                maxDropdownHeight={260}
                data={options}
                value={selected ? String(selected.number) : null}
                onChange={(value) => selectUnit(value ? Number(value) : null)}
              />
              <div className={styles.zoom} role="group" aria-label="Map zoom">
                <ActionIcon
                  variant="default"
                  size="lg"
                  aria-label="Zoom in"
                  disabled={zoom >= 2}
                  onClick={() => setZoom((level) => Math.min(2, level + 0.5))}
                >+</ActionIcon>
                <ActionIcon
                  variant="default"
                  size="lg"
                  aria-label="Zoom out"
                  disabled={zoom === 1}
                  onClick={() => setZoom((level) => Math.max(1, level - 0.5))}
                >−</ActionIcon>
                <Button variant="default" onClick={() => setZoom(1)}>Reset</Button>
              </div>
            </div>
            <UnitPlan selected={selected} zoom={zoom} showSurvey={showSurvey} onSelect={selectUnit} />
            <div className={styles.source}>
              <Button variant="default" size="sm" aria-pressed={showSurvey} onClick={() => setShowSurvey(!showSurvey)}>
                {showSurvey ? 'Hide survey drawing' : 'Show survey drawing'}
              </Button>
              <Text
                component="a"
                href={`${assetBase}images/phase-1a-registered-plan-1721569.pdf`}
                size="sm"
                className={styles.caption}
              >
                Registered plan 172 1569 (PDF)
              </Text>
            </div>
          </Paper>
          <UnitDetails unit={selected} actionRadius={actionRadius} actionClassName={actionClassName} detailsRef={detailsRef} />
        </div>
      ) : (
        <Paper className={styles.wholePlan} bg="white" radius="lg" withBorder>
          <div className={styles.wholeIntro}>
            <Title order={3}>The whole site</Title>
            <Text className={styles.muted}>
              Phase 1A is registered. Future phases are proposed, including the expansion east of Phase 1A.
            </Text>
            <Button component="a" href={`${assetBase}images/whole-site-plan.webp`} variant="default" radius={actionRadius}>
              Open full site plan
            </Button>
          </div>
          <img
            className={styles.wholeImage}
            src={`${assetBase}images/whole-site-plan.webp`}
            width="1972"
            height="1689"
            alt="Whole site plan showing Phase 1A on the west side and proposed phases extending east"
            loading="lazy"
          />
        </Paper>
      )}
    </section>
  );
}
