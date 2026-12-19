import { useRef, useState } from 'react';
import { ActionIcon, Badge, Button, Group, Modal, Paper, Select, Tabs, Text, ThemeIcon, Title } from '@mantine/core';
import { useHotkeys, useMediaQuery, useTimeout } from '@mantine/hooks';
import units from './phase-one-units.json';
import inventory from './phase-one-inventory.json';
import SiteContext from './SiteContext';
import styles from './SitePlan.module.css';

const assetBase = import.meta.env.BASE_URL;
const planBounds = {
  whole: [100, 24, 950, 895],
  phase: [110, 48, 510, 525],
  phaseMobile: [110, 48, 385, 615],
};
const planViews = [{ value: 'phase', label: 'Phase 1A' }, { value: 'whole', label: 'Whole site' }];
const drawings = {
  whole: { title: 'Original whole-site drawing', image: 'whole-site-plan.webp', pdf: 'whole-site-plan-2025.pdf' },
};
// Align the registered Phase 1A trace to the north-up whole-site drawing.
const lotTransform = [0.27867, -0.01102, 0.00898, 0.27533, 130.42, 74.02];
const options = units.map(({ number }) => ({ value: String(number), label: `Unit ${number}` }));
const numberFormat = new Intl.NumberFormat('en-CA');

function unitAreaSqFt(areaM2) {
  return areaM2 ? Math.round(areaM2 * 10.76391 / 10) * 10 : null;
}

function fitsAreaLabel(unit, label) {
  const polygon = unit.points.split(/\s+/u).map((point) => point.split(',').map(Number));
  const [x, y] = unit.center;
  const halfWidth = label.length * 4.2;
  const corners = [[x - 16, y - 24], [x + 16, y - 24], [x - 16, y], [x + 16, y],
    [x - halfWidth, y + 2], [x + halfWidth, y + 2], [x - halfWidth, y + 22], [x + halfWidth, y + 22]];

  return corners.every(([pointX, pointY]) => {
    let inside = false;
    for (let current = 0, previous = polygon.length - 1; current < polygon.length; previous = current++) {
      const [a, b] = polygon[current];
      const [c, d] = polygon[previous];
      if ((b > pointY) !== (d > pointY) && pointX < (c - a) * (pointY - b) / (d - b) + a) inside = !inside;
    }
    return inside;
  });
}

function planViewport(bounds, selected, zoom) {
  const [x, y, width, height] = bounds;
  const [a, b, c, d, e, f] = lotTransform;
  const [lotX, lotY] = selected?.center ?? [];
  const centerX = selected ? a * lotX + c * lotY + e : 265;
  const centerY = selected ? b * lotX + d * lotY + f : 275;
  const visibleWidth = width / zoom;
  const visibleHeight = height / zoom;
  const left = Math.max(x, Math.min(x + width - visibleWidth, centerX - visibleWidth / 2));
  const top = Math.max(y, Math.min(y + height - visibleHeight, centerY - visibleHeight / 2));
  return [left, top, visibleWidth, visibleHeight].join(' ');
}

