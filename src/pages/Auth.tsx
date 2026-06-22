import React, { useState } from 'react';
import { FolderLock, ShieldCheck, Mail, Lock, User, Sparkles, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { supabase } from '../lib/supabaseClient';

interface AuthProps {
  setPage: (page: string) => void;
}

export const Auth: React.FC<AuthProps> = ({ setPage }) => {
  const { login } = useApp();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');

  // Touched states for real-time validation tracking
  const [emailTouched, setEmailTouched] = useState(false);
  const [nameTouched, setNameTouched] = useState(false);
  const [passwordTouched, setPasswordTouched] = useState(false);
  const [confirmPasswordTouched, setConfirmPasswordTouched] = useState(false);

  // Submission attempted state
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Forgot Key states
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2>(1);
  const [forgotEmail, setForgotEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  const validateEmail = (mail: string) => {
    if (!mail.trim()) return 'Email is required';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(mail.trim())) return 'Invalid email format';
    return '';
  };

  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[!@#$%^&*(),.?":{}|<>_\-+=]/.test(password);
  const isPasswordValid = hasMinLen && hasUpper && hasLower && hasNumber && hasSpecial;

  // Real-time Field Errors
  const getEmailError = () => {
    if (!emailTouched && !submitAttempted) return '';
    return validateEmail(email);
  };

  const getPasswordError = () => {
    if (!passwordTouched && !submitAttempted) return '';
    if (!password) return 'Password is required';
    if (activeTab === 'register' && !hasMinLen) {
      return 'Password too short';
    }
    return '';
  };

  const getConfirmPasswordError = () => {
    if (activeTab !== 'register') return '';
    if (!confirmPasswordTouched && !submitAttempted) return '';
    if (!confirmPassword) return 'Confirm Password is required';
    if (password !== confirmPassword) return 'Passwords do not match';
    return '';
  };

  const getNameError = () => {
    if (activeTab !== 'register') return '';
    if (!nameTouched && !submitAttempted) return '';
    if (!name.trim()) return 'Full Name is required';
    return '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitAttempted(true);

    // Validate inputs
    const emailErr = validateEmail(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    if (!password) {
      setError('Password is required');
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();

    try {
      if (activeTab === 'login') {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || 'platform.owner@lifevault.ai').trim().toLowerCase();
        const destPage = trimmedEmail === adminEmail ? 'admin' : 'dashboard';

        if (error) throw error;
        
        login(trimmedEmail, data.user.user_metadata?.name || 'User');
        setPage(destPage);
      } else {
        if (!name.trim()) {
          setError('Full Name is required');
          return;
        }

        if (password.length < 8) {
          setError('Password too short');
          return;
        }

        if (!isPasswordValid) {
          setError('Password must meet complexity requirements');
          return;
        }

        if (password !== confirmPassword) {
          setError('Passwords do not match');
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: {
              name: name.trim()
            }
          }
        });

        if (error) throw error;

        // If auto-confirm is enabled in Supabase, data.user will be present
        if (data.user) {
          const destPageRegister = trimmedEmail === (import.meta.env.VITE_ADMIN_EMAIL || 'platform.owner@lifevault.ai').trim().toLowerCase() ? 'admin' : 'dashboard';
          login(trimmedEmail, name.trim());
          setPage(destPageRegister);
        } else {
          setError('Please check your email to verify your account.');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  };


  const resetFields = () => {
    setEmail('');
    setName('');
    setPassword('');
    setConfirmPassword('');
    setError('');
    setEmailTouched(false);
    setNameTouched(false);
    setPasswordTouched(false);
    setConfirmPasswordTouched(false);
    setSubmitAttempted(false);
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const trimmedEmail = forgotEmail.trim().toLowerCase();

    if (!trimmedEmail) {
      setForgotError('Email is required');
      return;
    }

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/#reset-password`
      });

      if (error) {
        setForgotError(error.message);
        return;
      }

      setForgotSuccess(`Password reset email sent to ${trimmedEmail}. Check your inbox and follow the link.`);
      setTimeout(() => {
        closeForgotModal();
      }, 4000);
    } catch (err: any) {
      setForgotError(err.message || 'Failed to send reset email');
    }
  };

  const closeForgotModal = () => {
    setShowForgotModal(false);
    setForgotStep(1);
    setForgotEmail('');
    setNewPassword('');
    setForgotError('');
    setForgotSuccess('');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 relative">
      {/* Background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-brand-500/10 blur-[100px] rounded-full pointer-events-none" />

      {/* Main card */}
      <div className="w-full max-w-md glass-card p-8 border-slate-800/80 shadow-2xl relative z-10">
        
        {/* Header */}
        <div className="flex flex-col items-center mb-6">
          <div 
            onClick={() => setPage('landing')}
            className="p-3 rounded-xl bg-brand-500/20 text-brand-400 mb-4 cursor-pointer hover:scale-105 transition-transform"
          >
            <FolderLock className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-1.5">
            LifeVault <span className="text-[9px] bg-brand-500/20 text-brand-400 px-1.5 py-0.5 rounded font-medium flex items-center gap-0.5"><Sparkles className="w-2.5 h-2.5" /> AI</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1.5">Enter credentials to unlock secure digital assets</p>
        </div>

        {/* Global Error Banner */}
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-xs font-medium text-rose-400 text-center animate-shake">
            {error}
          </div>
        )}

        {/* Tabs */}
        <div className="flex bg-slate-950 border border-slate-900 rounded-xl p-1 mb-6">
          <button
            onClick={() => {
              setActiveTab('login');
              resetFields();
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors
              ${activeTab === 'login' 
                ? 'bg-brand-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-white'}`}
          >
            Access Vault (Sign In)
          </button>
          <button
            onClick={() => {
              setActiveTab('register');
              resetFields();
            }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors
              ${activeTab === 'register' 
                ? 'bg-brand-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-white'}`}
          >
            Create Vault (Register)
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'register' && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Full Name</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="text"
                  required
                  placeholder="Enter your name"
                  value={name}
                  onBlur={() => setNameTouched(true)}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameTouched) setNameTouched(true);
                  }}
                  className="glass-input pl-11 py-2.5 text-sm w-full"
                />
              </div>
              {getNameError() && (
                <p className="text-[10px] text-rose-400 font-semibold mt-1">{getNameError()}</p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onBlur={() => setEmailTouched(true)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailTouched) setEmailTouched(true);
                }}
                className="glass-input pl-11 py-2.5 text-sm w-full"
              />
            </div>
            {getEmailError() && (
              <p className="text-[10px] text-rose-400 font-semibold mt-1">{getEmailError()}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Vault Decryption Passphrase</label>
              {activeTab === 'login' && (
                <button 
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setShowForgotModal(true);
                  }}
                  className="text-[10px] text-brand-400 hover:text-brand-300 font-semibold cursor-pointer"
                >
                  Forgot Key?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
              <input
                type="password"
                required
                placeholder="Master passphrase"
                value={password}
                onBlur={() => setPasswordTouched(true)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (passwordTouched) setPasswordTouched(true);
                }}
                className="glass-input pl-11 py-2.5 text-sm w-full"
              />
            </div>
            {getPasswordError() && (
              <p className="text-[10px] text-rose-400 font-semibold mt-1">{getPasswordError()}</p>
            )}
          </div>

          {activeTab === 'register' && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Confirm Vault Passphrase</label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="Confirm passphrase"
                  value={confirmPassword}
                  onBlur={() => setConfirmPasswordTouched(true)}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (confirmPasswordTouched) setConfirmPasswordTouched(true);
                  }}
                  className="glass-input pl-11 py-2.5 text-sm w-full"
                />
              </div>
              {getConfirmPasswordError() && (
                <p className="text-[10px] text-rose-400 font-semibold mt-1">{getConfirmPasswordError()}</p>
              )}
            </div>
          )}

          {activeTab === 'register' && (
            <div className="text-[10px] space-y-1 bg-slate-950/80 p-3 rounded-xl border border-slate-900">
              <p className="font-bold text-slate-400 mb-1">Passphrase Strength checklist:</p>
              <div className="flex items-center gap-1.5">
                <span className={hasMinLen ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {hasMinLen ? '☑' : '□'} Minimum 8 characters
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasUpper ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {hasUpper ? '☑' : '□'} At least 1 uppercase letter
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasLower ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {hasLower ? '☑' : '□'} At least 1 lowercase letter
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasNumber ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {hasNumber ? '☑' : '□'} At least 1 number
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={hasSpecial ? 'text-emerald-400 font-medium' : 'text-slate-500'}>
                  {hasSpecial ? '☑' : '□'} At least 1 special character (@, #, $, etc.)
                </span>
              </div>
            </div>
          )}

          <button 
            type="submit" 
            className="w-full btn-primary py-3 mt-6 text-sm font-semibold flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4.5 h-4.5 text-white" />
            <span>{activeTab === 'login' ? 'Unlock & Decrypt Vault' : 'Initialize Encrypted Vault'}</span>
          </button>
        </form>

        {/* Admin tip — only shown on login tab */}
        {activeTab === 'login' && (
          <div className="mt-5 p-3 rounded-xl border border-brand-500/20 bg-brand-500/5 flex items-start gap-2.5">
            <Shield className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-bold text-brand-300">Platform Owner?</p>
              <p className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">
                Log in with your registered email. If your email is set as admin in the platform config, you'll see the <span className="text-brand-400 font-semibold">Admin Dashboard</span> in the sidebar automatically.
              </p>
            </div>
          </div>
        )}

      </div>

      {/* Forgot Key Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="w-full max-w-sm glass-card border-slate-800 shadow-2xl p-6 relative">
            <button
              onClick={closeForgotModal}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-500 hover:text-white"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            <h3 className="text-lg font-bold text-white mb-2">Vault Recovery</h3>
            <p className="text-xs text-slate-400 mb-6">
              Enter your registered email and we'll send you a password reset link.
            </p>

            {forgotError && (
              <div className="mb-4 p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-[11px] font-medium text-rose-400 text-center">
                {forgotError}
              </div>
            )}
            
            {forgotSuccess && (
              <div className="mb-4 p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-medium text-emerald-400 text-center">
                {forgotSuccess}
              </div>
            )}

            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-slate-500" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="glass-input pl-11 py-2.5 text-sm w-full"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="w-full btn-primary py-2.5 mt-2 text-sm font-semibold flex items-center justify-center gap-2"
              >
                <span>Send Reset Link</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
