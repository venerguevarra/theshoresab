import { Badge, Button, Group, Text } from '@mantine/core';
import inventory from './phase-one-inventory.json';
import pricing from './phase-one-pricing.json';
import { phases } from './site-phase-areas.json';
import styles from './SitePlan.module.css';

const numberFormat = new Intl.NumberFormat('en-CA');
const appraisedFormat = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 });
const presaleFormat = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', minimumFractionDigits: 2 });

export function UnitInquiry({ number, actionRadius, actionClassName, mt = 'lg' }) {
  if (inventory[number]?.status === 'Sold') return null;

  return (
    <Group justify="center" mt={mt}>
      <Button component="a" href={`#/contact?unit=${number}`} radius={actionRadius} className={actionClassName}>
        Ask about unit {number}
      </Button>
    </Group>
  );
}

export function UnitFacts({ unit }) {
  const details = inventory[unit.number];
  const appraisedValue = pricing.appraisedValuesCad[unit.number];
  const sold = details?.status === 'Sold';
  // Source values are whole CAD. Multiplying by the retained percentage yields exact cents.
  const presaleCents = appraisedValue * (100 - pricing.presaleDiscountPercent);
  const areaSqFt = details?.areaM2 ? Math.round(details.areaM2 * 10.76391 / 10) * 10 : null;
  const frontageFt = details?.frontageM ? Math.round(details.frontageM / 0.3048 * 10) / 10 : null;

  return (
    <>
      {details?.status && (
        <Badge variant="default" size="md" className={styles.status} data-status={details.status === 'Sold' ? 'sold' : undefined}>
          {details.status}
        </Badge>
      )}
      {appraisedValue && !sold && (
        <div className={styles.priceSummary}>
          <Text size="xs" className={styles.priceLabel}>Calculated presale · CAD</Text>
          <Text className={styles.priceAmount}>{presaleFormat.format(presaleCents / 100)}</Text>
          <Text size="xs" className={styles.priceLabel}>Appraised value: {appraisedFormat.format(appraisedValue)}</Text>
          <Text size="xs" className={styles.priceNote}>{pricing.presaleDiscountPercent}% below appraised value.</Text>
        </div>
      )}
      <dl className={styles.properties}>
        {sold && appraisedValue && (
          <div>
            <dt>Appraised value</dt>
            <dd>{appraisedFormat.format(appraisedValue)}<span>CAD</span></dd>
          </div>
        )}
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

export function MapLegend({ id = 'site-plan-legend' }) {
  return (
    <ul id={id} className={styles.legend} aria-label="Map legend">
      <li className={styles.registeredKey}>Phase 1A</li>
      {phases.map(({ phase, colorVariable }) => (
        <li key={phase} data-phase-key={phase} style={{ '--key-color': `var(${colorVariable})` }}>Phase {phase}</li>
      ))}
      <li className={styles.soldKey}>Sold</li>
      <li className={styles.roadKey}>Road corridors</li>
      <li className={styles.waterKey}>Lake and ponds</li>
    </ul>
  );
}
