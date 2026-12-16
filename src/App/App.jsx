import { Text, Title } from '@mantine/core';
import styles from './App.module.css';

export default function App() {
  return (
    <main className={styles.page}>
      <Text component="header" className={styles.brand} size="sm">THE SHORES AB</Text>
      <Title order={1} className={styles.title}>
        Under <em>construction</em>
      </Title>
      <div className={styles.landscape} aria-hidden="true" />
    </main>
  );
}
