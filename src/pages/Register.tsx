import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, User, Mail, Lock, Check, Sparkles, AlertCircle, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const Register: React.FC = () => {
  const { register, showToast } = useAuth();
  const { theme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Custom Registration Error modal state
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState('');
  
  // Real-time error state trackers
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const validateField = (field: string, val: string) => {
    const errorMap = { ...errors };
    
    if (field === 'name') {
      if (!val.trim()) {
        errorMap.name = 'Full name is required.';
      } else if (val.trim().length < 2) {
        errorMap.name = 'Name must be at least 2 characters.';
      } else {
        delete errorMap.name;
      }
    }

    if (field === 'email') {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!val.trim()) {
        errorMap.email = 'Email address is required.';
      } else if (!emailRegex.test(val)) {
        errorMap.email = 'Enter a valid email address.';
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

      if (confirmPassword && val !== confirmPassword) {
        errorMap.confirmPassword = 'Passwords do not match.';
      } else if (confirmPassword && val === confirmPassword) {
        delete errorMap.confirmPassword;
      }
    }

    if (field === 'confirmPassword') {
      if (!val) {
        errorMap.confirmPassword = 'Confirm your password.';
      } else if (val !== password) {
        errorMap.confirmPassword = 'Passwords do not match.';
      } else {
        delete errorMap.confirmPassword;
      }
    }

    setErrors(errorMap);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalErrors: any = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) finalErrors.name = 'Full name is required.';
    else if (name.trim().length < 2) finalErrors.name = 'Name must be at least 2 characters.';

    if (!email.trim()) {
      finalErrors.email = 'Email address is required.';
    } else if (!emailRegex.test(email)) {
      finalErrors.email = 'Enter a valid email address.';
    }

    if (!password) {
      finalErrors.password = 'Password is required.';
    } else if (password.length < 6) {
      finalErrors.password = 'Password must be at least 6 characters.';
    }

    if (password !== confirmPassword) {
      finalErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(finalErrors).length > 0) {
      setErrors(finalErrors);
      setModalErrorMessage('Please ensure you have filled out your name, a valid email address, and matching passwords with at least 6 characters.');
      setShowErrorModal(true);
      showToast('Please correct validation errors on the form.', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      await register(name, email, password);
      navigate('/');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || 'Registration has failed. The email address might already be in use.';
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
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 font-bold text-white shadow-xl shadow-violet-500/30">
            <GraduationCap className="h-8 w-8" />
          </div>
          <h2 className="font-display text-3xl font-extrabold text-white light:text-zinc-900 tracking-tight">
            Create account
          </h2>
          <p className="text-sm text-zinc-400 light:text-zinc-500">
            Start structuring your daily flow right away.
          </p>
        </div>

        {/* Input Form */}
        <div 
          className="glass-card shadow-2xl rounded-2xl border p-8 space-y-6 glow-purple"
          style={{
            backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.7)',
            borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(139, 92, 246, 0.1)',
          }}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    validateField('name', e.target.value);
                  }}
                  placeholder="e.g. Marie Curie"
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.name ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-10 py-2.5 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.name && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.name}</p>
              )}
            </div>

            {/* Email Address */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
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
                  } px-10 py-2.5 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.email && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.email}</p>
              )}
            </div>

            {/* Choose Password */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                Choose Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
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
                  } px-10 py-2.5 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.password && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.password}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400 light:text-zinc-600 block">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    validateField('confirmPassword', e.target.value);
                  }}
                  placeholder="Repeat your password"
                  className={`w-full rounded-xl bg-white/4 light:bg-zinc-55 border ${
                    errors.confirmPassword ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                  } px-10 py-2.5 text-sm text-white light:text-zinc-900 placeholder-zinc-500 focus:outline-hidden transition-colors`}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-[11px] text-red-500 font-medium pl-1 mt-0.5">{errors.confirmPassword}</p>
              )}
            </div>

            {/* Register button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-3 text-sm transition-all duration-200 focus:outline-hidden disabled:opacity-50 cursor-pointer shadow-lg shadow-violet-500/10"
            >
              {isSubmitting ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Sign Up
                </>
              )}
            </button>
          </form>
        </div>

        {/* Footer Toggle Link */}
        <div className="text-center text-sm text-zinc-400 light:text-zinc-500">
          Already have an account?{' '}
          <Link to="/login" className="text-violet-400 font-semibold hover:underline">
            Login instead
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
              className="absolute inset-0 bg-black/60 backdrop-blur-xs animate-fade-in"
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
                Registration Failed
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
