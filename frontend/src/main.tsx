import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { App as AntApp, ConfigProvider } from 'antd';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './styles.css';

const queryClient = new QueryClient();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#444f62',
          colorInfo: '#444f62',
          colorLink: '#3d475a',
          colorText: '#1f2733',
          colorTextSecondary: '#5b6678',
          colorBgLayout: '#eceff3',
          colorBgBase: '#ffffff',
          colorBorder: '#d2d7df',
          colorSuccess: '#4e596d',
          colorWarning: '#616d81',
          colorError: '#3f485a',
          borderRadius: 14,
          fontFamily: 'Manrope, Sora, sans-serif',
        },
        components: {
          Layout: {
            siderBg: '#1f2632',
            triggerBg: '#1f2632',
            bodyBg: '#eceff3',
          },
          Menu: {
            darkItemBg: '#1f2632',
            darkItemSelectedBg: '#4b5568',
            darkItemColor: 'rgba(235, 239, 245, 0.9)',
            darkItemSelectedColor: '#ffffff',
          },
          Card: {
            borderRadiusLG: 18,
          },
        },
      }}
    >
      <AntApp>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </QueryClientProvider>
      </AntApp>
    </ConfigProvider>
  </React.StrictMode>,
);
