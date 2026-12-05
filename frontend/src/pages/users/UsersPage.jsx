import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import { formatShortDate } from '../../utils/formatDate';
import Avatar from '../../components/ui/Avatar';
import { RoleBadge } from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await userService.list({ search });
      setUsers(res.data?.users || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load users'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => loadUsers(), 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await userService.updateRole(userId, newRole);
      toast.success('Role updated');
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change role'));
    }
  };

  const handleToggleStatus = async (targetUser) => {
    try {
      await userService.updateStatus(targetUser._id, !targetUser.isActive);
      toast.success(`User ${targetUser.isActive ? 'deactivated' : 'activated'}`);
      loadUsers();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to change account status'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">User Management</h1>
          <p className="text-xs text-muted mt-0.5">
            Administer workspace roles, account status, and member workloads
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <label htmlFor="user-search" className="sr-only">
            Filter users by name or email
          </label>
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            id="user-search"
            name="search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name or email..."
            className="w-full h-11 pl-10 pr-4 rounded-full bg-white border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-ink"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-16 w-full rounded-card" />
          ))}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block bg-white rounded-card border border-line overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-line bg-sand/60 text-xs font-semibold text-muted">
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Assigned Tasks</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-sm">
                {users.map((u) => {
                  const isSelf = String(u._id) === String(currentUser?._id);
                  return (
                    <tr key={u._id} className="hover:bg-sand/40">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <Avatar name={u.name} size="sm" />
                          <div>
                            <p className="font-semibold text-ink">{u.name}</p>
                            <p className="text-xs text-muted">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Role for ${u.name}`}
                          value={u.role}
                          disabled={u.isPrimaryAdmin || isSelf}
                          onChange={(e) => handleRoleChange(u._id, e.target.value)}
                          className="h-9 px-3 rounded-full bg-sand border border-line text-xs font-medium text-ink disabled:opacity-60"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${
                            u.isActive ? 'bg-mint-soft text-ink' : 'bg-coral-soft text-ink'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-ink">
                        {u.assignedTaskCount ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-muted">
                        {formatShortDate(u.createdAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant={u.isActive ? 'dangerSoft' : 'soft'}
                            size="sm"
                            disabled={u.isPrimaryAdmin || isSelf}
                            onClick={() => handleToggleStatus(u)}
                          >
                            {u.isActive ? 'Deactivate' : 'Activate'}
                          </Button>
                          <Link
                            to={`/users/${u._id}`}
                            className="h-9 px-3 rounded-full bg-sand hover:bg-line/70 text-xs font-medium text-ink inline-flex items-center gap-1"
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:hidden gap-4">
            {users.map((u) => {
              const isSelf = String(u._id) === String(currentUser?._id);
              return (
                <div key={u._id} className="bg-white rounded-card border border-line p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar name={u.name} size="md" />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink truncate">{u.name}</p>
                        <p className="text-xs text-muted truncate">{u.email}</p>
                      </div>
                    </div>
                    <RoleBadge role={u.role} />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`px-3 py-1 rounded-full font-medium ${
                        u.isActive ? 'bg-mint-soft text-ink' : 'bg-coral-soft text-ink'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                    <span className="text-muted">{u.assignedTaskCount ?? 0} assigned task(s)</span>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-line">
                    <select
                      aria-label={`Role for ${u.name}`}
                      value={u.role}
                      disabled={u.isPrimaryAdmin || isSelf}
                      onChange={(e) => handleRoleChange(u._id, e.target.value)}
                      className="h-10 px-3 rounded-full bg-sand border border-line text-xs font-medium text-ink flex-1"
                    >
                      <option value="member">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <Button
                      variant={u.isActive ? 'dangerSoft' : 'soft'}
                      size="sm"
                      disabled={u.isPrimaryAdmin || isSelf}
                      onClick={() => handleToggleStatus(u)}
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                    <Link
                      to={`/users/${u._id}`}
                      className="h-9 px-3 rounded-full bg-ink text-white text-xs font-medium inline-flex items-center"
                    >
                      Tasks
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
