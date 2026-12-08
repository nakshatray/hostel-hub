import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BedDouble,
  ShieldCheck,
  Wifi,
  Utensils,
  Bell,
  ArrowRight,
  Building2,
  GraduationCap,
  Briefcase,
  Plane,
  CreditCard
} from 'lucide-react';

import api from './api';
import BookRoom from './pages/BookRoom';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import StudentLogin from './pages/ResidentLogin';
import StudentDashboard from './pages/StudentDashboard';
import { Toaster } from 'react-hot-toast';

const ProtectedRoute = ({ children, allowedRole }) => {
  const token = localStorage.getItem('token');
  const userStr = localStorage.getItem('user');

  if (!token || !userStr) {
    return <Navigate to={`/${allowedRole}-login`} replace />;
  }

  try {

    const user = JSON.parse(userStr);

    console.log("========== AUTH DEBUG ==========");
    console.log("Stored User:", user);
    console.log("User Role:", user.role);
    console.log("Allowed Role:", allowedRole);
    console.log("Token Exists:", !!token);
    console.log("================================");

    if (allowedRole && user.role !== allowedRole) {

      console.log("❌ ROLE MISMATCH DETECTED");

      return <Navigate to="/" replace />;
    }

  } catch (e) {

    console.log("❌ AUTH ERROR:", e);

    return <Navigate to={`/${allowedRole}-login`} replace />;

  }
  return children;
};

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/book-room" element={<BookRoom />} />
        <Route path="/admin-login" element={<AdminLogin />} />
        <Route path="/resident-login" element={<StudentLogin />} />
        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resident-dashboard"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
      <Toaster position="top-right" toastOptions={{
        style: {
          background: '#1a1a2e',
          color: '#fff',
          border: '1px solid #00d4ff',
        }
      }} />
    </Router>
  );
}

