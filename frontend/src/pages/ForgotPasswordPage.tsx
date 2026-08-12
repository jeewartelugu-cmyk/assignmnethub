import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { OTPVerification } from '../components/OTPVerification';

export const ForgotPasswordPage: React.FC = () => {
    const [step, setStep] = useState<'EMAIL' | 'OTP' | 'RESET'>('EMAIL');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    const handleSendOTP = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const response = await fetch('/api/login/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            if (response.ok) {
                setStep('OTP');
                setMessage('Verification code sent to your email.');
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to send OTP.');
            }
        } catch (err) {
            setError('An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleVerifyOTP = (otpValue: string) => {
        setOtp(otpValue);
        setStep('RESET');
        setError('');
    };

    const handleResendOTP = async () => {
        setError('');
        setIsLoading(true);
        try {
            const response = await fetch('/api/login/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });
            if (response.ok) {
                setMessage('OTP resent successfully.');
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to resend OTP.');
            }
        } catch (err) {
            setError('An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setError('');
        setIsLoading(true);
        try {
            const response = await fetch('/api/login/reset-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, otp, newPassword })
            });
            if (response.ok) {
                setMessage('Password reset successful. Redirecting to login...');
                setTimeout(() => {
                    navigate('/');
                }, 3000);
            } else {
                const data = await response.json();
                setError(data.error || 'Failed to reset password.');
            }
        } catch (err) {
            setError('An error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#121826] text-white flex items-center justify-center p-6">
            <div className="bg-[#1c2438] rounded-2xl border border-white/5 p-8 w-full max-w-md shadow-2xl">
                <div className="mb-8 text-center">
                    <h1 className="text-2xl font-bold mb-2">Forgot Password</h1>
                    <p className="text-slate-400 text-sm">Recover your account access</p>
                </div>

                {message && !error && (
                    <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-lg text-sm font-medium">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm font-medium">
                        {error}
                    </div>
                )}

                {step === 'EMAIL' && (
                    <form onSubmit={handleSendOTP} className="space-y-6">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-300 ml-1">Email Address</label>
                            <input 
                                type="email" 
                                required 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                placeholder="Enter your registered email" 
                                className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white focus:outline-none focus:border-[#3b82f6] placeholder-slate-400"
                            />
                        </div>
                        <button 
                            type="submit" 
                            disabled={isLoading}
                            className="w-full py-3.5 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-lg font-bold transition-all flex items-center justify-center gap-2"
                        >
                            {isLoading ? 'Sending...' : 'Send Reset Code'}
                        </button>
                    </form>
                )}

                {step === 'OTP' && (
                    <OTPVerification 
                        identifier={email}
                        onVerify={handleVerifyOTP}
                        onResend={handleResendOTP}
                    />
                )}

                {step === 'RESET' && (
                    <form onSubmit={handleResetPassword} className="space-y-6">
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 ml-1">New Password</label>
                                <input 
                                    type="password" 
                                    required 
                                    value={newPassword} 
                                    onChange={e => setNewPassword(e.target.value)} 
                                    placeholder="••••••••" 
                                    className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white focus:outline-none focus:border-[#3b82f6] placeholder-slate-400"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-bold text-slate-300 ml-1">Confirm New Password</label>
                                <input 
                                    type="password" 
                                    required 
                                    value={confirmPassword} 
                                    onChange={e => setConfirmPassword(e.target.value)} 
                                    placeholder="••••••••" 
                                    className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white focus:outline-none focus:border-[#3b82f6] placeholder-slate-400"
                                />
                            </div>
                        </div>
                        <button 
                            type="submit" 
                            disabled={isLoading}
                            className="w-full py-3.5 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-lg font-bold transition-all flex items-center justify-center gap-2"
                        >
                            {isLoading ? 'Resetting...' : 'Reset Password'}
                        </button>
                    </form>
                )}

                <div className="mt-8 text-center">
                    <button 
                        onClick={() => navigate('/')}
                        className="text-slate-400 hover:text-white text-sm font-medium transition-colors"
                    >
                        Back to Login
                    </button>
                </div>
            </div>
        </div>
    );
};
