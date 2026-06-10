import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useTheme } from '../context/ThemeContext.tsx';
import api from '../api.ts';
import { Layout } from '../components/Layout.tsx';
import { 
  User, 
  Mail, 
  Lock, 
  Settings as SettingsIcon, 
  Sun, 
  Moon, 
  Check, 
  Eye, 
  Activity,
  UserCheck,
  ShieldAlert,
  Save,
  HelpCircle
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { user, refreshUser, showToast } = useAuth();
  const { theme, toggleTheme } = useTheme();

  // Profile update fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [isSaving, setIsSaving] = useState(false);

  // Settings error tracker
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const validateSettingsField = (field: string, val: string) => {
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
      if (val && val.length < 6) {
        errorMap.password = 'New password must be at least 6 characters.';
      } else {
        delete errorMap.password;
      }
      if (confirmPassword && val !== confirmPassword) {
        errorMap.confirmPassword = 'Passwords do not match.';
      } else {
        delete errorMap.confirmPassword;
      }
    }
    if (field === 'confirmPassword') {
      if (password && val !== password) {
        errorMap.confirmPassword = 'Passwords do not match.';
      } else {
        delete errorMap.confirmPassword;
      }
    }
    setErrors(errorMap);
  };

  useEffect(() => {
    if (user) {
      setName(user.name);
      setEmail(user.email);
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationMap: any = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) {
      validationMap.name = 'Full name is required.';
    } else if (name.trim().length < 2) {
      validationMap.name = 'Name must be at least 2 characters.';
    }

    if (!email.trim()) {
      validationMap.email = 'Email address is required.';
    } else if (!emailRegex.test(email)) {
      validationMap.email = 'Enter a valid email address.';
    }

    if (password && password.length < 6) {
      validationMap.password = 'New password must be at least 6 characters.';
    }

    if (password && password !== confirmPassword) {
      validationMap.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(validationMap).length > 0) {
      setErrors(validationMap);
      showToast('Please correct validation errors on the form.', 'error');
      return;
    }

    setIsSaving(true);
    try {
      await api.put('/auth/profile', {
        name: name.trim(),
        email: email.trim(),
        password: password !== '' ? password : undefined
      });
      
      await refreshUser();
      showToast('Academic profile updated successfully!', 'success');
      setPassword('');
      setConfirmPassword('');
      setErrors({});
    } catch (err: any) {
      console.error('Update settings failed:', err);
      showToast(err.response?.data?.message || 'Failed to sync modifications.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Layout title="Account Settings">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 animate-in fade-in zoom-in duration-300">
        
        {/* Left Form: Edit Profile Account credentials (takes 7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 md:p-8 glow-purple"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
            }}
          >
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/10 text-violet-400">
                <UserCheck className="h-5.5 w-5.5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-white light:text-zinc-950">Update Academic Profile</h3>
                <p className="text-xs text-zinc-500">Edit credentials and secure passwords</p>
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              
              {/* Full Name */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      validateSettingsField('name', e.target.value);
                    }}
                    className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                      errors.name ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                    } px-10 py-3 text-xs text-white light:text-zinc-900 focus:outline-hidden transition-colors`}
                  />
                </div>
                {errors.name && (
                  <p className="text-[10px] text-red-500 font-medium pl-1 mt-0.5">{errors.name}</p>
                )}
              </div>

              {/* Email Address */}
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      validateSettingsField('email', e.target.value);
                    }}
                    className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                      errors.email ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                    } px-10 py-3 text-xs text-white light:text-zinc-900 focus:outline-hidden transition-colors`}
                  />
                </div>
                {errors.email && (
                  <p className="text-[10px] text-red-500 font-medium pl-1 mt-0.5">{errors.email}</p>
                )}
              </div>

              {/* Password split cards */}
              <div className="border-t border-white/5 light:border-zinc-200 pt-5 mt-5 space-y-4.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 block">Update Password (Optional)</span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Password Chosen */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          validateSettingsField('password', e.target.value);
                        }}
                        placeholder="Leave blank to keep current"
                        className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                          errors.password ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                        } px-10 py-2.5 text-xs text-white light:text-zinc-900 focus:outline-hidden placeholder-zinc-500 transition-colors`}
                      />
                    </div>
                    {errors.password && (
                      <p className="text-[10px] text-red-500 font-medium pl-1 mt-0.5">{errors.password}</p>
                    )}
                  </div>

                  {/* Confirm Password */}
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 block">Confirm New Password</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          validateSettingsField('confirmPassword', e.target.value);
                        }}
                        placeholder="Repeat password"
                        className={`w-full rounded-xl bg-white/4 light:bg-zinc-50 border ${
                          errors.confirmPassword ? 'border-red-500 focus:border-red-500' : 'border-white/5 light:border-zinc-200 focus:border-violet-500'
                        } px-10 py-2.5 text-xs text-white light:text-zinc-900 focus:outline-hidden placeholder-zinc-500 transition-colors`}
                      />
                    </div>
                    {errors.confirmPassword && (
                      <p className="text-[10px] text-red-500 font-medium pl-1 mt-0.5">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Submit Profile trigger */}
              <div className="flex justify-end pt-4">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold py-3 px-6 text-xs transition-colors cursor-pointer shadow-lg shadow-violet-500/10 disabled:opacity-50"
                >
                  {isSaving ? (
                    <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Save Modifications
                    </>
                  )}
                </button>
              </div>

            </form>
          </div>
        </div>

        {/* Right Form: Theme Presets Preference Controls (takes 5 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div 
            className="rounded-2xl border border-white/5 bg-[#0f0b1a]/60 p-6 glow-purple flex flex-col justify-between"
            style={{ 
              backgroundColor: theme === 'light' ? '#ffffff' : 'rgba(15, 11, 26, 0.6)',
              borderColor: theme === 'light' ? '#e4e4e7' : 'rgba(255, 255, 255, 0.05)'
            }}
          >
            <div>
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
                  <SettingsIcon className="h-5.5 w-5.5" />
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-white light:text-zinc-950">App Configuration</h3>
                  <p className="text-xs text-zinc-500">Fine-tune visual rendering styles</p>
                </div>
              </div>

              {/* Interactive Theme Cards */}
              <div className="space-y-3">
                <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 block">Visual Theme presets</span>

                <div className="grid grid-cols-2 gap-3">
                  
                  {/* Dark Mode toggle Card */}
                  <button
                    onClick={() => { if (theme === 'light') toggleTheme(); }}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                      theme === 'dark' 
                        ? 'border-violet-500 bg-violet-600/10 text-white' 
                        : 'border-white/5 bg-white/2 hover:bg-white/3 text-zinc-500'
                    }`}
                  >
                    <Moon className={`h-5 w-5 mb-2 ${theme === 'dark' ? 'text-violet-400 animate-pulse' : 'text-zinc-500'}`} />
                    <p className="text-xs font-bold block">Cosmic Slate</p>
                    <span className="text-[10px] text-zinc-500 block mt-0.5">Notion Dark (Default)</span>
                  </button>

                  {/* Light Mode toggle Card */}
                  <button
                    onClick={() => { if (theme === 'dark') toggleTheme(); }}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all ${
                      theme === 'light' 
                        ? 'border-violet-550 bg-violet-500/10 text-zinc-950 font-bold light:border-violet-500' 
                        : 'border-white/5 bg-white/2 hover:bg-white/3 text-zinc-500'
                    }`}
                  >
                    <Sun className={`h-5 w-5 mb-2 ${theme === 'light' ? 'text-amber-500' : 'text-zinc-500'}`} />
                    <p className="text-xs font-bold block">Refined Slate</p>
                    <span className="text-[10px] text-zinc-550 block mt-0.5 light:text-zinc-500">Notion Light Theme</span>
                  </button>

                </div>
              </div>
            </div>

            <div className="pt-6 border-t border-white/5 light:border-zinc-200 mt-8 space-y-3 font-mono text-[10px] text-zinc-500 leading-relaxed">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-violet-400 shrink-0" />
                <span>All parameters are safely persisted dynamically across triggers.</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </Layout>
  );
};
export default Settings;
