import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import { profileSchema } from '../../validations/schemas';
import { formatShortDate } from '../../utils/formatDate';
import Avatar from '../../components/ui/Avatar';
import { RoleBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Input } from '../../components/ui/FormFields';

export default function ProfilePage() {
  const { user, updateUserState } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '' },
  });

  const onSubmit = async (values) => {
    try {
      const res = await userService.updateMe({ name: values.name });
      updateUserState(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile'));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-ink">Profile</h1>

      <div className="bg-white rounded-card border border-line p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        <Avatar name={user?.name} size="xl" />
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-ink">{user?.name}</h2>
            <RoleBadge role={user?.role} />
          </div>
          <p className="text-sm text-muted">{user?.email}</p>
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-muted">
            <span className="px-2.5 py-0.5 rounded-full bg-mint-soft text-ink font-medium">
              {user?.isActive ? 'Active' : 'Inactive'}
            </span>
            <span>Member since {formatShortDate(user?.createdAt)}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-card border border-line p-6">
        <h3 className="text-base font-semibold text-ink mb-4">Personal details</h3>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Full Name"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input label="Email Address" value={user?.email || ''} disabled className="bg-sand text-muted" />

          <div className="flex justify-end">
            <Button type="submit" variant="ink" loading={isSubmitting}>
              Save profile
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
