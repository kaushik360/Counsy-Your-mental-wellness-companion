import React, { useState, useEffect, useRef } from 'react';
import Layout from '../components/Layout';
import { ArrowLeft, Check, RefreshCw, User, Camera, Image as ImageIcon, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getUser, updateUserProfile } from '../services/storage';
import { updateProfile } from '../services/auth';
import { useAuth } from '../context/AuthContext';
import { User as UserType } from '../types';

const EditProfile: React.FC = () => {
  const navigate = useNavigate();
  const { user: supabaseUser, loading, refreshUser } = useAuth();
  const [user, setUser] = useState<UserType | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [name, setName] = useState('');
  // We now track the full URL for preview, whether it's an upload or a generated avatar
  const [previewUrl, setPreviewUrl] = useState('');
  // We keep the seed just in case they want to switch back to generated
  const [avatarSeed, setAvatarSeed] = useState(''); 
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (loading) return;
    const u = supabaseUser || getUser();
    if (u) {
      setUser(u);
      setName(u.name);
      setPreviewUrl(u.avatarUrl);
      
      // Try to extract seed if it was a dicebear url
      try {
        const url = new URL(u.avatarUrl);
        if (url.hostname.includes('dicebear')) {
            const seed = url.searchParams.get('seed') || u.username;
            setAvatarSeed(seed);
        } else {
            setAvatarSeed(u.username);
        }
      } catch (e) {
        setAvatarSeed(u.username);
      }
    } else {
      navigate('/auth');
    }
  }, [navigate, supabaseUser, loading]);

  const handleSave = async () => {
    if (!user) return;
    setIsSaving(true);
    setSaveError(null);

    if (supabaseUser) {
      // Save to the Supabase profile so the change survives refreshes and other devices
      const result = await updateProfile(user.id, { name: name.trim() || user.name, avatar_url: previewUrl });
      if (!result.success) {
        setSaveError(result.message || 'Could not save your profile. Please try again.');
        setIsSaving(false);
        return;
      }
      await refreshUser();
    } else {
      updateUserProfile({ ...user, name, avatarUrl: previewUrl });
    }

    setIsSaving(false);
    navigate('/profile');
  };

  const regenerateAvatar = () => {
    const newSeed = Math.random().toString(36).substring(7);
    setAvatarSeed(newSeed);
    setPreviewUrl(`https://api.dicebear.com/7.x/avataaars/svg?seed=${newSeed}`);
  };

  // Photos are stored in the profile row, so shrink them to a small square JPEG first
  // (a few tens of KB instead of megabytes loaded on every page).
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setSaveError('Please choose an image file.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setSaveError('That photo is too large. Please choose one under 10 MB.');
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const size = 256;
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(
          img,
          (img.naturalWidth - side) / 2,
          (img.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size
        );
        setPreviewUrl(canvas.toDataURL('image/jpeg', 0.85));
        setSaveError(null);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setSaveError("We couldn't read that image. Try a JPG or PNG.");
    };
    img.src = url;
  };

  // Show loading spinner instead of null
  if (!user) {
    return (
      <Layout withNav className="items-center justify-center">
        <Loader2 className="w-8 h-8 text-teal-500 animate-spin" />
      </Layout>
    );
  }

  return (
    <Layout withNav width="narrow" className="px-5 pt-6 pb-10 sm:px-8 lg:pt-12">
      <header className="mb-8 flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="icon-btn bg-white shadow-sm ring-1 ring-slate-200/70 dark:bg-gray-800 dark:ring-white/10" aria-label="Go back">
          <ArrowLeft size={20} />
        </button>
        <h1 className="page-title">Edit profile</h1>
      </header>

      <div className="card overflow-hidden">
        <div className="relative h-28 bg-gradient-to-r from-teal-400 via-emerald-400 to-sky-400">
          <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:18px_18px]" />
        </div>

        <div className="px-6 pb-8 sm:px-8">
          <div className="-mt-16 mb-6 flex flex-col items-center sm:flex-row sm:items-end sm:gap-5">
            <div className="relative">
              <img
                src={previewUrl}
                alt="Avatar"
                className="h-32 w-32 rounded-full border-4 border-white bg-white object-cover shadow-lift dark:border-gray-900"
              />
              <div className="absolute -bottom-1 left-1/2 flex -translate-x-1/2 gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full bg-gray-900 p-2 text-white shadow-lg transition-colors hover:bg-gray-700 dark:bg-gray-700"
                  title="Upload photo"
                  aria-label="Upload photo"
                >
                  <ImageIcon size={16} />
                </button>
                <button
                  onClick={regenerateAvatar}
                  className="rounded-full bg-gradient-to-br from-teal-500 to-emerald-500 p-2 text-white shadow-lg transition hover:brightness-110"
                  title="Generate a new cartoon avatar"
                  aria-label="Generate a new cartoon avatar"
                >
                  <RefreshCw size={16} />
                </button>
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileUpload} />
            </div>
            <div className="mt-5 text-center sm:mt-0 sm:pb-2 sm:text-left">
              <p className="font-display text-xl font-bold text-gray-900 dark:text-white">{name || user.name}</p>
              <p className="text-sm text-gray-500 dark:text-gray-400">Upload a photo or shuffle a new avatar</p>
            </div>
          </div>

          <div className="space-y-5">
            <div>
              <label className="mb-1.5 ml-1 block text-sm font-semibold text-gray-700 dark:text-gray-300">Full name</label>
              <div className="group relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 transition-colors group-focus-within:text-teal-500" size={18} />
                <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input pl-11" placeholder="Your name" />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 ml-1 block text-sm font-semibold text-gray-400 dark:text-gray-500">Username</label>
                <div className="cursor-not-allowed rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3.5 text-gray-500 dark:border-white/5 dark:bg-white/[0.03]">
                  @{user.username}
                </div>
              </div>
              <div>
                <label className="mb-1.5 ml-1 block text-sm font-semibold text-gray-400 dark:text-gray-500">Email address</label>
                <div className="cursor-not-allowed truncate rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3.5 text-gray-500 dark:border-white/5 dark:bg-white/[0.03]">
                  {user.email}
                </div>
              </div>
            </div>
            <p className="ml-1 text-xs text-gray-400">Username and email can't be changed.</p>
          </div>

          {saveError && (
            <p className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-600 dark:bg-red-500/10 dark:text-red-300">{saveError}</p>
          )}

          <button onClick={handleSave} disabled={!name || isSaving} className="btn-primary mt-8 w-full py-4">
            {isSaving ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> Saving…
              </>
            ) : (
              <>
                <Check size={20} /> Save changes
              </>
            )}
          </button>
        </div>
      </div>
    </Layout>
  );
};

export default EditProfile;
