import {createRoot} from 'react-dom/client';
import App from './app/App.tsx';
import './index.css';
import { initAuthStorage } from './shared/authStorage';
import { initNativeShell, hideSplashSoon } from './native/nativeShell';

// On Android/iOS the session token lives in the Keychain/Keystore, which is
// async, so it is loaded before the first render. On the web this resolves
// immediately. A hard deadline guarantees the app always renders.
let started = false;
function start() {
  if (started) return;
  started = true;
  try {
    createRoot(document.getElementById('root')!).render(<App />);
  } finally {
    initNativeShell().catch(() => undefined);
  }
}

initAuthStorage().catch(() => undefined).finally(start);
setTimeout(start, 5000);
// Never leave the native splash up, even if something above fails.
hideSplashSoon(6000);
