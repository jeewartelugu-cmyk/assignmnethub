import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register } from '../services/auth.service';

const RegistrationPage: React.FC = () => {
  const [formData, setFormData] = useState({ name: '', email: '', mobile: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    try {
      await register(formData);
      navigate('/verify-otp', { state: { email: formData.email } });
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed.');
    }
  };

  return (
    <div className="flex justify-center items-center h-screen">
      <form onSubmit={handleSubmit} className="w-full max-w-md p-8 bg-white border border-slate-200 rounded-3xl space-y-4">
        <h2 className="text-xl font-bold">Create Account</h2>
        <input type="text" placeholder="Full Name" className="form-input w-full" onChange={e => setFormData({...formData, name: e.target.value})} />
        <input type="email" placeholder="Email Address" className="form-input w-full" onChange={e => setFormData({...formData, email: e.target.value})} />
        <input type="text" placeholder="Mobile Number" className="form-input w-full" onChange={e => setFormData({...formData, mobile: e.target.value})} />
        <input type="password" placeholder="Password" className="form-input w-full" onChange={e => setFormData({...formData, password: e.target.value})} />
        <input type="password" placeholder="Confirm Password" className="form-input w-full" onChange={e => setFormData({...formData, confirmPassword: e.target.value})} />
        {error && <p className="text-red-600 text-xs">{error}</p>}
        <button type="submit" className="btn-primary w-full">Register</button>
      </form>
    </div>
  );
};

export default RegistrationPage;
