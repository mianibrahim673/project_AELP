import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import App from './App.jsx';
import { PRODUCT_NAME } from './config/brand.js';
import { AuthProvider } from './context/AuthContext.jsx';
import './styles/global.css';

document.title = PRODUCT_NAME;

// All pages are in App.jsx. Only this kind of router can stop a link while something is not saved.
const router = createBrowserRouter([
  {
    path: '*',
    element: (
      <AuthProvider>
        <App />
      </AuthProvider>
    ),
  },
]);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
