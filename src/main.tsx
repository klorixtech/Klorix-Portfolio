import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const win = window as {
  __PORTFOLIO_APP_BOOTED__?: boolean;
  __PORTFOLIO_ROOT_MOUNTED__?: boolean;
};
win.__PORTFOLIO_APP_BOOTED__ = true;

if (!win.__PORTFOLIO_ROOT_MOUNTED__) {
  win.__PORTFOLIO_ROOT_MOUNTED__ = true;
  createRoot(document.getElementById('root')!).render(<App />);
}
