import { createRoot } from 'react-dom/client';
import { createTheme, MantineProvider, Modal, Title } from '@mantine/core';
import '@mantine/core/styles.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import App from './App/App';

const theme = createTheme({
  colors: {
    shores: ['#edf3fa', '#dce7f2', '#bdcfe4', '#9ab4d3', '#7496bf',
      '#527eae', '#356294', '#234b76', '#1a365d', '#112640'],
  },
  primaryColor: 'shores',
  primaryShade: 8,
  fontFamily: '"DM Sans", sans-serif',
  fontSizes: { xs: '0.875rem', sm: '1rem', md: '1.125rem', lg: '1.25rem', xl: '1.375rem' },
  headings: {
    fontFamily: '"Cormorant Garamond", Georgia, serif',
    fontWeight: '600',
    sizes: {
      h1: { fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', lineHeight: '1.12' },
      h2: { fontSize: 'clamp(1.625rem, 2.7vw, 2.125rem)', lineHeight: '1.2' },
      h3: { fontSize: '1.375rem', lineHeight: '1.25' },
    },
  },
  components: {
    Title: Title.extend({ styles: { root: { fontVariantNumeric: 'lining-nums' } } }),
    Modal: Modal.extend({
      styles: {
        title: {
          color: 'var(--mantine-color-shores-8)',
          fontFamily: 'var(--mantine-font-family-headings)',
          fontSize: 'var(--mantine-h2-font-size)',
          fontWeight: 'var(--mantine-h2-font-weight)',
          lineHeight: 'var(--mantine-h2-line-height)',
          fontVariantNumeric: 'lining-nums',
        },
      },
    }),
  },
});

createRoot(document.getElementById('root')).render(
  <MantineProvider theme={theme} forceColorScheme="light">
    <App />
  </MantineProvider>
);
