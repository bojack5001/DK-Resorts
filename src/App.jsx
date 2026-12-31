
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import MobileBottomBar from './components/MobileBottomBar';
import ScrollToTop from './components/ScrollToTop';
import ScrollProgressBar from './components/motion/ScrollProgressBar';
import { PageTransition } from './components/motion/PageMotion';
import { ResortProvider } from './context/ResortContext';

// Pages
import Home from './pages/Home';
import Rooms from './pages/Rooms';
import FunctionHall from './pages/FunctionHall';
import Booking from './pages/Booking';
import Pool from './pages/Pool';
import Gallery from './pages/Gallery';
import Contact from './pages/Contact';
import Admin from './pages/Admin.jsx';
import Reception from './pages/Reception';
import MyBookings from './pages/MyBookings';
import TheAmberDining from './pages/TheAmberDining';

const queryClient = new QueryClient();

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <ResortProvider>
          <Router>
            <ScrollToTop />
            <AppContent />
          </Router>
        </ResortProvider>
      </QueryClientProvider>
    </MotionConfig>
  );
}

function AppContent() {
  const location = useLocation();
  // Hide Navbar/Footer for staff dashboards
  const isStaffPortal = location.pathname.startsWith('/admin') || location.pathname.startsWith('/reception');

  return (
    <div className="flex flex-col min-h-screen bg-cream">
      {!isStaffPortal && <ScrollProgressBar />}
      {!isStaffPortal && <Navbar />}
      <main className={`grow ${!isStaffPortal ? 'pb-16 md:pb-0' : ''}`}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PageTransition><Home /></PageTransition>} />
          <Route path="/rooms" element={<PageTransition><Rooms /></PageTransition>} />
          <Route path="/function-hall" element={<PageTransition><FunctionHall /></PageTransition>} />
          <Route path="/pool" element={<PageTransition><Pool /></PageTransition>} />
          <Route path="/swimmingpool" element={<PageTransition><Pool /></PageTransition>} />
          <Route path="/gallery" element={<PageTransition><Gallery /></PageTransition>} />
          <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
          <Route path="/booking" element={<PageTransition><Booking /></PageTransition>} />
          <Route path="/my-bookings" element={<PageTransition><MyBookings /></PageTransition>} />
          <Route path="/dining" element={<PageTransition><TheAmberDining /></PageTransition>} />
          <Route path="/grand-pavilion" element={<PageTransition><TheAmberDining /></PageTransition>} />
          <Route path="/amber-dining" element={<PageTransition><TheAmberDining /></PageTransition>} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/reception" element={<Reception />} />
        </Routes>
      </main>
      {!isStaffPortal && <Footer />}
      {!isStaffPortal && <MobileBottomBar />}
    </div>
  );
}

export default App;
