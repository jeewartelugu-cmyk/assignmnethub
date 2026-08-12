import React, { useState, useEffect, useRef } from 'react';

interface OTPVerificationProps {
  onVerify: (otp: string) => void;
  onResend: () => void;
  identifier: string;
}

export const OTPVerification: React.FC<OTPVerificationProps> = ({ onVerify, onResend, identifier }) => {
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(60);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const interval = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleResend = () => {
    setTimer(60);
    onResend();
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">
        We have sent a One-Time Password to: <span className="font-bold">{identifier}</span>
      </p>
      <input
        ref={inputRef}
        type="text"
        maxLength={6}
        value={otp}
        onChange={(e) => setOtp(e.target.value.replace(/[^0-9]/g, ''))}
        placeholder="Enter 6-digit OTP"
        className="w-full bg-[#2a3449] border border-white/10 rounded-lg p-3.5 text-white text-[15px] focus:outline-none focus:border-[#3b82f6] text-center tracking-[1em]"
      />
      
      <button 
        type="button"
        onClick={() => onVerify(otp)}
        className="w-full py-3.5 bg-[#3b82f6] hover:bg-blue-600 text-white rounded-lg font-bold text-[15px] transition-colors"
      >
        Verify OTP
      </button>

      <div className="text-center space-y-3">
        {timer > 0 ? (
          <p className="text-sm text-slate-400">Resend OTP in {timer}s</p>
        ) : (
          <button type="button" onClick={handleResend} className="text-sm text-blue-400 hover:text-blue-300 font-bold">
            Resend OTP
          </button>
        )}
        <p className="text-[11px] text-slate-500 leading-relaxed italic">
          If you don't see the OTP within a few minutes, please check your <strong>Spam</strong> or <strong>Junk</strong> folder.
        </p>
      </div>
    </div>
  );
};
