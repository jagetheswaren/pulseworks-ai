import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { taskService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import TaskForm from '../../components/tasks/TaskForm';
import { Skeleton } from '../../components/ui/Skeleton';

export default function EditTaskPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    taskService
      .get(id)
      .then((res) => setTask(res.data.task))
      .catch((err) => setError(extractErrorMessage(err, 'Unable to load task')))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSubmit = async (payload) => {
    await taskService.update(id, payload);
    toast.success('Task updated successfully');
    navigate(`/tasks/${id}`);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <div className="bg-white rounded-sheet border border-line p-6 sm:p-8">
        <h1 className="text-xl font-bold text-ink mb-5">Edit Task</h1>
        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : error ? (
          <div className="rounded-card bg-coral-soft p-4 text-sm text-ink">{error}</div>
        ) : (
          <TaskForm
            initialTask={task}
            onSubmitTask={handleSubmit}
            onCancel={() => navigate(`/tasks/${id}`)}
            submitLabel="Update task"
          />
        )}
      </div>
    </div>
  );
}
