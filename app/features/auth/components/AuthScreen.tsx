'use client';

import { useState, useTransition } from 'react';
import { User, Group } from '../../permissions/types';
import Icon from '../../menu/components/Icon';

interface AuthScreenProps {
  users: User[];
  groups: Group[];
  onLoginSuccess: (user: User) => void;
  onRegisterSuccess: (newUser: User) => void;
}

export default function AuthScreen({
  users,
  groups,
  onLoginSuccess,
  onRegisterSuccess,
}: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [isPending, startTransition] = useTransition();

  // Common fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Signup fields
  const [name, setName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedGroupId, setSelectedGroupId] = useState('grp-guest');
  const [selectedColor, setSelectedColor] = useState('indigo');

  // Error and UI States
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Password Strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: 'None', color: 'bg-zinc-800' };
    let score = 0;
    if (pass.length >= 8) score += 1;
    if (/[A-Z]/.test(pass)) score += 1;
    if (/[0-9]/.test(pass)) score += 1;
    if (/[^A-Za-z0-9]/.test(pass)) score += 1;

    if (score <= 1) return { score, label: 'Weak', color: 'bg-rose-500' };
    if (score <= 3) return { score, label: 'Moderate', color: 'bg-amber-500' };
    return { score, label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(password);

  // Handlers
  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }

    startTransition(async () => {
      // Simulate real auth validation with slight network lag for realism
      await new Promise((resolve) => setTimeout(resolve, 850));

      const matchedUser = users.find(
        (u) =>
          u.email.toLowerCase() === email.toLowerCase().trim() &&
          (u.password === password || (!u.password && password === 'password'))
      );

      if (!matchedUser) {
        setError('Invalid system email or security credentials.');
        return;
      }

      setSuccess(`Authorization approved. Welcoming ${matchedUser.name}...`);
      setTimeout(() => {
        onLoginSuccess(matchedUser);
      }, 500);
    });
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Please input a valid system email address.');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Confirmation password does not match.');
      return;
    }

    const emailExists = users.some(
      (u) => u.email.toLowerCase() === email.toLowerCase().trim()
    );
    if (emailExists) {
      setError('A system node is already registered with this email.');
      return;
    }

    startTransition(async () => {
      // Simulate network verification
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const generatedId = `usr-${Date.now()}`;
      const newUserObj: User = {
        id: generatedId,
        name: name.trim(),
        email: email.toLowerCase().trim(),
        groupIds: [selectedGroupId],
        avatarColor: selectedColor,
        password: password,
      };

      onRegisterSuccess(newUserObj);
      setSuccess('Entity registration approved! System credentials active.');

      setTimeout(() => {
        onLoginSuccess(newUserObj);
      }, 700);
    });
  };

  // Switch between tabs cleanly
  const toggleMode = () => {
    setError('');
    setSuccess('');
    setIsLogin((prev) => !prev);
    setPassword('');
    setConfirmPassword('');
  };

  // Avatar colors catalog for UI display
  const colorCatalog = [
    { name: 'emerald', class: 'bg-emerald-500 text-emerald-950 border-emerald-400' },
    { name: 'indigo', class: 'bg-indigo-500 text-indigo-950 border-indigo-400' },
    { name: 'amber', class: 'bg-amber-500 text-amber-950 border-amber-400' },
    { name: 'zinc', class: 'bg-zinc-500 text-zinc-950 border-zinc-400' },
    { name: 'rose', class: 'bg-rose-500 text-rose-950 border-rose-400' },
  ];

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-zinc-950 font-sans text-zinc-100 overflow-hidden select-none">
      
      {/* Premium Space Dust & Glowing Orb Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-emerald-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-500/10 blur-[120px] pointer-events-none" />
      <div className="absolute top-[40%] right-[15%] w-[300px] h-[300px] rounded-full bg-rose-500/5 blur-[100px] pointer-events-none" />

      {/* Futuristic Node Grid Gridlines */}
      <div 
        className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-[0.15]" 
        style={{ pointerEvents: 'none' }}
      />

      {/* Main Glass Panel Box Container */}
      <div className="relative w-full max-w-[480px] p-8 mx-4 rounded-3xl bg-zinc-900/40 border border-zinc-800/80 backdrop-blur-2xl shadow-[0_0_80px_-15px_rgba(16,185,129,0.08)] transition-all duration-500 ease-out z-10 animate-fade-in">
        
        {/* Core Brand Banner */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center glow-primary mb-3.5 transform hover:rotate-12 transition-transform duration-300">
            <Icon name="Compass" className="text-emerald-400" size={28} />
          </div>
          <h1 className="text-xl font-extrabold tracking-wider uppercase bg-gradient-to-r from-zinc-100 via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
            MenuOS Gatekeeper
          </h1>
          <p className="text-[10px] tracking-widest text-emerald-400 font-mono mt-1 uppercase">
            System Node Security Portal
          </p>
        </div>

        {/* Tab Selection buttons */}
        <div className="grid grid-cols-2 p-1 mb-6 rounded-xl bg-zinc-950/80 border border-zinc-800/50">
          <button
            type="button"
            onClick={() => !isLogin && toggleMode()}
            className={`
              py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 flex items-center justify-center gap-2
              ${isLogin 
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold' 
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <Icon name="Key" size={13} />
            Access Node
          </button>
          <button
            type="button"
            onClick={() => isLogin && toggleMode()}
            className={`
              py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all duration-300 flex items-center justify-center gap-2
              ${!isLogin 
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold' 
                : 'text-zinc-500 hover:text-zinc-300'
              }
            `}
          >
            <Icon name="UserPlus" size={13} />
            Spawn Entity
          </button>
        </div>

        {/* Feedback Alert Cards */}
        {error && (
          <div className="flex items-center gap-3 p-3.5 mb-5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-400 text-xs animate-shake">
            <Icon name="AlertOctagon" size={16} className="shrink-0 text-rose-400" />
            <span className="font-semibold leading-normal">{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 p-3.5 mb-5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs animate-slide-in">
            <Icon name="CheckCircle" size={16} className="shrink-0 text-emerald-400" />
            <span className="font-semibold leading-normal">{success}</span>
          </div>
        )}

        {/* Form Body Layout */}
        {isLogin ? (
          /* LOGIN FORM */
          <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4.5">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                Security Email Address
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-400 transition-colors">
                  <Icon name="Mail" size={15} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="toppy@system.local"
                  required
                  disabled={isPending}
                  className="w-full pl-10.5 pr-4 py-3 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                Access Token Password
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-400 transition-colors">
                  <Icon name="Lock" size={15} />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  disabled={isPending}
                  className="w-full pl-10.5 pr-11 py-3 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                >
                  <Icon name={showPassword ? 'EyeOff' : 'Eye'} size={15} />
                </button>
              </div>
            </div>

            <div className="text-[10px] text-zinc-550 font-semibold mt-0.5 leading-relaxed pl-1">
              💡 <span className="font-bold text-zinc-400">Demo accounts:</span> toppy@system.local, jane.d@system.local (use password <span className="font-mono text-emerald-400 bg-emerald-500/5 px-1 py-0.25 rounded border border-emerald-500/10">password</span>)
            </div>

            <button
              type="submit"
              disabled={isPending}
              className={`
                mt-2.5 w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-zinc-950 font-bold text-xs tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2 border border-emerald-400/20 active:scale-[0.985] shadow-[0_4px_20px_-4px_rgba(16,185,129,0.3)]
                ${isPending ? 'opacity-70 cursor-not-allowed' : ''}
              `}
            >
              {isPending ? (
                <>
                  <Icon name="Loader2" size={14} className="animate-spin text-zinc-950" />
                  Granting Entrance...
                </>
              ) : (
                <>
                  <Icon name="ShieldAlert" size={14} className="text-zinc-950" />
                  Initialize Link
                </>
              )}
            </button>
          </form>
        ) : (
          /* SIGNUP FORM */
          <form onSubmit={handleSignupSubmit} className="flex flex-col gap-4">
            
            {/* Display Name Input */}
            <div className="flex flex-col gap-1.25">
              <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                Entity Display Name
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-400 transition-colors">
                  <Icon name="User" size={15} />
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Commander Shepard"
                  required
                  disabled={isPending}
                  className="w-full pl-10.5 pr-4 py-2.5 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                />
              </div>
            </div>

            {/* Email Address */}
            <div className="flex flex-col gap-1.25">
              <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                Node Identity Email
              </label>
              <div className="relative group">
                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 group-focus-within:text-emerald-400 transition-colors">
                  <Icon name="Mail" size={15} />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="shepard@alliance.local"
                  required
                  disabled={isPending}
                  className="w-full pl-10.5 pr-4 py-2.5 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                />
              </div>
            </div>

            {/* Password Fields */}
            <div className="grid grid-cols-2 gap-3.5">
              <div className="flex flex-col gap-1.25">
                <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                  Access Password
                </label>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                    <Icon name="Lock" size={13} />
                  </div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars"
                    required
                    disabled={isPending}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.25">
                <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                  Verify Password
                </label>
                <div className="relative group">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                    <Icon name="ShieldCheck" size={13} />
                  </div>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat token"
                    required
                    disabled={isPending}
                    className="w-full pl-9 pr-3 py-2.5 text-xs bg-zinc-950/65 rounded-xl border border-zinc-800 hover:border-zinc-700/80 focus:border-emerald-500/75 focus:outline-none transition-all placeholder-zinc-700 font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* Password Strength Indicator */}
            {password && (
              <div className="flex flex-col gap-1 px-1">
                <div className="flex justify-between text-[9px] font-bold text-zinc-500">
                  <span>PASSWORD STRENGTH:</span>
                  <span className={strength.score <= 1 ? 'text-rose-450' : strength.score <= 3 ? 'text-amber-400' : 'text-emerald-450'}>
                    {strength.label.toUpperCase()}
                  </span>
                </div>
                <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden flex gap-0.5">
                  <div className={`h-full flex-1 rounded-l-full transition-all duration-300 ${strength.score >= 1 ? strength.color : 'bg-zinc-800'}`} />
                  <div className={`h-full flex-1 transition-all duration-300 ${strength.score >= 2 ? strength.color : 'bg-zinc-800'}`} />
                  <div className={`h-full flex-1 transition-all duration-300 ${strength.score >= 3 ? strength.color : 'bg-zinc-800'}`} />
                  <div className={`h-full flex-1 rounded-r-full transition-all duration-300 ${strength.score >= 4 ? strength.color : 'bg-zinc-800'}`} />
                </div>
              </div>
            )}

            {/* Role / Group Selector */}
            <div className="flex flex-col gap-1.25">
              <label className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-1">
                Assign Command Authorization Group
              </label>
              <div className="relative">
                <select
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  disabled={isPending}
                  className="w-full pl-3 pr-8 py-2.5 rounded-xl bg-zinc-950/65 border border-zinc-800 hover:border-zinc-700 text-xs font-semibold text-zinc-200 transition focus:outline-none appearance-none cursor-pointer"
                >
                  {groups.map((g) => (
                    <option key={g.id} value={g.id} className="bg-zinc-900">
                      🛡️ {g.name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-500">
                  <Icon name="ChevronDown" size={13} />
                </div>
              </div>
            </div>

            {/* Avatar Theme Color Picker */}
            <div className="flex flex-col gap-1.5 px-0.5">
              <span className="text-[10px] font-bold text-zinc-500 tracking-wider uppercase font-mono pl-0.5">
                Node Visual Signature
              </span>
              <div className="flex gap-3">
                {colorCatalog.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    disabled={isPending}
                    className={`
                      w-7 h-7 rounded-full flex items-center justify-center transition-all duration-300 border-2 cursor-pointer
                      ${color.class}
                      ${selectedColor === color.name 
                        ? 'scale-115 ring-2 ring-emerald-500/20 ring-offset-2 ring-offset-zinc-950 border-white/60' 
                        : 'opacity-40 hover:opacity-80 scale-100 border-transparent'
                      }
                    `}
                  >
                    {selectedColor === color.name && (
                      <Icon name="Check" size={12} className="text-zinc-950 font-bold" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className={`
                mt-2.5 w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-zinc-950 font-bold text-xs tracking-wider uppercase transition-all duration-300 flex items-center justify-center gap-2 border border-emerald-400/20 active:scale-[0.985] shadow-[0_4px_20px_-4px_rgba(16,185,129,0.3)]
                ${isPending ? 'opacity-70 cursor-not-allowed' : ''}
              `}
            >
              {isPending ? (
                <>
                  <Icon name="Loader2" size={14} className="animate-spin text-zinc-950" />
                  Spawning Entity Node...
                </>
              ) : (
                <>
                  <Icon name="Cpu" size={14} className="text-zinc-950" />
                  Initialize Entity Spawner
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
