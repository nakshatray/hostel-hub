import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// Components
import Sidebar from '../components/Sidebar';
import DashboardStats from '../components/DashboardStats';
import OccupancyVisuals from '../components/OccupancyVisuals';

// Lucide Icons
import {
    Search, Filter, Trash2, CheckCircle, XCircle, Plus, Bell,
    Utensils, User as UserIcon, Edit3, DollarSign, TrendingUp
} from 'lucide-react';

const TABS = ['dashboard', 'applications', 'residents', 'rooms', 'complaints', 'fees', 'notifications', 'mess'];
const COLORS = ['#00d4ff', '#10b981', '#ef4444', '#f59e0b'];

function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [applications, setApplications] = useState([]);
    const [residents, setResidents] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [complaints, setComplaints] = useState([]);
    const [allFees, setAllFees] = useState([]);
    const [notifications, setNotifications] = useState([]);
    const [messMenu, setMessMenu] = useState([]);

    // Forms
    const [roomForm, setRoomForm] = useState({ room_number: '', room_type: '', capacity: '', price_per_bed: '' });
    const [notifForm, setNotifForm] = useState({ title: '', message: '' });
    const [messDay, setMessDay] = useState('Monday');
    const [messForm, setMessForm] = useState({ breakfast: '', lunch: '', snack: '', dinner: '' });

    // Search/Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('dashboard');
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem('user') || '{}');

    useEffect(() => { fetchData(); }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [statsRes, appRes, roomsRes, complaintsRes, feesRes, notifsRes, messRes, residentsRes] = await Promise.all([
                api.get('/api/admin/dashboard'),
                api.get('/api/admin/applications'),
                api.get('/api/public/rooms'),
                api.get('/api/admin/complaints'),
                api.get('/api/admin/fees'),
                api.get('/api/admin/notifications'),
                api.get('/api/admin/mess'),
                api.get('/api/admin/residents')
            ]);
            setStats(statsRes.data);
            setApplications(appRes.data);
            setRooms(roomsRes.data);
            setComplaints(complaintsRes.data);
            setAllFees(feesRes.data);
            setNotifications(notifsRes.data);
            setMessMenu(messRes.data);
            setResidents(residentsRes.data);
        } catch (err) {
            console.error(err);
            toast.error('Failed to fetch data');
            if (err.response?.status === 401) {
                localStorage.clear();
                navigate('/admin-login');
            }
        } finally {
            setLoading(false);
        }
    };

    const approveApplication = async (id) => {
        const loadingToast = toast.loading('Approving application...');
        try {
            await api.post(`/api/admin/applications/${id}/approve`);
            toast.success('Application Approved!', { id: loadingToast });
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Approval failed', { id: loadingToast });
        }
    };

    const rejectApplication = async (id) => {
        if (!window.confirm('Reject this application?')) return;
        try {
            await api.post(`/api/admin/applications/${id}/reject`);
            toast.success('Application Rejected');
            fetchData();
        } catch (err) {
            toast.error('Rejection failed');
        }
    };

    const deleteRoom = async (id) => {
        if (!window.confirm('Delete this room? It must be empty.')) return;
        try {
            await api.delete(`/api/admin/rooms/${id}`);
            toast.success('Room deleted');
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Delete failed');
        }
    };

    const removeResident = async (id) => {
        if (!window.confirm('Remove this resident and vacate their bed?')) return;
        try {
            await api.delete(`/api/admin/residents/${id}`);
            toast.success('Resident removed');
            fetchData();
        } catch (err) {
            toast.error('Removal failed');
        }
    };

    const handleCreateRoom = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/admin/rooms', {
                ...roomForm,
                capacity: parseInt(roomForm.capacity),
                price_per_bed: parseFloat(roomForm.price_per_bed),
            });
            toast.success('Room created!');
            setRoomForm({ room_number: '', room_type: '', capacity: '', price_per_bed: '' });
            fetchData();
        } catch (err) {
            toast.error('Creation failed');
        }
    };

    const handleSendNotif = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/admin/notifications', notifForm);
            toast.success('Notification broadcasted!');
            setNotifForm({ title: '', message: '' });
            fetchData();
        } catch (err) {
            toast.error('Failed to send');
        }
    };

    const handleSaveMess = async (e) => {
        e.preventDefault();
        try {
            await api.post('/api/admin/mess', { day_of_week: messDay, ...messForm });
            toast.success(`Menu for ${messDay} saved`);
            fetchData();
        } catch (err) {
            toast.error('Failed to save');
        }
    };

    const handleResolveComplaint = async (id) => {
        const remark = prompt('Enter resolution remark:');
        if (!remark) return;
        try {
            await api.post(`/api/admin/complaints/${id}/resolve?remark=${encodeURIComponent(remark)}`);
            toast.success('Complaint resolved');
            fetchData();
        } catch (err) {
            toast.error('Failed to resolve');
        }
    };

    const filteredApps = applications.filter(app =>
        (statusFilter === 'all' || app.status === statusFilter) &&
        (app.name.toLowerCase().includes(searchQuery.toLowerCase()) || app.email.toLowerCase().includes(searchQuery.toLowerCase()))
    );

    const filteredResidents = residents.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.resident_id?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Prepare chart data
    const getRevenueData = () => {
        const monthMap = {};
        allFees.forEach(fee => {
            if (!monthMap[fee.month]) monthMap[fee.month] = { month: fee.month, collected: 0, pending: 0 };
            const amount = fee.hostel_fee + fee.mess_fee + fee.cleaning_fee;
            if (fee.payment_status === 'completed' || fee.is_paid) {
                monthMap[fee.month].collected += amount;
            } else {
                monthMap[fee.month].pending += amount;
            }
        });
        return Object.values(monthMap);
    };

    const getOccupancyPieData = () => {
        if (!stats) return [];
        return [
            { name: 'Occupied', value: stats.beds.occupied },
            { name: 'Available', value: stats.beds.available }
        ];
    };

    if (loading && !stats) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-[#00d4ff] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600 font-bold text-xl">Initializing Portal...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex bg-slate-50">
            <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} tabs={TABS} title="Hostel Admin" user={user} />

            <main className="flex-1 p-10 overflow-y-auto max-h-screen">
                <AnimatePresence mode="wait">
                    {/* ── DASHBOARD ── */}
                    {activeTab === 'dashboard' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <h1 className="text-5xl font-black mb-10">Overview</h1>
                            <DashboardStats stats={stats} />
                            <OccupancyVisuals occupancyMap={stats.occupancy_map} />
                        </motion.div>
                    )}

                    {/* ── APPLICATIONS ── */}
                    {activeTab === 'applications' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="flex justify-between items-center mb-8">
                                <h1 className="text-4xl font-black">Applications</h1>
                                <div className="flex gap-4">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                        <input type="text" placeholder="Search by name/email..." className="input-glass pl-10 w-64" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                                    </div>
                                    <select className="input-glass w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                                        <option value="all">All Status</option>
                                        <option value="pending">Pending</option>
                                        <option value="approved">Approved</option>
                                        <option value="rejected">Rejected</option>
                                    </select>
                                </div>
                            </div>
                            <div className="glass-card overflow-hidden">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className="px-6 py-4 font-bold text-slate-600">Applicant</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Category</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Preferences</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Status</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {filteredApps.map(app => (
                                            <tr key={app.id} className="hover:bg-slate-50/50">
                                                <td className="px-6 py-5">
                                                    <p className="font-bold text-slate-800">{app.name}</p>
                                                    <p className="text-sm text-slate-500">{app.email}</p>
                                                </td>
                                                <td className="px-6 py-5 capitalize">
                                                    <span className="font-bold text-[#00d4ff]">{app.resident_category}</span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className="px-3 py-1 bg-[#00d4ff]/10 text-[#00d4ff] rounded-full text-xs font-bold border border-[#00d4ff]/20">
                                                        {app.room_preference}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider
                                                        ${app.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                                            app.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
                                                    `}>
                                                        {app.status}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    {app.status === 'pending' && (
                                                        <div className="flex gap-2">
                                                            <button onClick={() => approveApplication(app.id)} className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"><CheckCircle size={18} /></button>
                                                            <button onClick={() => rejectApplication(app.id)} className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"><XCircle size={18} /></button>
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}

                    {/* ── RESIDENTS ── */}
                    {activeTab === 'residents' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="flex justify-between items-center mb-8">
                                <h1 className="text-4xl font-black">All Residents</h1>
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                    <input type="text" placeholder="Search by ID or name..." className="input-glass pl-10 w-80" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredResidents.map(s => (
                                    <div key={s.id} className="glass-card p-6 relative group border-t-4 border-[#00d4ff]">
                                        <button onClick={() => removeResident(s.id)} className="absolute top-4 right-4 p-2 text-slate-300 hover:text-red-600 opacity-0 group-hover:opacity-100">
                                            <Trash2 size={18} />
                                        </button>
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="w-12 h-12 rounded-2xl bg-[#00d4ff] text-black flex items-center justify-center font-black text-xl shadow-[0_0_10px_#00d4ff]">
                                                {s.name.charAt(0)}
                                            </div>
                                            <div>
                                                <h3 className="font-bold text-lg leading-tight">{s.name}</h3>
                                                <p className="text-[10px] font-black text-[#00d4ff] uppercase">{s.resident_id}</p>
                                                <p className="text-[10px] text-slate-400 uppercase tracking-widest">{s.resident_category}</p>
                                            </div>
                                        </div>
                                        <div className="space-y-2 text-sm text-slate-600 border-t border-slate-100 pt-4">
                                            <div className="flex justify-between">
                                                <span className="font-medium text-slate-400">Room</span>
                                                <span className="font-bold text-slate-900">{s.room ? `${s.room.room_number} (#${s.room.bed_number})` : 'Unallocated'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="font-medium text-slate-400">Email</span>
                                                <span className="font-medium">{s.email}</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}

                    {/* ── ROOMS ── */}
                    {activeTab === 'rooms' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="grid lg:grid-cols-3 gap-10">
                                <div className="lg:col-span-1">
                                    <h2 className="text-3xl font-black mb-6">Add Room</h2>
                                    <form onSubmit={handleCreateRoom} className="glass-card p-8 space-y-5">
                                        <div><label className="block text-sm font-bold text-slate-500 mb-2">Room Number</label><input type="text" required className="input-glass" value={roomForm.room_number} onChange={e => setRoomForm({ ...roomForm, room_number: e.target.value })} /></div>
                                        <div>
                                            <label className="block text-sm font-bold text-slate-500 mb-2">Room Type</label>
                                            <select required className="input-glass" value={roomForm.room_type} onChange={e => setRoomForm({ ...roomForm, room_type: e.target.value })}>
                                                <option value="">Select Type</option>
                                                <option value="Single Room">Single Room</option>
                                                <option value="Dual Sharing">Dual Sharing</option>
                                                <option value="4 Sharing">4 Sharing</option>
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div><label className="block text-sm font-bold text-slate-500 mb-2">Capacity</label><input type="number" required className="input-glass" value={roomForm.capacity} onChange={e => setRoomForm({ ...roomForm, capacity: e.target.value })} /></div>
                                            <div><label className="block text-sm font-bold text-slate-500 mb-2">Price/Bed</label><input type="number" required className="input-glass" value={roomForm.price_per_bed} onChange={e => setRoomForm({ ...roomForm, price_per_bed: e.target.value })} /></div>
                                        </div>
                                        <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 shadow-[#00d4ff]/40"><Plus size={20} /> Create Room</button>
                                    </form>
                                </div>
                                <div className="lg:col-span-2">
                                    <h2 className="text-3xl font-black mb-6">Manage Rooms</h2>
                                    <div className="glass-card overflow-hidden">
                                        <table className="w-full text-left">
                                            <thead className="bg-slate-50 border-b border-slate-200">
                                                <tr><th className="px-6 py-4 font-bold text-slate-600">Room</th><th className="px-6 py-4 font-bold text-slate-600">Type</th><th className="px-6 py-4 font-bold text-slate-600">Capacity</th><th className="px-6 py-4 font-bold text-slate-600 text-right">Actions</th></tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100">
                                                {rooms.map(room => (
                                                    <tr key={room.id}>
                                                        <td className="px-6 py-4 font-bold">{room.room_number}</td>
                                                        <td className="px-6 py-4 text-sm">{room.room_type}</td>
                                                        <td className="px-6 py-4 text-sm">{room.capacity} Beds</td>
                                                        <td className="px-6 py-4 text-right">
                                                            <button onClick={() => deleteRoom(room.id)} className="text-slate-300 hover:text-red-600 transition-colors p-2"><Trash2 size={18} /></button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ── FEES (PAYMENT & REVENUE ANALYTICS) ── */}
                    {activeTab === 'fees' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="flex justify-between items-center mb-10">
                                <h1 className="text-4xl font-black">Payment & Revenue Dashboard</h1>
                                <button onClick={async () => {
                                    try {
                                        const res = await api.post('/api/admin/fees/generate');
                                        toast.success(res.data.message);
                                        fetchData();
                                    } catch (err) { toast.error('Generation failed'); }
                                }} className="btn-primary flex items-center gap-2 shadow-[#00d4ff]/40">
                                    <Plus size={20} /> Generate Monthly Fees
                                </button>
                            </div>
                            
                            <div className="grid lg:grid-cols-3 gap-6 mb-10">
                                <div className="lg:col-span-2 glass-card p-6">
                                    <h3 className="text-lg font-black mb-6 uppercase tracking-wider text-slate-700 flex items-center gap-2"><TrendingUp size={18} className="text-[#00d4ff]"/> Monthly Revenue Analytics</h3>
                                    <div className="h-72">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={getRevenueData()} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                                <Tooltip cursor={{fill: 'transparent'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}} />
                                                <Bar dataKey="collected" name="Collected Revenue (₹)" fill="#10b981" radius={[4, 4, 0, 0]} barSize={40} />
                                                <Bar dataKey="pending" name="Pending Dues (₹)" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={40} />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                                <div className="glass-card p-6 flex flex-col items-center justify-center relative overflow-hidden">
                                    <h3 className="text-lg font-black mb-2 uppercase tracking-wider text-slate-700 z-10">Occupancy Revenue Status</h3>
                                    <div className="h-56 w-full z-10">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <PieChart>
                                                <Pie data={getOccupancyPieData()} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                                                    {getOccupancyPieData().map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                    ))}
                                                </Pie>
                                                <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}} />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="absolute inset-0 bg-gradient-to-br from-[#00d4ff]/5 to-transparent pointer-events-none"></div>
                                </div>
                            </div>

                            <div className="glass-card overflow-hidden">
                                <table className="w-full text-left">
                                    <thead className="bg-slate-50 border-b border-slate-200">
                                        <tr>
                                            <th className="px-6 py-4 font-bold text-slate-600">Resident</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Month</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Amount</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Status</th>
                                            <th className="px-6 py-4 font-bold text-slate-600">Method & TXN</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {allFees.map(fee => {
                                            const total = fee.hostel_fee + fee.mess_fee + fee.cleaning_fee;
                                            const isPaid = fee.payment_status === 'completed' || fee.is_paid;
                                            return (
                                                <tr key={fee.id} className="hover:bg-slate-50/50">
                                                    <td className="px-6 py-4">
                                                        <p className="font-bold">{fee.resident_name}</p>
                                                        <p className="text-[10px] uppercase font-black text-slate-400">{fee.resident_email}</p>
                                                    </td>
                                                    <td className="px-6 py-4 text-sm font-medium">{fee.month}</td>
                                                    <td className="px-6 py-4 font-black tracking-wider text-slate-800">₹{total}</td>
                                                    <td className="px-6 py-4">
                                                        <span className={`px-3 py-1 rounded-md text-[10px] uppercase font-black ${isPaid ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                                            {isPaid ? 'Completed' : 'Pending'}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-[10px] font-mono text-slate-500 uppercase">
                                                        {fee.transaction_id ? (
                                                            <>
                                                                <span className="block font-bold text-[#00d4ff] mb-1">{fee.transaction_id}</span>
                                                                {fee.paid_date && new Date(fee.paid_date).toLocaleDateString()}
                                                            </>
                                                        ) : '—'}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </motion.div>
                    )}

                    {/* ── COMPLAINTS ── */}
                    {activeTab === 'complaints' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <h1 className="text-4xl font-black mb-10">Complaint Center</h1>
                            <div className="space-y-4">
                                {complaints.map(c => (
                                    <div key={c.id} className="glass-card p-6 flex items-start gap-6 border-l-4 border-[#00d4ff]">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 
                                            ${c.status === 'resolved' ? 'bg-green-100 text-green-600' : 'bg-yellow-100 text-yellow-600'}`}>
                                            <AlertCircle size={24} />
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="text-xl font-bold">{c.title}</h3>
                                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest
                                                    ${c.status === 'resolved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                                    {c.status}
                                                </span>
                                            </div>
                                            <p className="text-slate-600 mb-4">{c.description}</p>
                                            {c.status !== 'resolved' && (
                                                <button onClick={() => handleResolveComplaint(c.id)} className="btn-primary mt-4 py-2 px-4 text-xs tracking-wider shadow-[#00d4ff]/40">
                                                    Mark as Resolved
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                                {complaints.length === 0 && <div className="glass-card p-12 text-center text-slate-500">No complaints reported.</div>}
                            </div>
                        </motion.div>
                    )}

                    {/* ── NOTIFICATIONS & MESS (Omitted logic detail for brevity but retained original) ── */}
                    {activeTab === 'notifications' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="grid lg:grid-cols-2 gap-10">
                                <div>
                                    <h2 className="text-3xl font-black mb-6">Send Broadcast</h2>
                                    <form onSubmit={handleSendNotif} className="glass-card p-8 space-y-5">
                                        <input type="text" placeholder="Title" required className="input-glass" value={notifForm.title} onChange={e => setNotifForm({ ...notifForm, title: e.target.value })} />
                                        <textarea placeholder="Message..." required className="input-glass" rows="5" value={notifForm.message} onChange={e => setNotifForm({ ...notifForm, message: e.target.value })} />
                                        <button type="submit" className="btn-primary w-full flex items-center justify-center gap-2 shadow-[#00d4ff]/40"><Bell size={20} /> Broadcast</button>
                                    </form>
                                </div>
                                <div>
                                    <h2 className="text-3xl font-black mb-6">History</h2>
                                    <div className="space-y-4">
                                        {notifications.map(n => (
                                            <div key={n.id} className="glass-card p-5"><h4 className="font-bold mb-1">{n.title}</h4><p className="text-sm text-slate-600 mb-2">{n.message}</p></div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {activeTab === 'mess' && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                            <div className="grid lg:grid-cols-3 gap-10">
                                <div className="lg:col-span-1">
                                    <h2 className="text-3xl font-black mb-6">Update Menu</h2>
                                    <form onSubmit={handleSaveMess} className="glass-card p-8 space-y-4">
                                        <select className="input-glass mb-2" value={messDay} onChange={e => setMessDay(e.target.value)}>
                                            {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(d => <option key={d} value={d}>{d}</option>)}
                                        </select>
                                        {['breakfast', 'lunch', 'snack', 'dinner'].map(meal => (
                                            <div key={meal}><label className="block text-xs font-black uppercase text-slate-400 mb-1">{meal}</label><input type="text" required className="input-glass py-2" value={messForm[meal]} onChange={e => setMessForm({ ...messForm, [meal]: e.target.value })} /></div>
                                        ))}
                                        <button type="submit" className="btn-primary w-full mt-4 shadow-[#00d4ff]/40">Save Changes</button>
                                    </form>
                                </div>
                                <div className="lg:col-span-2">
                                    <h2 className="text-3xl font-black mb-6">Weekly Schedule</h2>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map(day => {
                                            const entry = messMenu.find(m => m.day_of_week === day);
                                            return (
                                                <div key={day} className={`glass-card p-5 ${entry ? 'border-brand-200' : 'opacity-50'}`}>
                                                    <h3 className="font-bold text-brand-600 mb-3">{day}</h3>
                                                    {entry && <div className="text-sm space-y-1"><p><b>B:</b> {entry.breakfast}</p><p><b>L:</b> {entry.lunch}</p><p><b>S:</b> {entry.snack}</p><p><b>D:</b> {entry.dinner}</p></div>}
                                                </div>
                                            );
                                        })}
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

export default AdminDashboard;