import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Latin subset covers French accents, « », œ and curly apostrophes.
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-400-italic.css';
import '@fontsource/source-sans-3/latin-600.css';
import './styles/tokens.css';
import './styles/global.css';
import { App } from './App';
import { primeSpeechOnFirstTap } from './audio/voices';

primeSpeechOnFirstTap();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
