import './styles/tokens.css';
import './styles/base.css';
import './components/app-shell';
import { initServiceWorker } from './pwa/register-sw';

const root = document.querySelector('#app');
if (!root) {
  throw new Error('Missing #app root element');
}
const shell = document.createElement('app-shell');
root.append(shell);
initServiceWorker(shell.store);
