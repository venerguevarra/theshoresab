import { createRoot } from 'react-dom/client';
import { createTheme, MantineProvider } from '@mantine/core';
import '@mantine/core/styles.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-700.css';
import App from './App/App';

const theme = createTheme({
  fontFamily: '"DM Sans", sans-serif',
  headings: { fontFamily: 'Georgia, serif', fontWeight: '400' },
});

createRoot(document.getElementById('root')).render(
  <MantineProvider theme={theme} defaultColorScheme="auto">
    <App />
  </MantineProvider>
);
