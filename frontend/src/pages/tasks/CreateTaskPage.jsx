import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { taskService, uploadService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import TaskForm from '../../components/tasks/TaskForm';

export default function CreateTaskPage() {
  const navigate = useNavigate();

  const handleSubmit = async (payload, file) => {
    const res = await taskService.create(payload);
    const created = res.data.task;
    if (file) {
      try {
        await uploadService.uploadToTask(created._id, file);
      } catch (uploadErr) {
        toast.error(extractErrorMessage(uploadErr, 'Task created, but attachment upload failed'));
      }
    }
    toast.success('Task created successfully');
    navigate(`/tasks/${created._id}`);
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
        <h1 className="text-xl font-bold text-ink mb-5">New Task</h1>
        <TaskForm
          onSubmitTask={handleSubmit}
          onCancel={() => navigate(-1)}
          submitLabel="Save task"
          allowInitialAttachment
        />
      </div>
    </div>
  );
}
