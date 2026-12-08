import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import 'jspdf-autotable';

// Components
import Sidebar from '../components/Sidebar';

// Icons
import {
    CheckCircle2,
    CreditCard,
    AlertCircle,
    Calendar,
    User as UserIcon,
    MapPin,
    Phone,
    Mail,
    HeartPulse,
    Download,
    Bell
} from 'lucide-react';

const TABS = ['room', 'fees', 'complaints', 'notifications', 'mess', 'profile'];

function StudentDashboard() {
    const [activeTab, setActiveTab] = useState('room');
    const [roomDetails, setRoomDetails] = useState(null);
    const [fees, setFees] = useState([]);
    const [complaints, setComplaints] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [messMenu, setMessMenu] = useState([]);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    // Forms
    const [newComplaint, setNewComplaint] = useState({ title: '', description: '' });
    const [editProfile, setEditProfile] = useState(null);

    const navigate = useNavigate();
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [roomRes, feesRes, complaintsRes, notifsRes, messRes, profileRes] = await Promise.all([
                api.get('/api/resident/room-details').catch(() => ({ data: null })),
                api.get('/api/resident/fees').catch(() => ({ data: [] })),
                api.get('/api/resident/complaints').catch(() => ({ data: [] })),
                api.get('/api/resident/notifications').catch(() => ({ data: [] })),
                api.get('/api/public/mess-menu').catch(() => ({ data: [] })),
                api.get('/api/resident/profile').catch(() => ({ data: null })),
            ]);
            setRoomDetails(roomRes.data);
            setFees(feesRes.data);
            setComplaints(complaintsRes.data);
            setNotifications(notifsRes.data);
            setMessMenu(messRes.data);
            setProfile(profileRes.data);
            setEditProfile(profileRes.data);
        } catch (err) {
            console.error(err);
            if (err.response?.status === 401) {
                localStorage.clear();
                navigate('/resident-login');
            }
        } finally {
            setLoading(false);
        }
    };

    const handlePayFee = async (feeId) => {
        const loadingToast = toast.loading('Processing payment...');
        try {
            await api.post(`/api/resident/fees/${feeId}/pay`);
            toast.success('Payment successful!', { id: loadingToast });
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Payment failed', { id: loadingToast });
        }
    };

    const generatePDF = (fee) => {
        const doc = new jsPDF();

        // Add Header
        doc.setFontSize(22);
        doc.setTextColor(0, 212, 255); // Cyber blue
        doc.text("HostelHub", 105, 20, null, null, "center");

        doc.setFontSize(16);
        doc.setTextColor(40, 40, 40);
        doc.text("Payment Receipt", 105, 30, null, null, "center");

        // Add details
        doc.setFontSize(12);
        doc.text(`Resident Name: ${profile.name}`, 20, 50);
        doc.text(`Resident ID: ${profile.resident_id}`, 20, 60);
        doc.text(`Room Number: ${roomDetails?.room_number || 'N/A'}`, 20, 70);
        doc.text(`Month: ${fee.month}`, 20, 80);
        doc.text(`Transaction ID: ${fee.transaction_id || 'N/A'}`, 20, 90);
        doc.text(`Status: ${fee.payment_status?.toUpperCase() || 'COMPLETED'}`, 20, 100);
        doc.text(`Date Paid: ${fee.paid_date ? new Date(fee.paid_date).toLocaleString() : 'N/A'}`, 20, 110);

        // Add Table
        autoTable(doc, {
            startY: 120,
            head: [['Description', 'Amount']],
            body: [
                ['Hostel Fee', `Rs. ${fee.hostel_fee}`],
                ['Mess Fee', `Rs. ${fee.mess_fee}`],
                ['Cleaning Fee', `Rs. ${fee.cleaning_fee}`],
            ],
            foot: [['Total Paid', `Rs. ${fee.hostel_fee + fee.mess_fee + fee.cleaning_fee}`]],
            theme: 'grid',
            headStyles: { fillColor: [0, 212, 255] },
            footStyles: { fillColor: [40, 40, 40] }
        });

        // Save
        doc.save(`Receipt_${fee.month}_${profile.resident_id}.pdf`);
    };

    const handleComplaintSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/resident/complaints', newComplaint);
            toast.success('Complaint raised successfully!');
            setNewComplaint({ title: '', description: '' });
            fetchData();
        } catch (err) {
            toast.error('Failed to submit complaint');
        }
    };

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        try {
            await api.put('/api/resident/profile', editProfile);
            toast.success('Profile updated successfully!');
            fetchData();
        } catch (err) {
            toast.error('Failed to update profile');
        }
    };

    const markAsRead = async (id) => {
        try {
            await api.post(`/api/resident/notifications/${id}/read`);
            fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    if (loading && !profile) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[#00d4ff] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-bold text-xl">Entering Portal...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-slate-50">
            <Sidebar
                activeTab={activeTab}
                setActiveTab={setActiveTab}
                tabs={TABS}
                title="Resident Portal"
                user={user}
            />

            <main className="flex-1 p-10 overflow-y-auto max-h-screen">
                <AnimatePresence mode="wait">

                    {/* ── ROOM ── */}
                    {activeTab === 'room' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <h1 className="text-4xl font-black mb-10">Room Status</h1>
                            {roomDetails ? (
                                <div className="grid md:grid-cols-3 gap-8">
                                    <div className="md:col-span-2 glass-card p-8">
                                        <div className="flex justify-between items-start mb-8">
                                            <div>
                                                <h2 className="text-5xl font-black text-[#00d4ff]">Room {roomDetails.room_number}</h2>
                                                <p className="text-slate-500 font-bold uppercase tracking-widest mt-2">{roomDetails.room_type}</p>
                                            </div>
                                            <div className="bg-[#00d4ff]/10 text-[#00d4ff] px-6 py-3 rounded-2xl border border-[#00d4ff]/30">
                                                <p className="text-xs font-black uppercase">Your Bed</p>
                                                <p className="text-3xl font-black text-center">#{roomDetails.bed_number}</p>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">Allocated On</p>
                                                <p className="font-bold text-slate-700">{new Date(roomDetails.allocated_date).toLocaleDateString()}</p>
                                            </div>
                                            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                                                <p className="text-xs font-bold text-slate-400 uppercase mb-1">Status</p>
                                                <p className="font-bold text-green-600">Active Occupancy</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="glass-card p-8">
                                        <h3 className="text-xl font-black mb-6">Roommates</h3>
                                        <div className="space-y-4">
                                            {roomDetails.roommates.map((rm, i) => (
                                                <div key={i} className="flex items-center gap-4 p-4 bg-white rounded-2xl shadow-sm border border-slate-100">
                                                    <div className="w-10 h-10 rounded-xl bg-[#00d4ff] text-black flex items-center justify-center font-black">
                                                        {rm.name.charAt(0)}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-800">{rm.name}</p>
                                                        <p className="text-xs font-bold text-slate-400 uppercase">Bed #{rm.bed}</p>
                                                    </div>
                                                </div>
                                            ))}
                                            {roomDetails.roommates.length === 0 && <p className="text-slate-400 italic">No roommates yet.</p>}
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="glass-card p-20 text-center">
                                    <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6 text-4xl">🏠</div>
                                    <h2 className="text-3xl font-black text-slate-800">Pending Allocation</h2>
                                    <p className="text-slate-500 mt-2 max-w-md mx-auto">Your room allocation is currently being processed by the administrator. Check back soon!</p>
                                </div>
                            )}
                        </motion.div>
                    )}

                    {/* ── FEES (PAYMENT DASHBOARD) ── */}
                    {activeTab === 'fees' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="flex justify-between items-center mb-10">
                                <h1 className="text-4xl font-black">Payment Dashboard</h1>
                            </div>

                            <div className="grid grid-cols-3 gap-6 mb-8">
                                <div className="glass-card p-6 border-t-4 border-[#00d4ff]">
                                    <p className="text-xs font-bold text-slate-400 uppercase mb-2">Total Paid</p>
                                    <p className="text-3xl font-black text-slate-800">₹{fees.filter(f => f.is_paid).reduce((acc, f) => acc + f.hostel_fee + f.mess_fee + f.cleaning_fee, 0)}</p>
                                </div>
                                <div className="glass-card p-6 border-t-4 border-red-500">
                                    <p className="text-xs font-bold text-slate-400 uppercase mb-2">Total Pending</p>
                                    <p className="text-3xl font-black text-slate-800">₹{fees.filter(f => !f.is_paid).reduce((acc, f) => acc + f.hostel_fee + f.mess_fee + f.cleaning_fee, 0)}</p>
                                </div>
                                <div className="glass-card p-6 border-t-4 border-yellow-500">
                                    <p className="text-xs font-bold text-slate-400 uppercase mb-2">Pending Invoices</p>
                                    <p className="text-3xl font-black text-slate-800">{fees.filter(f => !f.is_paid).length}</p>
                                </div>
                            </div>

                            <div className="grid gap-4">
                                {fees.map(fee => {
                                    const totalAmount = fee.hostel_fee + fee.mess_fee + fee.cleaning_fee;
                                    return (
                                        <div key={fee.id} className="glass-card p-6 flex flex-wrap items-center justify-between gap-6 border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                                            <div className="flex items-center gap-5">
                                                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${fee.is_paid ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                                                    <CreditCard size={28} />
                                                </div>
                                                <div>
                                                    <h3 className="text-xl font-black">{fee.month}</h3>
                                                    <p className="text-sm text-slate-500">Hostel: ₹{fee.hostel_fee} • Mess: ₹{fee.mess_fee} • Cleaning: ₹{fee.cleaning_fee}</p>
                                                    {fee.is_paid && fee.transaction_id && (
                                                        <p className="text-xs text-[#00d4ff] font-bold mt-1 tracking-wider">TXN: {fee.transaction_id}</p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-8">
                                                <div className="text-right">
                                                    <p className="text-xs font-black uppercase text-slate-400">Total Amount</p>
                                                    <p className="text-2xl font-black text-slate-900">₹{totalAmount}</p>
                                                </div>
                                                {fee.is_paid ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-4 py-2 bg-green-100 text-green-700 rounded-lg font-black text-xs uppercase tracking-widest flex items-center gap-2">
                                                            <CheckCircle2 size={16} /> Paid
                                                        </span>
                                                        <button
                                                            onClick={() => generatePDF(fee)}
                                                            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg transition-colors"
                                                            title="Download Receipt PDF"
                                                        >
                                                            <Download size={20} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button onClick={() => handlePayFee(fee.id)} className="btn-primary flex items-center gap-2">
                                                        Pay Now
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )
                                })}
                                {fees.length === 0 && <div className="glass-card p-12 text-center text-slate-500">No fee records found.</div>}
                            </div>
                        </motion.div>
                    )}

                    {/* ── COMPLAINTS ── */}
                    {activeTab === 'complaints' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid lg:grid-cols-3 gap-10">
                            <div className="lg:col-span-1">
                                <h1 className="text-4xl font-black mb-8">Support</h1>
                                <form onSubmit={handleComplaintSubmit} className="glass-card p-8 space-y-5">
                                    <div>
                                        <label className="block text-sm font-bold text-slate-500 mb-2">Issue Title</label>
                                        <input
                                            type="text" required className="input-glass"
                                            value={newComplaint.title} onChange={e => setNewComplaint({ ...newComplaint, title: e.target.value })}
                                            placeholder="e.g. WiFi not working"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-bold text-slate-500 mb-2">Detailed Description</label>
                                        <textarea
                                            required className="input-glass" rows="6"
                                            value={newComplaint.description} onChange={e => setNewComplaint({ ...newComplaint, description: e.target.value })}
                                            placeholder="Describe the issue in detail..."
                                        />
                                    </div>
                                    <button type="submit" className="btn-primary w-full">Submit Ticket</button>
                                </form>
                            </div>
                            <div className="lg:col-span-2 space-y-4">
                                <h2 className="text-2xl font-black mb-6">Recent Tickets</h2>
                                {complaints.map(c => (
                                    <div key={c.id} className="glass-card p-6 border-l-8 border-[#00d4ff]">
                                        <div className="flex justify-between mb-2">
                                            <h3 className="font-bold text-xl">{c.title}</h3>
                                            <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${c.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                {c.status}
                                            </span>
                                        </div>
                                        <p className="text-slate-600 text-sm mb-4">{c.description}</p>
                                        {c.admin_remark && (
                                            <div className="bg-slate-50 p-4 rounded-xl text-sm border border-slate-100">
                                                <p className="font-bold text-[#00d4ff] mb-1">Response:</p>
                                                <p>{c.admin_remark}</p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* ── NOTIFICATIONS ── */}
                    {activeTab === 'notifications' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <h1 className="text-4xl font-black mb-10">Bulletin Board</h1>
                            <div className="space-y-4">
                                {notifications.map(n => (
                                    <div
                                        key={n.id}
                                        className={`glass-card p-6 flex gap-6 items-start transition-all duration-300 ${n.is_read ? 'opacity-60 bg-slate-50' : 'ring-2 ring-[#00d4ff] shadow-[#00d4ff]/10'}`}
                                        onMouseEnter={() => !n.is_read && markAsRead(n.id)}
                                    >
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${n.is_read ? 'bg-slate-200 text-slate-400' : 'bg-[#00d4ff] text-black animate-pulse'}`}>
                                            <Bell size={24} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-xl font-black">{n.title}</h3>
                                                <p className="text-[10px] font-black uppercase text-slate-400">{new Date(n.created_at).toLocaleString()}</p>
                                            </div>
                                            <p className="text-slate-600">{n.message}</p>
                                        </div>
                                    </div>
                                ))}
                                {notifications.length === 0 && (
                                    <div className="glass-card p-20 text-center">
                                        <CheckCircle2 size={64} className="mx-auto text-slate-200 mb-4" />
                                        <h3 className="text-xl font-bold text-slate-400">All caught up!</h3>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}

                    {/* ── MESS ── */}
                    {activeTab === 'mess' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <h1 className="text-4xl font-black mb-10">Mess Schedule</h1>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                                    const entry = messMenu.find(m => m.day_of_week === day);
                                    const isToday = new Date().toLocaleDateString('en-US', { weekday: 'long' }) === day;
                                    return (
                                        <div key={day} className={`glass-card p-6 ${isToday ? 'ring-4 ring-[#00d4ff] shadow-2xl scale-105 z-10' : 'opacity-80'}`}>
                                            <div className="flex justify-between items-center mb-6">
                                                <h3 className="text-2xl font-black">{day}</h3>
                                                {isToday && <span className="bg-[#00d4ff] text-black text-[10px] font-black px-3 py-1 rounded-full uppercase">Today</span>}
                                            </div>
                                            {entry ? (
                                                <div className="space-y-4">
                                                    <div className="flex gap-3">
                                                        <span className="text-xl">🌅</span>
                                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Breakfast</p><p className="font-bold text-sm">{entry.breakfast}</p></div>
                                                    </div>
                                                    <div className="flex gap-3">
                                                        <span className="text-xl">☀️</span>
                                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Lunch</p><p className="font-bold text-sm">{entry.lunch}</p></div>
                                                    </div>
                                                    <div className="flex gap-3">
                                                        <span className="text-xl">🍵</span>
                                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Snack</p><p className="font-bold text-sm">{entry.snack}</p></div>
                                                    </div>
                                                    <div className="flex gap-3">
                                                        <span className="text-xl">🌙</span>
                                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Dinner</p><p className="font-bold text-sm">{entry.dinner}</p></div>
                                                    </div>
                                                </div>
                                            ) : <p className="text-slate-400 italic">No menu set</p>}
                                        </div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    )}

                    {/* ── PROFILE ── */}
                    {activeTab === 'profile' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid lg:grid-cols-2 gap-10">
                            <div>
                                <h1 className="text-4xl font-black mb-8">Your Profile</h1>
                                <form onSubmit={handleUpdateProfile} className="glass-card p-8 space-y-6">
                                    <div className="flex items-center gap-6 mb-8">
                                        <div className="w-20 h-20 rounded-3xl bg-[#00d4ff] text-black flex items-center justify-center text-4xl font-black shadow-lg">
                                            {profile.name.charAt(0)}
                                        </div>
                                        <div>
                                            <h2 className="text-3xl font-black text-slate-800">{profile.name}</h2>
                                            <p className="text-[#00d4ff] font-black uppercase tracking-widest">{profile.resident_id}</p>
                                        </div>
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div>
                                            <label className="block text-xs font-black uppercase text-slate-400 mb-2">Phone Number</label>
                                            <input
                                                type="text" className="input-glass"
                                                value={editProfile?.phone || ''} onChange={e => setEditProfile({ ...editProfile, phone: e.target.value })}
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-black uppercase text-slate-400 mb-2">Email (Static)</label>
                                            <input type="text" disabled className="input-glass bg-slate-100 opacity-60" value={profile.email} />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase text-slate-400 mb-2">Home Address</label>
                                        <textarea
                                            className="input-glass" rows="3"
                                            value={editProfile?.address || ''} onChange={e => setEditProfile({ ...editProfile, address: e.target.value })}
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-black uppercase text-slate-400 mb-2">Medical Notes / Allergies</label>
                                        <textarea
                                            className="input-glass" rows="2"
                                            value={editProfile?.allergies || ''} onChange={e => setEditProfile({ ...editProfile, allergies: e.target.value })}
                                        />
                                    </div>
                                    <button type="submit" className="btn-primary w-full shadow-[#00d4ff]/40">Update Information</button>
                                </form>
                            </div>
                            <div className="space-y-6">
                                <h2 className="text-2xl font-black mb-8">Account Overview</h2>
                                <div className="glass-card p-8 space-y-4">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500"><UserIcon size={20} /></div>
                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Category</p><p className="font-bold capitalize">{profile.resident_category}</p></div>
                                    </div>
                                    {profile.college_name && (
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500"><GraduationCap size={20} /></div>
                                            <div><p className="text-[10px] font-black uppercase text-slate-400">College</p><p className="font-bold">{profile.college_name}</p></div>
                                        </div>
                                    )}
                                    {profile.company_name && (
                                        <div className="flex items-center gap-4">
                                            <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500"><Briefcase size={20} /></div>
                                            <div><p className="text-[10px] font-black uppercase text-slate-400">Company</p><p className="font-bold">{profile.company_name}</p></div>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500"><Calendar size={20} /></div>
                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Join Date</p><p className="font-bold">{new Date(profile.created_at).toLocaleDateString()}</p></div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500"><IndianRupee size={20} /></div>
                                        <div><p className="text-[10px] font-black uppercase text-slate-400">Financial Status</p><p className="font-bold text-green-600">Good Standing</p></div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                </AnimatePresence>
            </main>
        </div>
    );
}

const IndianRupee = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 3h12" /><path d="M6 8h12" /><path d="m6 13 8.5 8" /><path d="M6 13h3" /><path d="M9 13c6.667 0 6.667-10 0-10" />
    </svg>
);

const GraduationCap = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.42 10.922a2 2 0 0 1-.01 2.833l-7.1 7.1a2 2 0 0 1-2.82.01l-7.1-7.1a2 2 0 0 1-.01-2.82l7.1-7.1a2 2 0 0 1 2.82-.01l7.1 7.1Z" /><path d="m14 14-4-4" /><path d="M10 14 6.5 17.5" /><path d="m10 10 3.5-3.5" /></svg>
)

const Briefcase = ({ size }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="14" x="2" y="7" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
)


export default StudentDashboard;
