import { useState } from 'react';
import { Shield, Moon, Sun, Edit2, Check, AlertCircle } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import Avatar from '../components/Avatar';
import { AVATAR_COLORS, parseAvatarColor } from '../utils/avatarColors';

export default function Profile() {
  const { guest, updateProfile, promoteToAdmin, darkMode, toggleDarkMode, error, loading } = useAuthStore();

  const initialColor = parseAvatarColor(guest?.avatar_url, guest?.nickname);
  const [nickname, setNickname] = useState(guest?.nickname || '');
  const [avatarColor, setAvatarColor] = useState(initialColor);
  const [adminKey, setAdminKey] = useState('');
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [adminSuccess, setAdminSuccess] = useState(false);
  const [adminError, setAdminError] = useState('');

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileSuccess(false);
    if (!nickname.trim()) return;

    const success = await updateProfile(nickname.trim(), `solid:${avatarColor}`);
    if (success) {
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    }
  };

  const handlePromoteAdmin = async (e) => {
    e.preventDefault();
    setAdminSuccess(false);
    setAdminError('');
    if (!adminKey.trim()) return;

    const success = await promoteToAdmin(adminKey);
    if (success) {
      setAdminSuccess(true);
      setAdminKey('');
    } else {
      setAdminError(error || 'Failed to verify admin key.');
    }
  };

  const hasChanges =
    nickname.trim() !== (guest?.nickname || '') ||
    avatarColor !== initialColor;

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Profile Summary Card */}
      <div className="surface-card rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row items-center gap-5">
          <Avatar
            name={nickname || guest?.nickname}
            color={avatarColor}
            size="xl"
            status="online"
          />
          <div className="text-center sm:text-left min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 justify-center sm:justify-start">
              <span>{guest?.nickname}</span>
              {guest?.is_admin && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  <Shield size={12} /> Admin
                </span>
              )}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Active and visible in chat rooms
            </p>
          </div>
        </div>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Edit Form */}
        <div className="surface-card rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Edit2 size={16} className="text-indigo-600 dark:text-indigo-400" />
            Profile Settings
          </h2>
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="profile-nickname" className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Display Name
              </label>
              <input
                id="profile-nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Choose display name..."
                maxLength={20}
                required
                className="input-base"
              />
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Avatar Color
              </span>
              <div className="grid grid-cols-8 gap-1.5" role="radiogroup" aria-label="Choose avatar color">
                {AVATAR_COLORS.map((color) => {
                  const selected = avatarColor === color.hex;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      aria-label={color.label}
                      onClick={() => setAvatarColor(color.hex)}
                      style={{ backgroundColor: color.hex }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-white cursor-pointer ${
                        selected ? 'ring-2 ring-offset-2 ring-indigo-600 dark:ring-offset-slate-900' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      {selected && <Check size={14} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {profileSuccess && (
              <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium flex items-center gap-1.5">
                <Check size={14} /> Profile updated.
              </p>
            )}
            {error && (
              <p className="text-red-700 dark:text-red-400 text-xs font-medium flex items-center gap-1.5">
                <AlertCircle size={14} /> {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !hasChanges}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Appearance & Admin */}
        <div className="space-y-6">
          <div className="surface-card rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              {darkMode ? <Moon size={16} className="text-indigo-400" /> : <Sun size={16} className="text-indigo-600" />}
              Appearance
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Defaults to your system preference. Toggle manually at any time.
            </p>
            <button
              type="button"
              onClick={toggleDarkMode}
              className="w-full btn-ghost justify-between"
            >
              <span>{darkMode ? 'Dark Mode' : 'Light Mode'}</span>
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          {!guest?.is_admin && (
            <div className="surface-card rounded-2xl p-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Shield size={16} className="text-indigo-600 dark:text-indigo-400" />
                Admin Access
              </h2>
              <form onSubmit={handlePromoteAdmin} className="space-y-3">
                <input
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter admin secret key"
                  aria-label="Admin secret key"
                  className="input-base"
                />
                {adminSuccess && (
                  <p className="text-emerald-700 dark:text-emerald-400 text-xs font-medium flex items-center gap-1">
                    <Check size={14} /> Admin access granted.
                  </p>
                )}
                {adminError && (
                  <p className="text-red-700 dark:text-red-400 text-xs font-medium flex items-center gap-1">
                    <AlertCircle size={14} /> {adminError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={!adminKey.trim() || loading}
                  className="w-full btn-ghost"
                >
                  Verify Key
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
