import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UploadCloud, X } from 'lucide-react';
import { taskSchema } from '../../validations/schemas';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/endpoints';
import { ALLOWED_UPLOAD_EXT_LABEL, ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_SIZE_BYTES } from '../../utils/constants';
import { formatDateForInput } from '../../utils/formatDate';
import Button from '../ui/Button';
import { Input, Select, Textarea } from '../ui/FormFields';

export default function TaskForm({
  initialTask = null,
  onSubmitTask,
  onCancel,
  submitLabel = 'Save task',
  allowInitialAttachment = false,
}) {
  const { isAdmin } = useAuth();
  const [members, setMembers] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: initialTask?.title || '',
      description: initialTask?.description || '',
      status: initialTask?.status || 'pending',
      priority: initialTask?.priority || 'medium',
      dueDate: formatDateForInput(initialTask?.dueDate),
      assignedTo: initialTask?.assignedTo?._id || initialTask?.assignedTo || '',
    },
  });

  useEffect(() => {
    if (initialTask) {
      reset({
        title: initialTask.title || '',
        description: initialTask.description || '',
        status: initialTask.status || 'pending',
        priority: initialTask.priority || 'medium',
        dueDate: formatDateForInput(initialTask.dueDate),
        assignedTo: initialTask.assignedTo?._id || initialTask.assignedTo || '',
      });
    }
  }, [initialTask, reset]);

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .directory()
      .then((res) => {
        const list = res.data?.users || [];
        setMembers(list);
        const existingAssignee = initialTask?.assignedTo?._id || initialTask?.assignedTo || '';
        if (existingAssignee) {
          setValue('assignedTo', existingAssignee);
        }
      })
      .catch(() => {});
  }, [isAdmin, initialTask, setValue]);

  const handleFileChange = (e) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) {
      setSelectedFile(null);
      return;
    }
    if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
      setFileError('Only PNG, JPG, and PDF files are allowed.');
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setFileError('File size cannot exceed 5 MB.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleFormSubmit = async (values) => {
    setServerError('');
    if (fileError) return;
    try {
      const payload = {
        ...values,
        dueDate: values.dueDate ? values.dueDate : null,
        assignedTo: isAdmin ? values.assignedTo || null : undefined,
      };
      await onSubmitTask(payload, selectedFile);
    } catch (err) {
      setServerError(err?.response?.data?.message || err?.message || 'Failed to save task');
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4" noValidate>
      <Input
        label="Title"
        placeholder="e.g., Prepare Q4 security audit report"
        error={errors.title?.message}
        {...register('title')}
      />

      <Textarea
        label="Description"
        placeholder="Describe the objective, deliverables, and key requirements..."
        rows={4}
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Select label="Status" error={errors.status?.message} {...register('status')}>
          <option value="pending">Pending (To do)</option>
          <option value="in_progress">In Progress (Doing)</option>
          <option value="completed">Completed (Done)</option>
        </Select>

        <Select label="Priority" error={errors.priority?.message} {...register('priority')}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>

        <Input
          label="Due Date"
          type="date"
          error={errors.dueDate?.message}
          {...register('dueDate')}
        />
      </div>

      {isAdmin && (
        <Select label="Assigned To" error={errors.assignedTo?.message} {...register('assignedTo')}>
          <option value="">Unassigned</option>
          {members.map((m) => (
            <option key={m._id} value={m._id}>
              {m.name} ({m.role})
            </option>
          ))}
        </Select>
      )}

      {allowInitialAttachment && (
        <div>
          <label htmlFor="task-initial-attachment" className="block text-xs font-medium text-ink mb-1.5">
            Optional Attachment ({ALLOWED_UPLOAD_EXT_LABEL})
          </label>
          {selectedFile ? (
            <div className="flex items-center justify-between p-3 rounded-input bg-sand border border-line text-xs">
              <span className="truncate font-medium text-ink">
                {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
              </span>
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Remove selected attachment"
                className="text-muted hover:text-coral p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="task-initial-attachment"
              className="flex items-center justify-center gap-2 p-4 rounded-input border border-dashed border-line bg-sand/50 hover:bg-sand cursor-pointer text-xs text-muted transition-colors"
            >
              <UploadCloud className="w-4 h-4" />
              <span>Click to attach PNG, JPG, or PDF (max 5 MB)</span>
              <input
                id="task-initial-attachment"
                name="attachment"
                type="file"
                accept=".png,.jpg,.jpeg,.pdf"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          )}
          {fileError && <p className="mt-1 text-xs font-medium text-coral">{fileError}</p>}
        </div>
      )}

      {serverError && (
        <div className="rounded-input bg-coral-soft border border-coral/30 px-3.5 py-2.5 text-xs font-medium text-ink">
          {serverError}
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-3 border-t border-line">
        {onCancel && (
          <Button type="button" variant="soft" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" variant="ink" loading={isSubmitting}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