function UnitPlan({ view, selected, zoom, wide, onSelect, actionRadius, actionClassName }) {
  const bounds = view === 'phase' && !wide ? planBounds.phaseMobile : planBounds[view];
  const showAreaLabels = wide && view === 'phase' && zoom > 1;
  const map = useRef(null);
  const previewElement = useRef(null);
  const [preview, setPreview] = useState(null);
  const visiblePreview = wide && preview?.zoom === zoom && preview.view === view ? preview : null;
  const { start: scheduleHide, clear: cancelHide } = useTimeout(() => {
    const popup = previewElement.current;
    const plot = map.current?.querySelector(`[data-unit="${preview?.unit.number}"]`);
    if (popup?.contains(document.activeElement) || popup?.matches(':hover') || plot?.matches(':hover')) return;
    setPreview(null);
  }, 180);

  function dismissPreview() {
    cancelHide();
    setPreview(null);
  }

  useHotkeys([['Escape', dismissPreview, { preventDefault: false }]]);

  function previewUnit(event, unit) {
    if (!wide || event.pointerType !== 'mouse') return;
    cancelHide();
    const frame = map.current.parentElement.getBoundingClientRect();
    const plot = event.currentTarget.getBoundingClientRect();
    const onLeft = plot.left + plot.width / 2 > frame.left + frame.width / 2;
    setPreview({
      unit,
      zoom,
      view,
      x: (onLeft ? plot.left : plot.right) - frame.left,
      y: plot.top + plot.height / 2 - frame.top,
      onLeft,
    });
  }

  function openUnit(number) {
    dismissPreview();
    onSelect(number);
  }

  function handleKey(event, number) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openUnit(number);
      return;
    }

    const offsets = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
    if (!Object.hasOwn(offsets, event.key)) return;
    event.preventDefault();
    const next = Math.max(1, Math.min(units.length, number + offsets[event.key]));
    dismissPreview();
    onSelect(next, false);
    map.current.querySelector(`[data-unit="${next}"]`)?.focus();
  }

  const drawing = (
    <svg
      ref={map}
      className={styles.unitPlan}
      data-view={view}
      data-zoom={zoom}
      style={{ '--map-ratio': `${bounds[2]} / ${bounds[3]}` }}
      viewBox={planViewport(bounds, selected, zoom)}
      role="group"
      aria-label="Phase 1A unit map"
      aria-describedby="site-plan-instructions site-plan-legend"
    >
      <desc id="sold-unit-description">Sold</desc>
      <SiteContext view={view} wide={wide} />
      <g transform={`matrix(${lotTransform.join(' ')})`}>
        {units.map((unit) => {
          const isSelected = selected?.number === unit.number;
          const isSold = inventory[unit.number]?.status === 'Sold';
          const areaSqFt = unitAreaSqFt(inventory[unit.number]?.areaM2);
          const areaLabel = areaSqFt ? `≈${numberFormat.format(areaSqFt)} ft²` : '';
          const showArea = showAreaLabels && areaLabel && fitsAreaLabel(unit, areaLabel);
          return (
            <g
              key={unit.number}
              data-unit={unit.number}
              data-status={isSold ? 'sold' : undefined}
              data-area-label={showArea || undefined}
              className={styles.plot}
              role="button"
              aria-label={`Select unit ${unit.number}`}
              aria-describedby={isSold ? 'sold-unit-description' : undefined}
              aria-pressed={isSelected}
              aria-haspopup={wide ? undefined : 'dialog'}
              tabIndex={unit.number === (selected?.number ?? 1) ? 0 : -1}
              onPointerEnter={(event) => previewUnit(event, unit)}
              onPointerLeave={() => scheduleHide()}
              onClick={() => openUnit(unit.number)}
              onKeyDown={(event) => handleKey(event, unit.number)}
            >
              <polygon points={unit.points} />
              <text className={styles.plotNumber} x={unit.center[0]} y={unit.center[1]} aria-hidden="true">{unit.number}</text>
              {showArea && (
                <text className={styles.plotArea} x={unit.center[0]} y={unit.center[1] + 12} aria-hidden="true">{areaLabel}</text>
              )}
            </g>
          );
        })}
      </g>
    </svg>
  );

  return (
    <div className={styles.mapFrame} onPointerLeave={() => scheduleHide()}>
      {drawing}
      {visiblePreview && (
        <Paper
          ref={previewElement}
          role="group"
          aria-label={`Unit ${visiblePreview.unit.number} quick details`}
          className={styles.preview}
          data-side={visiblePreview.onLeft ? 'left' : 'right'}
          style={{ '--plot-x': `${visiblePreview.x}px`, '--plot-y': `${visiblePreview.y}px` }}
          bg="white"
          p="sm"
          withBorder
          shadow="md"
          onPointerEnter={cancelHide}
          onPointerLeave={() => scheduleHide()}
          onFocus={cancelHide}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) scheduleHide();
          }}
        >
          <Title order={3}>{`Unit ${visiblePreview.unit.number}`}</Title>
          <UnitFacts unit={visiblePreview.unit} />
          <UnitInquiry number={visiblePreview.unit.number} actionRadius={actionRadius} actionClassName={actionClassName} mt="sm" />
        </Paper>
      )}
    </div>
  );
}

