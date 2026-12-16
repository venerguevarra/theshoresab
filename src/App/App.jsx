import { Text, Title } from '@mantine/core';
import styles from './App.module.css';

export default function App() {
  return (
    <main className={styles.page}>
      <header className={styles.brand}>
        <img src="/download.png" alt="" width="240" height="202" />
        <div>
          <Text className={styles.name}>THE SHORES</Text>
          <Text className={styles.location}>AT LAKE ISLE</Text>
        </div>
      </header>
      <div className={styles.intro}>
        <Title order={1} className={styles.title}>
          Make room for <em>more lake days.</em>
        </Title>
        <Text className={styles.status}>New website coming soon</Text>
      </div>
      <div className={styles.landscape} aria-hidden="true" />
      <footer className={styles.footer}>
        <Text size="sm">© {new Date().getFullYear()} Richland Developments AB LTD. All rights reserved.</Text>
        <Text component="address" size="sm" className={styles.address}>
          20612 98th Ave. NW, Edmonton, Alberta T5T 4V9
        </Text>
      </footer>
    </main>
  );
}
