import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { verifyOTP } from '../services/auth.service';

const OTPVerificationPage: React.FC = () => {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(60);
  const navigate = useNavigate();
  const location = useLocation();
  const identifier = location.state?.identifier;

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => setTimer(timer - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [timer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await verifyOTP({ identifier, otp });
      navigate('/login');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Verification failed.');
    }
  };

  const resendOTP = async () => {
      // TODO: Call resend OTP API
      setTimer(60);
  };

  return (
    <div className="flex justify-center items-center h-screen">
      <form onSubmit={handleSubmit} className="w-full max-w-md p-8 bg-white border border-slate-200 rounded-3xl space-y-4">
        <h2 className="text-xl font-bold">Verify Your Account</h2>
        <p className="text-sm text-slate-500">We have sent a One-Time Password to: {identifier}</p>
        <input type="text" maxLength={6} placeholder="Enter 6-digit OTP" className="form-input w-full text-center tracking-widest text-lg" onChange={e => setOtp(e.target.value)} />
        {error && <p className="text-red-600 text-xs">{error}</p>}
        <button type="submit" className="btn-primary w-full">Verify</button>
        <p className="text-center text-sm text-slate-500">
            {timer > 0 ? `Resend OTP in ${timer}s` : <button type="button" onClick={resendOTP} className="text-blue-600 font-bold hover:underline">Resend OTP</button>}
        </p>
      </form>
    </div>
  );
};

export default OTPVerificationPage;