function UnitInquiry({ number, actionRadius, actionClassName, mt = 'lg' }) {
  if (inventory[number]?.status === 'Sold') return null;

  return (
    <Group justify="center" mt={mt}>
      <Button component="a" href={`#/contact?unit=${number}`} radius={actionRadius} className={actionClassName}>
        Ask about unit {number}
      </Button>
    </Group>
  );
}

function UnitFacts({ unit }) {
  const details = inventory[unit.number];
  const areaSqFt = unitAreaSqFt(details?.areaM2);
  const frontageFt = details?.frontageM ? Math.round(details.frontageM / 0.3048 * 10) / 10 : null;

  return (
    <>
      {details?.status && (
        <Badge variant="default" size="md" className={styles.status} data-status={details.status === 'Sold' ? 'sold' : undefined}>
          {details.status}
        </Badge>
      )}
      <dl className={styles.properties}>
        <div>
          <dt>Approx. area</dt>
          <dd>{areaSqFt ? <>{numberFormat.format(areaSqFt)} sq ft<span>{numberFormat.format(details.areaM2)} m²</span></> : 'To be confirmed'}</dd>
        </div>
        <div>
          <dt>Approx. frontage</dt>
          <dd>{frontageFt ? <>{numberFormat.format(frontageFt)} ft<span>{numberFormat.format(details.frontageM)} m</span></> : 'To be confirmed'}</dd>
        </div>
      </dl>
    </>
  );
}

