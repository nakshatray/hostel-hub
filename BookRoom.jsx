import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import api from '../api';
import {
    CheckCircle,
    Briefcase,
    GraduationCap,
    Plane
} from 'lucide-react';

const ROOM_TYPES = [
    "Single Sharing",
    "Dual Sharing",
    "4 Members Sharing"
];

function BookRoom() {
    const [isToggled, setIsToggled] = useState(false);
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        gender: '',
        address: '',
        room_preference: '',
        preferred_room_id: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        relationship: 'Parent',
        allergies: '',
        college_name: '',
        department: '',

        resident_category: 'student',
        // Student

        college_name: '',
        department: '',
        // Employee
        company_name: '',
        employee_id: '',
        work_location: '',
        shift_timing: '',
        // Guest
        check_in_date: '',
        check_out_date: '',
        purpose_of_stay: '',
        id_proof_type: ''
    });

    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submittedId, setSubmittedId] = useState(null);

    useEffect(() => {
        fetchRooms();
    }, []);

    const fetchRooms = async () => {
        try {
            const res = await api.get('/api/public/rooms');
            setRooms(res.data);
        } catch (err) {
            toast.error('Failed to fetch rooms');
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => {
            const newData = { ...prev, [name]: value };

            if (name === 'room_preference' || name === 'gender' || name === 'resident_category') {
                newData.preferred_room_id = '';
            }

            return newData;
        });
    };

    const calculateGuestRent = () => {
        if (formData.resident_category !== 'guest' || !formData.check_in_date || !formData.check_out_date || !formData.preferred_room_id) return null;

        const inDate = new Date(formData.check_in_date);
        const outDate = new Date(formData.check_out_date);
        const diffTime = Math.abs(outDate - inDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) || 1;

        const selectedRoom = rooms.find(r => r.id === parseInt(formData.preferred_room_id));
        if (!selectedRoom) return null;

        return {
            days: diffDays,
            rent: diffDays * selectedRoom.price_per_bed
        };
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.preferred_room_id) {
            toast.error('Please select a room pod');
            return;
        }
        setLoading(true);

        try {
            const response = await api.post('/api/public/apply', {
                ...formData,
                preferred_room_id: parseInt(formData.preferred_room_id)
            });
            setSubmittedId(response.data.application_id);
            toast.success('Uplink Successful!');
        } catch (err) {

            console.log(err.response?.data);

            const errorMessage =
                err.response?.data?.detail?.[0]?.msg ||
                err.response?.data?.detail ||
                'Submission failed';

            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const filteredRooms = rooms.filter(r => {
        if (!formData.room_preference) return false;
        if (r.status !== 'available') return false;
        if (formData.gender && r.gender_target !== formData.gender) return false;
        if (r.room_type !== formData.room_preference) return false;

        if (formData.room_preference === 'Single Sharing' && r.floor !== 3) return false;
        if (formData.room_preference === 'Dual Sharing' && r.floor !== 2) return false;
        if (formData.room_preference === '4 Members Sharing' && r.floor !== 1) return false;

        return true;
    });

    if (submittedId) {
        return (
            <div className="cyber-auth-bg">
                <div className="auth-wrapper flex items-center justify-center text-center p-10">
                    <div className="space-y-6">
                        <div className="w-20 h-20 bg-[#00d4ff]/20 text-[#00d4ff] rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_20px_#00d4ff]">
                            <CheckCircle size={40} />
                        </div>
                        <h2 className="text-4xl font-black text-white">UPLINK SUCCESS</h2>
                        <p className="text-slate-400">Application ID: <span className="text-[#00d4ff] font-bold">{submittedId}</span></p>
                        <button onClick={() => window.location.href = '/'} className="submit-button max-w-xs mx-auto">
                            Return to Nexus
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const guestRentData = calculateGuestRent();

    return (
        <div className="cyber-auth-bg">
            <div className={`auth-wrapper ${isToggled ? 'toggled' : ''}`}>
                <div className="background-shape"></div>
                <div className="secondary-shape"></div>

                {/* --- PANEL 1: RESIDENT INFO (Signin Side) --- */}
                <div className="credentials-panel signin">
                    <h2 className="slide-element mb-2 text-2xl font-black">Resident Info</h2>

                    <div className="flex gap-2 mb-4 slide-element bg-[#1a1a2e] p-1 rounded-lg">
                        <button
                            className={`flex-1 py-1 text-[10px] uppercase font-bold rounded flex items-center justify-center gap-1 transition-all ${formData.resident_category === 'student' ? 'bg-[#00d4ff] text-black shadow-[0_0_10px_#00d4ff]' : 'text-slate-400 hover:text-white'}`}
                            onClick={() => handleChange({ target: { name: 'resident_category', value: 'student' } })}
                            type="button"
                        >
                            <GraduationCap size={12} /> Student
                        </button>
                        <button
                            className={`flex-1 py-1 text-[10px] uppercase font-bold rounded flex items-center justify-center gap-1 transition-all ${formData.resident_category === 'employee' ? 'bg-[#00d4ff] text-black shadow-[0_0_10px_#00d4ff]' : 'text-slate-400 hover:text-white'}`}
                            onClick={() => handleChange({ target: { name: 'resident_category', value: 'employee' } })}
                            type="button"
                        >
                            <Briefcase size={12} /> Employee
                        </button>
                        <button
                            className={`flex-1 py-1 text-[10px] uppercase font-bold rounded flex items-center justify-center gap-1 transition-all ${formData.resident_category === 'guest' ? 'bg-[#00d4ff] text-black shadow-[0_0_10px_#00d4ff]' : 'text-slate-400 hover:text-white'}`}
                            onClick={() => handleChange({ target: { name: 'resident_category', value: 'guest' } })}
                            type="button"
                        >
                            <Plane size={12} /> Guest
                        </button>
                    </div>

                    <div className="space-y-3">
                        <div className="field-wrapper slide-element !mb-0">
                            <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder=" " />
                            <label>Full Name</label>
                            <i className="fa-solid fa-user"></i>
                        </div>
                        <div className="grid grid-cols-2 gap-2 slide-element !mb-0">
                            <div className="field-wrapper !mb-0">
                                <input type="email" name="email" required value={formData.email} onChange={handleChange} placeholder=" " />
                                <label>Email</label>
                            </div>
                            <div className="field-wrapper !mb-0">
                                <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} placeholder=" " />
                                <label>Phone</label>
                            </div>
                        </div>

                        {/* Category Specific Fields - Not Required */}
                        <div className="bg-black/20 p-2 rounded-lg border border-white/5 slide-element !mb-0">
                            <p className="text-[10px] uppercase text-slate-500 font-bold mb-1 ml-1 tracking-widest">Optional Details</p>
                            {formData.resident_category === 'student' && (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                    <div className="field-wrapper !mb-0"><input type="text" className="!h-8 text-xs" name="college_name" value={formData.college_name} onChange={handleChange} placeholder=" " /><label className="text-[10px] top-[-10px]">College Name</label></div>
                                    <div className="field-wrapper !mb-0"><input type="text" className="!h-8 text-xs" name="department" value={formData.department} onChange={handleChange} placeholder=" " /><label className="text-[10px] top-[-10px]">Dept / Year</label></div>
                                </div>
                            )}
                            {formData.resident_category === 'employee' && (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                    <div className="field-wrapper !mb-0"><input type="text" className="!h-8 text-xs" name="company_name" value={formData.company_name} onChange={handleChange} placeholder=" " /><label className="text-[10px] top-[-10px]">Company</label></div>
                                    <div className="field-wrapper !mb-0"><input type="text" className="!h-8 text-xs" name="work_location" value={formData.work_location} onChange={handleChange} placeholder=" " /><label className="text-[10px] top-[-10px]">Location</label></div>
                                </div>
                            )}
                            {formData.resident_category === 'guest' && (
                                <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                    <div className="field-wrapper !mb-0"><input type="date" className="!h-8 text-[10px] uppercase" name="check_in_date" value={formData.check_in_date} onChange={handleChange} placeholder=" " /><label className="text-[#00d4ff] text-[10px] top-[-15px]">Check In</label></div>
                                    <div className="field-wrapper !mb-0"><input type="date" className="!h-8 text-[10px] uppercase" name="check_out_date" value={formData.check_out_date} onChange={handleChange} placeholder=" " /><label className="text-[#00d4ff] text-[10px] top-[-15px]">Check Out</label></div>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 slide-element !mb-0">
                            <div className="field-wrapper !mb-0">
                                <select name="gender" required value={formData.gender} onChange={handleChange} className="bg-transparent border-none outline-none text-white w-full !h-10 text-sm">
                                    <option value="" disabled className="bg-[#1a1a2e]">Select Gender</option>
                                    <option value="Male" className="bg-[#1a1a2e]">Male</option>
                                    <option value="Female" className="bg-[#1a1a2e]">Female</option>
                                </select>
                                <label className="top-[-8px] text-[#00d4ff] text-xs">Gender</label>
                            </div>
                            <div className="field-wrapper !mb-0">
                                <input type="text" name="address" required value={formData.address} onChange={handleChange} placeholder=" " className="!h-10" />
                                <label>City / Address</label>
                            </div>
                        </div>

                        <div className="switch-link slide-element mt-1">
                            <button type="button" onClick={() => setIsToggled(true)} className="register-trigger w-full bg-white/5 hover:bg-white/10 py-2 rounded text-sm text-[#00d4ff] font-bold border border-[#00d4ff]/30 transition-all uppercase tracking-wider">Configure Pod →</button>
                        </div>
                    </div>
                </div>

                <div className="welcome-section signin flex flex-col items-center justify-center text-center px-10 overflow-hidden">
                    <h2 className="slide-element text-5xl font-black leading-tight text-white">  STEP 1: <br /> IDENTITY</h2>
                    <p className="slide-element text-slate-300 mt-6 text-sm leading-relaxed max-w-sm"><i>Provide your official resident credentials. Your category shapes your stay experience.</i></p>
                </div>

                {/* --- PANEL 2: ROOM CONFIG (Signup Side) --- */}
                <div className="credentials-panel signup">
                    <h2 className="slide-element mb-4 text-2xl font-black">Pod Config</h2>
                    <div className="space-y-4">
                        <div className="field-wrapper slide-element !mb-2">
                            <select name="room_preference" required value={formData.room_preference} onChange={handleChange} className="bg-transparent border-none outline-none text-white w-full !h-12">
                                <option value="" disabled className="bg-[#1a1a2e]">Select Room Type</option>
                                {ROOM_TYPES.map(t => <option key={t} value={t} className="bg-[#1a1a2e]">{t}</option>)}
                            </select>
                            <label className={formData.room_preference ? 'top-[-8px] text-[#00d4ff] text-xs' : ''}>Preference</label>
                        </div>

                        <div className="slide-element !mb-2">
                            <div className="flex justify-between items-end mb-2">
                                <p className="text-[10px] uppercase font-bold text-slate-500">Available Pods</p>
                                {formData.room_preference && (
                                    <span className="text-[10px] text-[#00d4ff] bg-[#00d4ff]/10 px-2 py-0.5 rounded border border-[#00d4ff]/20">
                                        Floor {
                                            formData.room_preference === 'Single Sharing' ? '3' :
                                                formData.room_preference === 'Dual Sharing' ? '2' : '1'
                                        }
                                    </span>
                                )}
                            </div>

                            <div className="room-grid-minimal bg-black/20 p-3 rounded-lg border border-white/5 max-h-[140px] overflow-y-auto custom-scrollbar">
                                {filteredRooms.length > 0 ? (
                                    filteredRooms.map(room => (
                                        <div
                                            key={room.id}
                                            onClick={() => handleChange({ target: { name: 'preferred_room_id', value: room.id } })}
                                            className={`room-dot available ${formData.preferred_room_id == room.id ? 'selected' : ''}`}
                                            title={`₹${room.price_per_bed} / month`}
                                        >
                                            {room.room_number.replace(/[AB]/, '')}
                                        </div>
                                    ))
                                ) : (
                                    <p className="col-span-4 text-xs text-slate-500 italic py-4 text-center">Select room type & gender to see pods</p>
                                )}
                            </div>
                        </div>

                        {formData.resident_category === 'guest' && guestRentData && (
                            <div className="slide-element bg-[#00d4ff]/10 border border-[#00d4ff]/30 p-2 rounded-lg flex justify-between items-center !mb-2">
                                <div>
                                    <p className="text-[10px] uppercase font-bold text-[#00d4ff]">Est. Rent ({guestRentData.days} Days)</p>
                                    <p className="text-white text-lg font-black tracking-wider">₹{guestRentData.rent}</p>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-2 slide-element !mb-2">
                            <div className="field-wrapper !mb-0">
                                <input type="text" name="emergency_contact_name" required value={formData.emergency_contact_name} onChange={handleChange} placeholder=" " className="!h-10" />
                                <label className="text-xs">Emergency Name</label>
                            </div>
                            <div className="field-wrapper !mb-0">
                                <input type="tel" name="emergency_contact_phone" required value={formData.emergency_contact_phone} onChange={handleChange} placeholder=" " className="!h-10" />
                                <label className="text-xs">Emergency Phone</label>
                            </div>
                        </div>

                        <div className="field-wrapper slide-element !mt-4">
                            <button className="submit-button shadow-[0_0_15px_rgba(0,212,255,0.4)]" onClick={handleSubmit} disabled={loading}>
                                {loading ? 'UPLINKING...' : 'COMPLETE BOOKING'}
                            </button>
                        </div>

                        <div className="switch-link slide-element">
                            <p><br /> <a onClick={() => setIsToggled(false)} className="login-trigger text-slate-400 hover:text-white cursor-pointer uppercase text-xs tracking-wider font-bold">← Back to Identity</a></p>
                        </div>
                    </div>
                </div>

                <div className="welcome-section signup">
                    <h2 className="slide-element">STEP 2: <br /> ALLOCATION</h2>
                    <p className="slide-element text-slate-400 mt-4 text-sm">Floors are auto-allocated based on room capacity. Temporary guests get instant rent calculation.</p>
                </div>

            </div>
            <div className="footer">
                <p>Made with by <a href="#" target="_blank">hostelhub@2026</a></p>
            </div>
        </div>
    );
}

export default BookRoom;