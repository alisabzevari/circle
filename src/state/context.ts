import { createContext } from '@lit/context';
import type { AppStore } from './app-store';

export const appStateContext = createContext<AppStore>(Symbol('circle-app-store'));
