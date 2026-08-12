import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { resetPassword } from '../services/auth.service';

const ResetPasswordPage: React.FC = () => {
    const [otp, setOtp] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();
    const location = useLocation();
    const email = location.state?.email;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        try {
            await resetPassword({ email, otp, password });
            navigate('/login');
        } catch (err: any) {
            setError(err.response?.data?.error || 'Password reset failed.');
        }
    };

    return (
        <div className="flex justify-center items-center h-screen">
            <form onSubmit={handleSubmit} className="w-full max-w-md p-8 bg-white border border-slate-200 rounded-3xl space-y-4">
                <h2 className="text-xl font-bold">Reset Password</h2>
                <input type="text" placeholder="Enter OTP" className="form-input w-full" onChange={e => setOtp(e.target.value)} />
                <input type="password" placeholder="New Password" className="form-input w-full" onChange={e => setPassword(e.target.value)} />
                <input type="password" placeholder="Confirm New Password" className="form-input w-full" onChange={e => setConfirmPassword(e.target.value)} />
                {error && <p className="text-red-600 text-xs">{error}</p>}
                <button type="submit" className="btn-primary w-full">Reset Password</button>
            </form>
        </div>
    );
};

export default ResetPasswordPage;
