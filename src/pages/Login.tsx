import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, LogIn, ArrowRight, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Login: React.FC = () => {
  const { login, showToast } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Custom Error Modal state
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');
  
  const [errors, setErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const validateField = (field: string, val: string) => {
    const errorMap = { ...errors };
    if (field === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!val.trim()) {
        errorMap.email = 'Email address is required.';
      } else if (!emailRegex.test(val)) {
        errorMap.email = 'Please enter a valid email address.';
      } else {
        delete errorMap.email;
      }
    }
    if (field === 'password') {
      if (!val) {
        errorMap.password = 'Password is required.';
      } else if (val.length < 6) {
        errorMap.password = 'Password must be at least 6 characters.';
      } else {
        delete errorMap.password;
      }
    }
    setErrors(errorMap);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalErrors: any = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email.trim()) {
      finalErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(email)) {
      finalErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      finalErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      finalErrors.password = 'Password must be at least 6 characters.';
    }

    if (Object.keys(finalErrors).length > 0) {
      setErrors(finalErrors);
      setModalErrorMessage('Please enter a valid email address and a password with at least 6 characters before continuing.');
      setShowErrorModal(true);
      showToast('Please correct form validation errors.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Login failed. Invalid username or password.';
      setModalErrorMessage(errorMsg);
      setShowErrorModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div 
      className="flex min-h-screen items-center justify-center bg-[#07050d] px-4 py-12 transition-colors duration-300"
      style={{
        backgroundColor: theme === 'light' ? '#fafafa' : '#07050d',
      }}
    >
      <div className="w-full max-w-md space-y-6">
        {/* Brand visual emblem */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 font-bold text-white shadow-xl shadow-violet-500/30 animate-pulse">
            <GraduationCap className="h-8 w-8" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white light:text-zinc-900 tracking-tight">
            Welcome to <span className="text-violet-500">StudyFlow</span>
          </h2>
          <p className="text-sm text-zinc-400 light:text-zinc-500 max-w-xs">
            Sync your study sessions, visualize progress, and manage resources seamlessly.
          </p>
        </div>

        {/* Input interface card */}
        <div 
          className="glass-card shadow-2xl rounded-2xl border p-8 space-y-6 glow-purple"
          style={{
            backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.7)',
            borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.1)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4.5">
            {/* Email field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    validateField('email', e.target.value);
                  }}
                  placeholder="name@example.com"
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.email ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-10 py-3 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.email}</p>
              )}
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                  Password
                </label>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 h-4 w-4 text-zinc-500" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    validateField('password', e.target.value);
                  }}
                  placeholder="Min 6 characters"
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.password ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-10 py-3 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.password && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.password}</p>
              )}
            </div>

            {/* Sign in button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-3 text-sm transition-all duration-200 focus:outline-hidden disabled:opacity-50 cursor-pointer shadow-lg shadow-violet-500/10"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4.5 w-4.5" />
                  Sign In
                </>
              )}
            </button>
          </form>


        </div>

        {/* Footer help link */}
        <div className="text-center text-sm text-zinc-400 light:text-zinc-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-violet-400 font-semibold hover:underline">
            Create account
          </Link>
        </div>
      </div>

      {/* Custom Error Popup Modal */}
      <AnimatePresence>
        {showErrorModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowErrorModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            
            {/* Modal Box */}
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              transition={{ type: 'spring', duration: 0.4 }}
              className="relative w-full max-w-sm rounded-2xl border bg-[#0f0b1a] p-6 shadow-2xl glow-purple z-10 text-center"
              style={{
                backgroundColor: theme === 'light' ? '#ffffff' : '#0f0b1a',
                borderColor: theme === 'light' ? '#fee2e2' : 'rgba(239, 68, 68, 0.2)',
              }}
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowErrorModal(false)}
                className="absolute top-4 right-4 text-zinc-500 hover:text-zinc-750 dark:hover:text-zinc-300 transition-colors cursor-pointer"
                aria-label="Close error modal"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Alert Icon */}
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-500/10 text-red-500">
                <AlertCircle className="h-6 w-6 animate-pulse" />
              </div>

              {/* Title */}
              <h3 className="text-base font-bold text-white light:text-zinc-950 mb-2">
                Authentication Failed
              </h3>

              {/* Message */}
              <p className="text-xs text-zinc-400 light:text-zinc-650 leading-relaxed mb-6">
                {modalErrorMessage}
              </p>

              {/* Action Button */}
              <button
                onClick={() => setShowErrorModal(false)}
                className="w-full rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2.5 text-xs transition-all duration-200 shadow-md shadow-violet-500/10 cursor-pointer"
              >
                Go Back & Try Again
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
