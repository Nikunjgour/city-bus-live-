import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import Navbar from './components/Navbar';
import { LanguageProvider } from './context/LanguageContext';
import DriverPage from './pages/DriverPage';
import PassengerPage from './pages/PassengerPage';

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <div className="h-dvh flex flex-col bg-slate-50">
          <Navbar />
          <Routes>
            <Route path="/" element={<PassengerPage />} />
            <Route path="/driver" element={<DriverPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </LanguageProvider>
  );
}
