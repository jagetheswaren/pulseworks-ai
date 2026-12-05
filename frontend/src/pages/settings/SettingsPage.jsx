import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LogOut, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { authService, userService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import { changePasswordSchema } from '../../validations/schemas';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';

export default function SettingsPage() {
  const { user, updateUserState, logout } = useAuth();
  const navigate = useNavigate();

  const [prefs, setPrefs] = useState({
    taskAssigned: user?.notificationPrefs?.taskAssigned ?? true,
    taskUpdated: user?.notificationPrefs?.taskUpdated ?? true,
    newMessage: user?.notificationPrefs?.newMessage ?? true,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmNewPassword: '' },
  });

  const handleSavePrefs = async () => {
    setSavingPrefs(true);
    try {
      const res = await userService.updateMe({ notificationPrefs: prefs });
      updateUserState(res.data.user);
      toast.success('Notification preferences saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save preferences'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (values) => {
    try {
      await authService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      toast.success('Password updated successfully');
      reset();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not change password'));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-ink">Settings</h1>

      {/* Notification Preferences */}
      <div className="bg-white rounded-card border border-line p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Notification Preferences</h2>
          <p className="text-xs text-muted mt-0.5">Choose which workspace updates trigger alerts</p>
        </div>

        <div className="space-y-3">
          {[
            { key: 'taskAssigned', label: 'Task assigned to me' },
            { key: 'taskUpdated', label: 'Status updates on my tasks' },
            { key: 'newMessage', label: 'Direct private messages' },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3.5 rounded-2xl bg-sand cursor-pointer"
            >
              <span className="text-sm font-medium text-ink">{item.label}</span>
              <input
                type="checkbox"
                checked={Boolean(prefs[item.key])}
                onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                className="w-5 h-5 accent-ink rounded cursor-pointer"
              />
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <Button variant="ink" size="sm" loading={savingPrefs} onClick={handleSavePrefs}>
            Save preferences
          </Button>
        </div>
      </div>

      {/* Password & Security */}
      <div className="bg-white rounded-card border border-line p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-ink" />
          <h2 className="text-base font-semibold text-ink">Security & Password</h2>
        </div>

        <div className="p-3.5 rounded-2xl bg-mint-soft/50 border border-mint/40 text-xs text-ink">
          Session secured with HttpOnly JWT cookie authentication.
        </div>

        <form onSubmit={handleSubmit(handleChangePassword)} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            error={errors.currentPassword?.message}
            {...register('currentPassword')}
          />
          <Input
            label="New Password"
            type="password"
            error={errors.newPassword?.message}
            {...register('newPassword')}
          />
          <Input
            label="Confirm New Password"
            type="password"
            error={errors.confirmNewPassword?.message}
            {...register('confirmNewPassword')}
          />
          <div className="flex justify-end">
            <Button type="submit" variant="ink" size="sm" loading={isSubmitting}>
              Update password
            </Button>
          </div>
        </form>
      </div>

      {/* Session Sign Out */}
      <div className="bg-white rounded-card border border-line p-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink">Sign out</h2>
          <p className="text-xs text-muted mt-0.5">Clear your active HttpOnly session cookie</p>
        </div>
        <Button variant="dangerSoft" onClick={handleLogout}>
          <LogOut className="w-4 h-4" />
          Log out
        </Button>
      </div>
    </div>
  );
}
