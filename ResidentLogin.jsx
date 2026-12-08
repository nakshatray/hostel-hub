import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import api from '../api';

function ResidentLogin() {
    const [formData, setFormData] = useState({
        email: '',
        password: '',
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value,
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        setLoading(true);
        setError('');

        try {
            const params = new URLSearchParams();

            params.append('username', formData.email);
            params.append('password', formData.password);

            const response = await api.post(
                '/api/auth/login',
                params,
                {
                    headers: {
                        'Content-Type':
                            'application/x-www-form-urlencoded',
                    },
                }
            );

            localStorage.setItem(
                'token',
                response.data.access_token
            );

            localStorage.setItem(
                'user',
                JSON.stringify(response.data.user)
            );

            navigate('/resident-dashboard');

        } catch (err) {
            setError(
                err.response?.data?.detail ||
                'Login failed.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-6">
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card w-full max-w-md p-10"
            >
                <div className="text-center mb-10">
                    <h1 className="text-5xl font-black text-slate-900">
                        Resident Login
                    </h1>
                    <p className="text-slate-600 mt-4">
                        Hostel Management Resident Portal
                    </p>
                </div>

                {error && (
                    <div className="mb-6 bg-red-100 text-red-700 p-4 rounded-xl">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block mb-2 font-medium">
                            Resident ID / Email
                        </label>
                        <input
                            type="text"
                            name="email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                            className="input-glass"
                        />
                    </div>

                    <div>
                        <label className="block mb-2 font-medium">
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            className="input-glass"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="btn-primary w-full"
                    >
                        {loading ? 'Logging In...' : 'Login as Resident'}
                    </button>
                </form>
            </motion.div>
        </div>
    );
}

export default ResidentLogin;
