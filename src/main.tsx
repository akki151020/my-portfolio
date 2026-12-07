import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const fontsPreload = document.getElementById('google-fonts-preload') as HTMLLinkElement | null;
if (fontsPreload && fontsPreload.rel === 'preload') {
  fontsPreload.rel = 'stylesheet';
}

createRoot(document.getElementById('root')!).render(<App />);