export default function SitePlan({ actionRadius, actionClassName }) {
  const wide = useMediaQuery('(min-width: 56rem)');
  const [view, setView] = useState('phase');
  const [selectedNumber, setSelectedNumber] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [drawing, setDrawing] = useState(null);
  const [drawingOpen, setDrawingOpen] = useState(false);
  const selected = units.find(({ number }) => number === selectedNumber);
  const showSidePanel = wide && Boolean(selected);

  function selectUnit(number, openDetails = true) {
    setSelectedNumber(number);
    if (number && openDetails && !wide) setDetailsOpen(true);
  }

  function changeView(nextView) {
    if (nextView === view) return;
    setView(nextView);
    setZoom(1);
  }

  function resetMap() {
    setZoom(1);
    setSelectedNumber(null);
    setDetailsOpen(false);
  }

  function openDrawing(nextDrawing) {
    setDrawing(nextDrawing);
    setDrawingOpen(true);
  }

  const inquiry = selected && (
    <UnitInquiry number={selected.number} actionRadius={actionRadius} actionClassName={actionClassName} />
  );

  const mapPanel = (
    <>
      <div className={styles.mapGuide}>
        <div className={styles.mapHint}>
          <ThemeIcon variant="default" radius="xl" size={20} className={styles.infoIcon} aria-hidden="true">i</ThemeIcon>
          <Text id="site-plan-instructions" size="sm">Select a numbered lot to view its details.</Text>
        </div>
        <ul id="site-plan-legend" className={styles.legend} aria-label="Map legend">
          <li className={styles.registeredKey}>Phase 1A</li>
          <li className={styles.soldKey}>Sold</li>
          <li className={styles.proposedKey}>Future Development</li>
          <li className={styles.waterKey}>Lake and ponds</li>
        </ul>
      </div>
      <UnitPlan
        view={view}
        selected={selected}
        zoom={zoom}
        wide={wide}
        onSelect={selectUnit}
        actionRadius={actionRadius}
        actionClassName={actionClassName}
      />
      {view === 'whole' && (
        <div className={styles.references}>
          <Button variant="default" radius={actionRadius} aria-haspopup="dialog" onClick={() => openDrawing(drawings.whole)}>
            View whole-site drawing
          </Button>
        </div>
      )}
    </>
  );

  return (
    <Paper component="section" className={styles.section} aria-labelledby="lots-heading" radius="lg" withBorder>
      <Tabs value={view} onChange={changeView} keepMounted={false} unstyled>
        <header className={styles.header}>
          <Title order={1} id="lots-heading">Find your lot</Title>
        </header>
        <div className={styles.content}>
          <div className={styles.layout} data-details={showSidePanel || undefined}>
            <div className={styles.mapContent}>
              <div className={styles.toolbar}>
                <Tabs.List className={styles.views} aria-label="Site plan view">
                  {planViews.map(({ value, label }) => <Tabs.Tab key={value} value={value}>{label}</Tabs.Tab>)}
                </Tabs.List>
                <div className={styles.mapActions}>
                  <Select
                    aria-label="Find a unit"
                    placeholder="Find a unit"
                    className={styles.unitFinder}
                    classNames={{ input: styles.unitInput }}
                    size="md"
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
                      size="2.625rem"
                      aria-label="Zoom in"
                      disabled={zoom >= 2}
                      onClick={() => setZoom((level) => Math.min(2, level + 0.5))}
                    >+</ActionIcon>
                    <ActionIcon
                      variant="default"
                      size="2.625rem"
                      aria-label="Zoom out"
                      disabled={zoom === 1}
                      onClick={() => setZoom((level) => Math.max(1, level - 0.5))}
                    >−</ActionIcon>
                    <Button variant="default" size="md" px="sm" disabled={zoom === 1 && !selected} onClick={resetMap}>Reset</Button>
                  </div>
                </div>
              </div>
              {planViews.map(({ value }) => (
                <Tabs.Panel key={value} value={value}>{mapPanel}</Tabs.Panel>
              ))}
            </div>
            {showSidePanel && (
              <Paper component="aside" aria-label="Unit details" className={styles.details} radius="lg" p="md" bg="gray.0">
                <div aria-live="polite">
                  <Title order={2}>Unit {selected.number}</Title>
                  <UnitFacts unit={selected} />
                </div>
                {inquiry}
              </Paper>
            )}
          </div>
        </div>
      </Tabs>
      <Modal
        opened={!wide && detailsOpen && Boolean(selected)}
        onClose={() => setDetailsOpen(false)}
        title={selected ? `Phase 1A · Unit ${selected.number}` : undefined}
        centered
        size="sm"
        radius="lg"
        styles={{ inner: { insetInline: 0 } }}
        closeButtonProps={{ 'aria-label': 'Close unit details' }}
        withinPortal={false}
      >
        {selected && (
          <>
            <UnitFacts unit={selected} />
            {inquiry}
          </>
        )}
      </Modal>
      <Modal.Root
        opened={drawingOpen}
        onClose={() => setDrawingOpen(false)}
        centered
        size="64rem"
        radius="lg"
        styles={{ inner: { insetInline: 0 } }}
        withinPortal={false}
      >
        <Modal.Overlay />
        {drawing && (
          <Modal.Content>
            <Modal.Header className={styles.drawingHeader}>
              <Modal.Title>{drawing.title}</Modal.Title>
              <div className={styles.drawingDownload}>
                <Button component="a" download href={`${assetBase}images/${drawing.pdf}`} radius={actionRadius} className={actionClassName}>
                  Download PDF
                </Button>
              </div>
              <Modal.CloseButton className={styles.drawingClose} aria-label="Close drawing preview" />
            </Modal.Header>
            <Modal.Body>
              <img className={styles.drawingPreview} src={`${assetBase}images/${drawing.image}`} alt={drawing.title} />
            </Modal.Body>
          </Modal.Content>
        )}
      </Modal.Root>
    </Paper>
  );
}
