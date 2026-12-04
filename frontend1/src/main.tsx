import {createRoot} from 'react-dom/client';
import App from './app/App.tsx';
import './index.css';
import { initAuthStorage } from './shared/authStorage';
import { initNativeShell } from './native/nativeShell';

// On Android/iOS the session token lives in the Keychain/Keystore, which is
// async, so it is loaded before the first render. On the web this resolves
// immediately.
initAuthStorage()
  .catch(() => undefined)
  .finally(() => {
    createRoot(document.getElementById('root')!).render(<App />);
    initNativeShell().catch(() => undefined);
  });