function Home() {
  const [apiStatus, setApiStatus] = useState('Checking Uplink...');

  useEffect(() => {
    api
      .get('/api/health')
      .then((response) => {
        if (response.data.success) {
          setApiStatus('System Core Online 🟢');
        }
      })
      .catch(() => {
        setApiStatus('System Core Offline 🔴');
      });
  }, []);

  const roomTypes = [
    {
      title: 'Single Pod',
      price: '₹6,000 / month',
      desc: 'Private isolation pod for maximum focus. Auto-assigned to Floor 3.',
    },
    {
      title: 'Dual Sharing',
      price: '₹4,000 / month',
      desc: 'Shared pod for 2 residents. Auto-assigned to Floor 2.',
    },
    {
      title: '4 Members Quad',
      price: '₹2,500 / month',
      desc: 'Efficient shared living. Auto-assigned to Floor 1.',
    },
  ];

  const categories = [
    {
      icon: GraduationCap,
      title: 'Students',
      desc: 'Track academic semesters, verify college IDs, and connect with peers.'
    },
    {
      icon: Briefcase,
      title: 'Employees',
      desc: 'Manage shift timings, work locations, and enjoy hassle-free stays.'
    },
    {
      icon: Plane,
      title: 'Guests',
      desc: 'Temporary stays with auto-calculated dynamic rent and instant checkout.'
    }
  ];

  const facilities = [
    { icon: Wifi, title: 'Gigabit Uplink' },
    { icon: Utensils, title: 'Dynamic Mess' },
    { icon: ShieldCheck, title: 'Cyber Security' },
    { icon: CreditCard, title: 'Smart Payments' },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white overflow-hidden font-['Inter']">
      {/* Background Cyber Effects */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] h-[600px] w-[600px] bg-[#00d4ff]/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] bg-[#9d00ff]/10 blur-[120px] rounded-full" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0icmdiYSgyNTUsIDI1NSwgMjU1LCAwLjA1KSIvPjwvc3ZnPg==')] opacity-50" />
      </div>

      {/* Navbar */}
      <nav className="flex items-center justify-between px-8 py-6 border-b border-white/5 backdrop-blur-md sticky top-0 z-50 bg-[#0a0a1a]/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#00d4ff]/20 rounded-lg flex items-center justify-center border border-[#00d4ff]/50 shadow-[0_0_15px_rgba(0,212,255,0.3)]">
            <Building2 className="text-[#00d4ff]" size={24} />
          </div>
          <h1 className="text-2xl font-black text-white tracking-widest">
            HOSTEL<span className="text-[#00d4ff]">HUB</span>
          </h1>
        </div>

        <div className="hidden md:flex items-center gap-8 text-slate-300 font-bold text-sm tracking-widest uppercase">
          <a href="#system" className="hover:text-[#00d4ff] transition-colors">System</a>
          <a href="#pods" className="hover:text-[#00d4ff] transition-colors">Pods</a>
          <a href="#categories" className="hover:text-[#00d4ff] transition-colors">Categories</a>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/resident-login"
            className="px-6 py-2 rounded-md font-bold text-sm bg-white/5 text-white hover:bg-white/10 border border-white/10 transition-all uppercase tracking-wider"
          >
            Portal Login
          </Link>
          <Link
            to="/admin-login"
            className="px-6 py-2 rounded-md font-bold text-sm bg-[#00d4ff]/10 text-[#00d4ff] hover:bg-[#00d4ff] hover:text-black border border-[#00d4ff]/50 hover:shadow-[0_0_20px_#00d4ff] transition-all uppercase tracking-wider"
          >
            Admin Link
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-24 grid lg:grid-cols-2 gap-16 items-center">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
          className="space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#00d4ff]/30 bg-[#00d4ff]/10 text-[#00d4ff] text-xs font-black tracking-widest uppercase">
            <ShieldCheck size={16} />
            <span>Next-Gen Management Core v2.0</span>
          </div>

          <h1 className="text-6xl md:text-7xl font-black leading-tight text-white uppercase tracking-tight">
            Elevate Your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00d4ff] to-[#9d00ff] drop-shadow-[0_0_30px_rgba(0,212,255,0.4)]">
              Stay Matrix
            </span>
          </h1>

          <p className="text-slate-400 text-lg leading-relaxed max-w-lg">
            Experience the future of accommodation. Smart categorizations, dynamic temporary rent calculation, one-click automated billing, and live issue tracking.
          </p>

          <div className="flex flex-wrap gap-4 pt-4">
            <Link
              to="/book-room"
              className="px-8 py-4 rounded-md font-black text-black bg-[#00d4ff] hover:bg-white shadow-[0_0_25px_rgba(0,212,255,0.4)] hover:shadow-[0_0_35px_rgba(255,255,255,0.6)] transition-all uppercase tracking-widest flex items-center gap-3"
            >
              Initiate Booking <ArrowRight size={20} />
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-6 pt-10 border-t border-white/10">
            <div>
              <h3 className="text-3xl font-black text-white">100%</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Digital</p>
            </div>
            <div>
              <h3 className="text-3xl font-black text-white">3</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Categories</p>
            </div>
            <div>
              <h3 className="text-3xl font-black text-white">24/7</h3>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Uptime</p>
            </div>
          </div>
        </motion.div>

        {/* Hero Cyber Panel */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
          animate={{ opacity: 1, scale: 1, rotateX: 0 }}
          transition={{ duration: 1 }}
          className="perspective-1000"
        >
          <div className="bg-[#1a1a2e]/80 backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#00d4ff]/20 blur-3xl rounded-full" />

            <div className="flex items-center justify-between mb-8 border-b border-white/5 pb-4">
              <h2 className="text-xl font-black uppercase tracking-widest text-white">System Status</h2>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-green-400 uppercase tracking-widest">Live</span>
                <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_#22c55e]" />
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-black/40 border border-white/5 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">Payment Gateway</h3>
                  <p className="text-sm font-bold text-white mt-1">Integrated PDF Generation</p>
                </div>
                <div className="text-[#00d4ff]"><CheckCircleIcon /></div>
              </div>

              <div className="bg-black/40 border border-white/5 rounded-lg p-4 flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-400 tracking-wider">Auto Allocation</h3>
                  <p className="text-sm font-bold text-white mt-1">Floor mapped to Capacity</p>
                </div>
                <div className="text-[#00d4ff]"><CheckCircleIcon /></div>
              </div>

              <div className="bg-[#00d4ff]/10 border border-[#00d4ff]/30 rounded-lg p-4">
                <h3 className="text-xs font-black uppercase text-[#00d4ff] tracking-wider mb-2">Core API Status</h3>
                <div className="text-sm font-mono text-white flex items-center gap-2">
                  <span className="text-[#00d4ff]">&gt;</span> {apiStatus}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Resident Categories */}
      <section id="categories" className="max-w-7xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black uppercase tracking-widest text-white">Who You Are</h2>
          <p className="text-slate-400 mt-4 max-w-2xl mx-auto">Tailored profiles for every resident. The system adapts to your specific requirements.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {categories.map((cat, idx) => (
            <motion.div whileHover={{ y: -5 }} key={idx} className="bg-[#1a1a2e] border border-white/5 hover:border-[#00d4ff]/50 transition-colors p-8 rounded-xl text-center group">
              <div className="w-16 h-16 mx-auto bg-black border border-white/10 rounded-2xl flex items-center justify-center mb-6 group-hover:bg-[#00d4ff]/10 transition-colors">
                <cat.icon size={32} className="text-slate-400 group-hover:text-[#00d4ff] transition-colors" />
              </div>
              <h3 className="text-xl font-black uppercase tracking-wider mb-3">{cat.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{cat.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Pod Configurations */}
      <section id="pods" className="max-w-7xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-black uppercase tracking-widest text-white">Pod Configurations</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-8">
          {roomTypes.map((room, index) => (
            <motion.div
              whileHover={{ scale: 1.02 }}
              key={index}
              className="bg-gradient-to-b from-[#1a1a2e] to-[#0a0a1a] border border-white/10 p-8 rounded-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-6 opacity-10 pointer-events-none">
                <span className="text-8xl font-black">{index + 1}</span>
              </div>

              <BedDouble className="text-[#00d4ff] mb-6" size={32} />

              <h3 className="text-2xl font-black uppercase tracking-wider mb-2">{room.title}</h3>
              <p className="text-xl font-bold text-white mb-4 bg-white/5 inline-block px-3 py-1 rounded">{room.price}</p>

              <p className="text-slate-400 text-sm leading-relaxed mb-8">{room.desc}</p>

              <Link to="/book-room" className="block text-center w-full py-3 rounded text-sm font-bold border border-white/20 hover:border-[#00d4ff] hover:text-[#00d4ff] transition-colors uppercase tracking-wider">
                Select Configuration
              </Link>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Facilities Marquee/Grid */}
      <section className="bg-[#00d4ff]/5 border-y border-[#00d4ff]/20 py-16">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-2 md:grid-cols-4 gap-8">
          {facilities.map((item, index) => (
            <div key={index} className="flex flex-col items-center justify-center text-center gap-4">
              <item.icon className="text-[#00d4ff] opacity-80" size={32} />
              <h3 className="font-bold text-sm uppercase tracking-widest text-slate-300">{item.title}</h3>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="px-6 py-12 text-center border-t border-white/5 mt-10">
        <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
          © 2026 HostelHub Matrix — System Core Online
        </p>
      </footer>
    </div>
  );
}

const CheckCircleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
)

export default App;