import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useRouter } from '../hooks/useRouter';
import {
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export const UpdatePasswordPage: React.FC = () => {
  const { navigate } = useRouter();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [message, setMessage] = useState('');

  const handleUpdatePassword = async (
    e: React.FormEvent
  ) => {
    e.preventDefault();

    setMessage('');

    if (password.length < 6) {
      setMessage('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setMessage('Passwords do not match.');
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password,
    });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    setLoading(false);
    setSuccess(true);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#030305] text-white flex items-center justify-center px-4 py-16">

      {/* =========================================================
          BACKGROUND
      ========================================================= */}

      <div className="pointer-events-none absolute inset-0">

        {/* Main purple atmosphere */}
        <div
          className="absolute left-1/2 top-[25%] -translate-x-1/2 w-[650px] h-[650px] rounded-full bg-purple-700/20 blur-[150px]"
        />

        {/* Secondary indigo atmosphere */}
        <div
          className="absolute left-[15%] bottom-[-250px] w-[550px] h-[550px] rounded-full bg-indigo-700/20 blur-[150px]"
        />

        {/* Top atmosphere */}
        <div
          className="absolute right-[5%] top-[-250px] w-[450px] h-[450px] rounded-full bg-violet-600/20 blur-[130px]"
        />

        <svg className="auth-network-map absolute inset-0 h-full w-full" viewBox="0 0 1200 800" aria-hidden="true">
          <path className="auth-signal" d="M-40 565H250L360 455H600L720 575H920L1040 455H1240" />
          <path className="auth-signal auth-signal-secondary" d="M180 -40V185L300 305H495L585 215H800L910 325V540" />
          <circle className="auth-node" cx="360" cy="455" r="4" />
          <circle className="auth-node auth-node-delayed" cx="720" cy="575" r="4" />
          <circle className="auth-node" cx="585" cy="215" r="4" />
          <circle className="auth-node auth-node-delayed" cx="910" cy="325" r="4" />
        </svg>

        {/* Subtle grid */}
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
            backgroundSize: '55px 55px',
          }}
        />

      </div>

      {/* =========================================================
          BACK BUTTON
      ========================================================= */}

      <motion.button
        initial={{ opacity: 0, x: -15 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        onClick={() => navigate('/')}
        className="absolute top-6 left-6 z-30 flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Home
      </motion.button>

      {/* =========================================================
          MAIN CONTENT
      ========================================================= */}

      <div className="relative z-10 w-full max-w-md">

        {/* =======================================================
            LOGO ANIMATION AREA
        ======================================================= */}

        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mb-6 flex h-28 w-48 items-center justify-center"
        >
          <img src="/logo.png" alt="Butterfly Network" className="relative z-10 h-70 w-70 object-contain" />
          <span className="auth-logo-signal absolute inset-x-5 bottom-2" aria-hidden="true" />
        </motion.div>

        {/* =======================================================
            PASSWORD CARD
        ======================================================= */}

        <motion.div
          initial={{
            opacity: 0,
            y: 35,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            duration: 0.7,
            delay: 0.25,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="rounded-3xl border border-purple-500/20 bg-[#0b0b0f]/85 backdrop-blur-2xl p-7 sm:p-9 shadow-[0_30px_100px_rgba(0,0,0,0.65)]"
        >

          <AnimatePresence mode="wait">

            {!success ? (

              <motion.div
                key="password-form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.97,
                }}
              >

                {/* Header */}
                <div className="text-center mb-8">

                  <div className="inline-flex items-center justify-center gap-2 mb-4 px-3 py-1.5 rounded-full border border-purple-500/20 bg-purple-500/5">
                    <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />

                    <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-300">
                      Account Security
                    </span>
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                    Create New Password
                  </h1>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    Choose a strong new password for your
                    Butterfly Network account.
                  </p>

                </div>

                {/* Error */}
                <AnimatePresence>
                  {message && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        y: -10,
                        height: 0,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        height: 'auto',
                      }}
                      exit={{
                        opacity: 0,
                        y: -10,
                        height: 0,
                      }}
                      className="mb-5 overflow-hidden"
                    >
                      <div className="flex items-start gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span>{message}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <form
                  onSubmit={handleUpdatePassword}
                  className="space-y-5"
                >

                  {/* New password */}
                  <div>

                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      New Password
                    </label>

                    <div className="relative">

                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />

                      <input
                        type={
                          showPassword
                            ? 'text'
                            : 'password'
                        }
                        value={password}
                        onChange={(e) =>
                          setPassword(e.target.value)
                        }
                        placeholder="Enter new password"
                        disabled={loading}
                        className="w-full rounded-xl border border-white/10 bg-black/40 px-12 py-3.5 pr-12 text-white placeholder:text-slate-600 outline-none transition-all focus:border-purple-500/60 focus:ring-2 focus:ring-purple-500/10 disabled:opacity-60"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowPassword(!showPassword)
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>

                    </div>

                  </div>

                  {/* Confirm password */}
                  <div>

                    <label className="block text-sm font-medium text-slate-300 mb-2">
                      Confirm Password
                    </label>

                    <div className="relative">

                      <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-purple-400" />

                      <input
                        type={
                          showConfirmPassword
                            ? 'text'
                            : 'password'
                        }
                        value={confirmPassword}
                        onChange={(e) =>
                          setConfirmPassword(
                            e.target.value
                          )
                        }
                        placeholder="Confirm new password"
                        disabled={loading}
                        className="w-full rounded-xl border border-white/10 bg-black/40 px-12 py-3.5 pr-12 text-white placeholder:text-slate-600 outline-none transition-all focus:border-purple-500/60 focus:ring-2 focus:ring-purple-500/10 disabled:opacity-60"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowConfirmPassword(
                            !showConfirmPassword
                          )
                        }
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white transition-colors"
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-5 h-5" />
                        ) : (
                          <Eye className="w-5 h-5" />
                        )}
                      </button>

                    </div>

                  </div>

                  {/* Password strength */}
                  <div className="space-y-2">

                    <div className="flex gap-1">

                      {[1, 2, 3, 4].map((item) => {
                        const strength =
                          password.length >= 12
                            ? 4
                            : password.length >= 9
                            ? 3
                            : password.length >= 6
                            ? 2
                            : password.length > 0
                            ? 1
                            : 0;

                        return (
                          <motion.div
                            key={item}
                            animate={{
                              opacity:
                                item <= strength
                                  ? 1
                                  : 0.15,
                            }}
                            className="h-1 flex-1 rounded-full bg-purple-500"
                          />
                        );
                      })}

                    </div>

                    <p className="text-[11px] text-slate-600">
                      Use at least 6 characters. A longer password
                      is recommended.
                    </p>

                  </div>

                  {/* Update button */}
                  <motion.button
                    whileHover={{
                      scale: loading ? 1 : 1.01,
                    }}
                    whileTap={{
                      scale: loading ? 1 : 0.98,
                    }}
                    type="submit"
                    disabled={loading}
                    className="relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-purple-600 via-violet-600 to-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-purple-950/40 transition-all disabled:cursor-not-allowed disabled:opacity-60"
                  >

                    {/* Light sweep */}
                    {!loading && (
                      <motion.div
                        animate={{
                          x: ['-130%', '130%'],
                        }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          repeatDelay: 1.8,
                          ease: 'linear',
                        }}
                        className="absolute inset-y-0 w-20 bg-white/15 skew-x-12 blur-sm"
                      />
                    )}

                    <span className="relative z-10 flex items-center justify-center gap-2">

                      {loading ? (
                        <>
                          <span className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                          Updating Password...
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4" />
                          Update Password
                        </>
                      )}

                    </span>

                  </motion.button>

                </form>

                <p className="mt-6 text-center text-[11px] text-slate-600">
                  Your password is securely handled by Supabase.
                </p>

              </motion.div>

            ) : (

              /* =================================================
                 SUCCESS SCREEN
              ================================================= */

              <motion.div
                key="success"
                initial={{
                  opacity: 0,
                  scale: 0.9,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                }}
                className="text-center py-4"
              >

                {/* Success icon */}
                <motion.div
                  initial={{
                    scale: 0,
                    rotate: -30,
                  }}
                  animate={{
                    scale: 1,
                    rotate: 0,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: 180,
                    damping: 12,
                  }}
                  className="mx-auto mb-6 w-20 h-20 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shadow-[0_0_35px_rgba(16,185,129,0.15)]"
                >
                  <CheckCircle2 className="w-10 h-10 text-emerald-400" />
                </motion.div>

                <h1 className="text-2xl sm:text-3xl font-bold">
                  Password Updated!
                </h1>

                <p className="mt-3 text-sm leading-6 text-slate-400">
                  Your Butterfly Network password has been
                  successfully updated.
                </p>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => navigate('/')}
                  className="mt-7 w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-purple-950/40 hover:from-purple-500 hover:to-indigo-500 transition-all"
                >
                  Return to Butterfly Network
                </motion.button>

              </motion.div>

            )}

          </AnimatePresence>

        </motion.div>

        {/* Footer text */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 text-center text-[11px] text-slate-700"
        >
          Butterfly Network • Minecraft Server Network
        </motion.p>

      </div>

    </div>
  );
};