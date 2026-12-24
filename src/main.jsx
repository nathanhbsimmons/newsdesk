import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import AuthGate from './AuthGate.jsx';
import NewsDesk from './NewsDesk.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AuthGate>
      <NewsDesk />
    </AuthGate>
  </StrictMode>
);
