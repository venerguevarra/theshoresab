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
      <div className={styles.landscape}>
        <div className={styles.overlay}>
          <Title order={1} className={styles.title}>
            Make room for <em>more lake days.</em>
          </Title>
          <Text className={styles.status}>More of The Shores, coming soon.</Text>
        </div>
      </div>
      <footer className={styles.footer}>
        <Text size="sm" className={styles.copyright}>
          © {new Date().getFullYear()} Richland Developments AB LTD.
        </Text>
        <Text size="xs" className={styles.rights}>All rights reserved.</Text>
      </footer>
    </main>
  );
}
