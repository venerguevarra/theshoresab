import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button, Group, Paper, Select, Text, Title } from '@mantine/core';
import 'leaflet/dist/leaflet.css';
import SiteContext from './SiteContext';
import { MapLegend, UnitFacts, UnitInquiry } from './UnitDetails';
import units from './phase-one-units.json';
import inventory from './phase-one-inventory.json';
import { lotTransform, planBounds } from './plan-geometry';
import planStyles from './SitePlan.module.css';
import styles from './LeafletSitePlan.module.css';

const options = units.map(({ number }) => ({ value: String(number), label: `Unit ${number}` }));
const overlayBounds = [[-955, 90], [15, 1090]];

function mapCoordinate([x, y]) {
  const [a, b, c, d, e, f] = lotTransform;
  return [-(b * x + d * y + f), a * x + c * y + e];
}

function viewBounds(view, mobile) {
  const [x, y, width, height] = planBounds[view === 'phase' && mobile ? 'phaseMobile' : view];
  return [[-(y + height), x], [-y, x + width]];
}

export default function SitePlan({ actionRadius, actionClassName }) {
  const container = useRef(null);
  const map = useRef(null);
  const polygons = useRef(new Map());
  const labels = useRef(new Map());
  const popup = useRef(null);
  const currentView = useRef('phase');
  const resetCamera = useRef(null);
  const positionPopup = useRef(null);
  const [popupContent, setPopupContent] = useState(null);
  const [overlay, setOverlay] = useState(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState('phase');
  const [selectedNumber, setSelectedNumber] = useState(null);
  const selected = units.find(({ number }) => number === selectedNumber);

  useEffect(() => {
    let cancelled = false;
    let resizeObserver;
    let popupObserver;
    let instance;

    async function initialize() {
      const { default: L } = await import('leaflet');
      if (cancelled) return;
      const host = container.current;
      const colors = getComputedStyle(host);
      const color = (name) => colors.getPropertyValue(name).trim();
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      instance = L.map(host, {
        crs: L.CRS.Simple,
        minZoom: -3,
        maxZoom: 4,
        zoomSnap: 0,
        zoomDelta: 0.5,
        scrollWheelZoom: false,
        zoomAnimation: !reducedMotion,
        fadeAnimation: !reducedMotion,
        maxBoundsViscosity: 1,
      });
      map.current = instance;
      instance.zoomControl.setPosition('topright');
      resetCamera.current = (nextView) => {
        const bounds = L.latLngBounds(viewBounds(nextView, host.clientWidth < 600));
        instance.setMaxBounds(null);
        instance.setMinZoom(-4);
        instance.setMaxZoom(6);
        instance.fitBounds(bounds, { padding: [0, 0], animate: false });
        const minimum = instance.getZoom();
        instance.setMinZoom(minimum);
        instance.setMaxZoom(minimum + 2);
        instance.setMaxBounds(bounds);
      };
      resetCamera.current('phase');
      instance.attributionControl.setPrefix(false);
      instance.attributionControl.addAttribution('Site plan: The Shores at Lake Isle');
      const popupHost = document.createElement('div');
      popupHost.id = 'lot-details-popup';
      const popupWidth = () => Math.max(180, Math.min(320, host.clientWidth - 48));
      popup.current = L.popup({ maxWidth: popupWidth(), minWidth: Math.min(260, popupWidth()), autoPan: false }).setContent(popupHost);
      setPopupContent(popupHost);
      instance.on('popupclose', () => setSelectedNumber(null));
      positionPopup.current = () => {
        const active = popup.current;
        if (!active?.isOpen()) return;
        active.options.offset = L.point(0, 7);
        active.update();
        const element = active.getElement();
        const card = element.getBoundingClientRect();
        const frame = host.getBoundingClientRect();
        const dx = Math.max(frame.left + 12 - card.left, Math.min(0, frame.right - 12 - card.right));
        const dy = Math.max(frame.top + 12 - card.top, Math.min(0, frame.bottom - 12 - card.bottom));
        element.toggleAttribute('data-shifted', Math.abs(dx) > .5 || Math.abs(dy) > .5 || card.bottom > frame.bottom - 20);
        if (dx || dy) {
          active.options.offset = L.point(dx, 7 + dy);
          active.update();
        }
      };
      instance.on('move zoomend', () => positionPopup.current?.());
      popup.current.on('add', () => positionPopup.current?.());
      popupObserver = new ResizeObserver(() => positionPopup.current?.());
      popupObserver.observe(popupHost);

      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '90 -15 1000 970');
      svg.setAttribute('aria-hidden', 'true');
      svg.classList.add(styles.overlay);
      L.svgOverlay(svg, overlayBounds).addTo(instance);
      setOverlay(svg);

      units.forEach((unit) => {
        const sold = inventory[unit.number]?.status === 'Sold';
        const points = unit.points.split(' ').map((point) => mapCoordinate(point.split(',').map(Number)));
        const polygon = L.polygon(points, {
          color: '#ffffff',
          weight: 1,
          opacity: 1,
          fillColor: color(sold ? '--map-sold' : '--map-lot'),
          fillOpacity: 1,
          smoothFactor: 0,
        }).addTo(instance);
        polygon.on('click', () => setSelectedNumber(unit.number));
        polygon.bindTooltip(`Unit ${unit.number}${sold ? ' · Sold' : ''}`, { direction: 'top' });
        const element = polygon.getElement();
        element.setAttribute('data-leaflet-unit', unit.number);
        element.setAttribute('role', 'button');
        element.setAttribute('tabindex', unit.number === 1 ? '0' : '-1');
        element.setAttribute('aria-controls', 'lot-details-popup');
        element.setAttribute('aria-label', `Select unit ${unit.number}${sold ? ', sold' : ''}`);
        element.addEventListener('keydown', (event) => {
          const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
          if (step || event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            event.stopPropagation();
            const nextNumber = event.key === 'Home' ? 1 : event.key === 'End' ? 77 : ((unit.number - 1 + step + 77) % 77) + 1;
            polygons.current.forEach((shape, number) => shape.getElement().setAttribute('tabindex', number === nextNumber ? '0' : '-1'));
            const next = polygons.current.get(nextNumber);
            instance.panInside(next.getBounds().getCenter(), { padding: [32, 32], animate: false });
            next.getElement().focus({ preventScroll: true });
            return;
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            event.stopPropagation();
            setSelectedNumber(unit.number);
          }
        });
        polygons.current.set(unit.number, polygon);
        const label = L.marker(mapCoordinate(unit.center), {
          interactive: false,
          keyboard: false,
          icon: L.divIcon({ className: styles.lotLabel, html: String(unit.number), iconSize: [16, 16], iconAnchor: [8, 8] }),
        }).addTo(instance);
        labels.current.set(unit.number, label);
      });

      const updateLabels = () => {
        host.dataset.labels = instance.getZoom() >= -0.75 ? 'visible' : 'hidden';
        host.style.setProperty('--lot-label-size', `${Math.min(22, Math.max(10, 8 * 2 ** instance.getZoom()))}px`);
      };
      instance.on('zoomend', updateLabels);
      instance.on('focus', () => instance.scrollWheelZoom.enable());
      instance.on('blur', () => instance.scrollWheelZoom.disable());
      instance.on('keydown', ({ originalEvent }) => {
        if (originalEvent.key === 'Escape') instance.closePopup();
      });
      updateLabels();
      resizeObserver = new ResizeObserver(() => {
        instance.closePopup();
        instance.invalidateSize({ pan: false });
        resetCamera.current(currentView.current);
        popup.current.options.maxWidth = popupWidth();
        popup.current.options.minWidth = Math.min(260, popupWidth());
        if (popup.current.isOpen()) popup.current.update();
      });
      resizeObserver.observe(host);
      setReady(true);
    }

    initialize().catch((error) => {
      if (!cancelled) {
        console.error('Site plan could not initialize.', error);
        instance?.remove();
        instance = null;
        map.current = null;
        setFailed(true);
      }
    });

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      popupObserver?.disconnect();
      instance?.remove();
      map.current = null;
      popup.current = null;
      resetCamera.current = null;
      positionPopup.current = null;
      polygons.current.clear();
      labels.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const colors = getComputedStyle(container.current);
    units.forEach(({ number }) => {
      const active = selectedNumber === number;
      const sold = inventory[number]?.status === 'Sold';
      const polygon = polygons.current.get(number);
      polygon.setStyle({
        fillColor: colors.getPropertyValue(sold ? '--map-sold' : active ? '--gold' : '--map-lot').trim(),
        color: active ? colors.getPropertyValue('--ink').trim() : '#ffffff',
        weight: active ? 2 : 1,
      });
      polygon.getElement().setAttribute('aria-pressed', String(active));
      polygon.getElement().setAttribute('aria-expanded', String(active));
      polygon.getElement().setAttribute('tabindex', number === (selectedNumber ?? 1) ? '0' : '-1');
      labels.current.get(number)?.getElement()?.classList.toggle(styles.activeLabel, active && !sold);
    });
    if (selectedNumber) {
      popup.current.setLatLng(polygons.current.get(selectedNumber).getBounds().getCenter()).openOn(map.current);
      positionPopup.current?.();
    } else {
      map.current.closePopup();
    }
  }, [selectedNumber, ready]);

  function fitView(nextView) {
    map.current?.closePopup();
    setSelectedNumber(null);
    currentView.current = nextView;
    setView(nextView);
    resetCamera.current?.(nextView);
  }

  function findUnit(value) {
    const number = value ? Number(value) : null;
    setSelectedNumber(number);
    const polygon = polygons.current.get(number);
    if (polygon) map.current.fitBounds(polygon.getBounds(), { maxZoom: 2, padding: [48, 48], animate: false });
  }

  return (
    <Paper component="section" aria-labelledby="site-plan-heading" withBorder radius="lg" className={`${planStyles.section} ${styles.section}`}>
      <div className={styles.heading}>
        <Title order={1} id="site-plan-heading">Find your lot</Title>
        <Text id="leaflet-help" size="sm">Drag or pinch to explore. Select a lot or use the unit finder for details.</Text>
      </div>
      <div className={styles.toolbar}>
        <Group gap="xs" role="group" aria-label="Site plan view">
          <Button aria-pressed={view === 'phase'} variant={view === 'phase' ? 'filled' : 'default'} radius={actionRadius} disabled={!ready} onClick={() => fitView('phase')}>Phase 1A</Button>
          <Button aria-pressed={view === 'whole'} variant={view === 'whole' ? 'filled' : 'default'} radius={actionRadius} disabled={!ready} onClick={() => fitView('whole')}>Whole site</Button>
        </Group>
        <Group gap="sm" className={styles.actions}>
          <Select
          aria-label="Find a unit"
          placeholder="Find a unit"
          className={styles.finder}
          data={options}
          searchable
          clearable
          disabled={!ready}
          value={selectedNumber ? String(selectedNumber) : null}
          onChange={findUnit}
          nothingFoundMessage="No matching unit"
          />
          <Button variant="subtle" disabled={!ready} onClick={() => { setSelectedNumber(null); fitView(view); }}>Reset view</Button>
        </Group>
      </div>
      <MapLegend id="leaflet-legend" view={view} />
      <Text size="xs" className={styles.note}>{view === 'phase' ? 'Registered Phase 1A lots with illustrative road and landscape context.' : 'Illustrative plan and trees. Phases 1B–4 and road corridors are proposed.'}</Text>
      {!ready && <Text role={failed ? 'alert' : 'status'} size="sm">{failed ? <>The site plan could not load. Please refresh or <a href="#/contact">contact us for lot details</a>.</> : 'Loading site plan…'}</Text>}
      <div ref={container} data-view={view} className={styles.map} role="region" aria-label="Interactive site plan" aria-describedby="leaflet-help leaflet-legend" aria-busy={!ready} />
      {overlay && createPortal(<SiteContext view={view} />, overlay)}
      {selected && popupContent && createPortal(
        <aside aria-label="Unit details" className={styles.details}>
          <Group justify="space-between" gap="sm" mb="sm">
            <Title order={3} aria-live="polite">Unit {selected.number}</Title>
          </Group>
          <UnitFacts unit={selected} />
          <UnitInquiry number={selected.number} actionRadius={actionRadius} actionClassName={actionClassName} mt="md" />
        </aside>, popupContent
      )}
    </Paper>
  );
}
