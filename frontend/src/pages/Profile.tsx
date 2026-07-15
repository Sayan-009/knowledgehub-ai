import React, { useState } from 'react';
import { User, Mail, Lock, Trash2, Edit3, Save, X, Shield, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { users as usersApi } from '../api/client';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Card } from '../components/ui/Card';
import { useToast } from '../context/ToastContext';

export function Profile() {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();

  // Profile edit
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Delete account
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  const handleSaveProfile = async () => {
    if (!editName.trim() || !editEmail.trim()) {
      showToast('Name and email are required', 'error');
      return;
    }
    setIsSavingProfile(true);
    try {
      await usersApi.updateProfile({ name: editName.trim(), email: editEmail.trim() });
      await refreshUser();
      setIsEditing(false);
      showToast('Profile updated successfully!', 'success');
    } catch (err: any) {
      showToast(err.response?.data?.detail || 'Failed to update profile', 'error');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleCancelEdit = () => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
    setIsEditing(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError('All fields are required.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setIsSavingPassword(true);
    try {
      await usersApi.changePassword({ current_password: currentPassword, new_password: newPassword });
      showToast('Password changed successfully!', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      setPasswordError(err.response?.data?.detail || 'Failed to change password');
    } finally {
      setIsSavingPassword(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeleting(true);
    try {
      await usersApi.deleteAccount();
      showToast('Account deleted', 'info');
      logout();
    } catch {
      showToast('Failed to delete account', 'error');
      setIsDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <h1 className="page-title">Profile Settings</h1>

      {/* Avatar & Info */}
      <Card>
        <div className="flex items-start gap-5">
          {/* Avatar */}
          <div className="relative flex-shrink-0">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600
                            flex items-center justify-center text-white text-2xl font-bold
                            shadow-xl shadow-indigo-500/30 ring-4 ring-indigo-500/20">
              {initials}
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            {isEditing ? (
              <div className="space-y-3">
                <Input label="Full name" value={editName} onChange={(e) => setEditName(e.target.value)} placeholder="Your name" />
                <Input label="Email address" type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} placeholder="you@example.com" />
                <div className="flex items-center gap-2 pt-1">
                  <Button onClick={handleSaveProfile} isLoading={isSavingProfile} size="sm">
                    <Save className="w-3.5 h-3.5" /> Save
                  </Button>
                  <Button variant="secondary" onClick={handleCancelEdit} size="sm">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-bold text-white">{user?.name}</h2>
                  <Button variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </Button>
                </div>
                <div className="space-y-1.5 text-sm text-slate-400">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-500" />
                    <span>{user?.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-slate-500" />
                    <span>Member since {user?.created_at ? formatDate(user.created_at) : '—'}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </Card>

      {/* Change Password */}
      <Card>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2 rounded-lg bg-indigo-500/15">
            <Shield className="w-4 h-4 text-indigo-400" />
          </div>
          <h2 className="section-title">Change Password</h2>
        </div>

        <form onSubmit={handleChangePassword} className="space-y-4">
          {passwordError && (
            <div className="px-4 py-3 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-sm">
              {passwordError}
            </div>
          )}
          <Input
            label="Current password" type="password"
            placeholder="Your current password"
            value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <Input
            label="New password" type="password"
            placeholder="Min. 6 characters"
            value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
          />
          <Input
            label="Confirm new password" type="password"
            placeholder="Repeat new password"
            value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)}
          />
          <div className="flex justify-end pt-1">
            <Button type="submit" isLoading={isSavingPassword}>
              <Lock className="w-4 h-4" /> Update Password
            </Button>
          </div>
        </form>
      </Card>

      {/* Danger Zone */}
      <Card className="border-red-500/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-red-500/15">
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </div>
          <h2 className="section-title text-red-400">Danger Zone</h2>
        </div>
        <p className="text-sm text-slate-400 mb-4 leading-relaxed">
          Permanently delete your account and all associated data — documents, chat history, and AI knowledge.
          <span className="text-red-400 font-medium"> This action cannot be undone.</span>
        </p>
        <Button variant="danger" onClick={() => setDeleteModalOpen(true)}>
          <Trash2 className="w-4 h-4" /> Delete Account
        </Button>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} title="Delete Account" size="sm">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0" />
            <p className="text-sm text-red-300">
              All your documents, chat sessions, and AI knowledge will be permanently deleted.
            </p>
          </div>
          <p className="text-sm text-slate-400">Are you absolutely sure you want to delete your account?</p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteAccount} isLoading={isDeleting}>
              <Trash2 className="w-4 h-4" /> Yes, Delete Everything
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
