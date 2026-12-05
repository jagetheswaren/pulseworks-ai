import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  MessageSquareText,
  Pencil,
  Sparkles,
  Trash2,
  UploadCloud,
  UserCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { aiService, taskService, uploadService, userService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import {
  ALLOWED_UPLOAD_EXT_LABEL,
  ALLOWED_UPLOAD_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from '../../utils/constants';
import { formatRelative, formatShortDate } from '../../utils/formatDate';
import Button from '../../components/ui/Button';
import { PriorityBadge, StatusBadge } from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Modal from '../../components/ui/Modal';
import { Skeleton } from '../../components/ui/Skeleton';

export default function TaskDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [task, setTask] = useState(null);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState('');

  const [docQuestion, setDocQuestion] = useState('');
  const [askingDocs, setAskingDocs] = useState(false);
  const [docAnswer, setDocAnswer] = useState(null);
  const [docError, setDocError] = useState('');

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadTask = useCallback(async () => {
    try {
      setError('');
      const res = await taskService.get(id);
      setTask(res.data.task);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load task'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  useEffect(() => {
    if (!isAdmin) return;
    userService
      .directory()
      .then((res) => setTeam(res.data?.users || []))
      .catch(() => {});
  }, [isAdmin]);

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await taskService.update(id, { status: newStatus });
      setTask(res.data.task);
      toast.success('Status updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update status'));
    }
  };

  const handleAssignChange = async (userId) => {
    try {
      const res = await taskService.assign(id, userId || null);
      setTask(res.data.task);
      toast.success('Task assignment updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to assign task'));
    }
  };

  const processFileUpload = async (file) => {
    if (!file) return;
    setUploadError('');

    if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
      setUploadError('Invalid file type. Only PNG, JPG, and PDF files are allowed.');
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setUploadError('File exceeds the 5 MB size limit.');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadService.uploadToTask(id, file);
      setTask((prev) => ({
        ...prev,
        attachments: [...(prev.attachments || []), res.data.attachment],
      }));
      toast.success('Attachment uploaded');
    } catch (err) {
      setUploadError(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAttachment = async (attachmentId) => {
    try {
      await uploadService.removeAttachment(attachmentId);
      setTask((prev) => ({
        ...prev,
        attachments: (prev.attachments || []).filter((a) => a._id !== attachmentId),
      }));
      toast.success('Attachment removed');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Could not remove attachment'));
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    setSummaryError('');
    try {
      const res = await aiService.summarizeTask(id);
      setTask((prev) => ({ ...prev, aiSummary: res.data.aiSummary }));
      toast.success('AI summary generated');
    } catch (err) {
      setSummaryError(extractErrorMessage(err, 'AI summarization failed'));
    } finally {
      setSummarizing(false);
    }
  };

  const handleAskDocuments = async (e) => {
    e.preventDefault();
    if (!docQuestion.trim()) return;
    setAskingDocs(true);
    setDocError('');
    try {
      const res = await aiService.askDocuments(id, docQuestion.trim());
      setDocAnswer(res.data);
    } catch (err) {
      setDocError(extractErrorMessage(err, 'Could not query task documents'));
    } finally {
      setAskingDocs(false);
    }
  };

  const handleDeleteTask = async () => {
    setDeleting(true);
    try {
      await taskService.remove(id);
      toast.success('Task deleted');
      navigate('/tasks', { replace: true });
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete task'));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="lg:col-span-2 h-80 rounded-card" />
          <Skeleton className="h-80 rounded-card" />
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="space-y-4">
        <Link to="/tasks" className="inline-flex items-center gap-1.5 text-xs font-medium text-ink">
          <ArrowLeft className="w-4 h-4" /> Back to tasks
        </Link>
        <div className="rounded-card bg-coral-soft border border-coral/30 p-6 text-sm text-ink">
          {error || 'Task not found'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/tasks" className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-ink">
          <ArrowLeft className="w-4 h-4" />
          Back to tasks
        </Link>

        <div className="flex items-center gap-2">
          <Link to={`/tasks/${id}/edit`}>
            <Button variant="soft" size="sm">
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </Button>
          </Link>
          {isAdmin && (
            <Button variant="dangerSoft" size="sm" onClick={() => setDeleteConfirmOpen(true)}>
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Main Content (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Task Overview Card */}
          <div className="bg-white rounded-card border border-line p-6 space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={task.status} />
                <PriorityBadge priority={task.priority} />
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sand text-xs text-ink">
                  <Calendar className="w-3.5 h-3.5 text-muted" />
                  {formatShortDate(task.dueDate)}
                </span>
              </div>
              <h1 className="text-2xl font-bold text-ink">{task.title}</h1>
            </div>

            <div className="p-4 rounded-2xl bg-sand text-sm text-ink whitespace-pre-wrap leading-relaxed min-h-[96px]">
              {task.description || 'No description provided for this task.'}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-line">
              <div>
                <label htmlFor="quick-status" className="block text-xs font-medium text-muted mb-1.5">
                  Update Status
                </label>
                <select
                  id="quick-status"
                  name="status"
                  value={task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-input bg-white border border-line text-sm text-ink focus:outline-none focus:border-ink"
                >
                  <option value="pending">Pending (To do)</option>
                  <option value="in_progress">In Progress (Doing)</option>
                  <option value="completed">Completed (Done)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor={isAdmin ? 'assign-member' : undefined}
                  className="block text-xs font-medium text-muted mb-1.5"
                >
                  <span className="inline-flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5" /> Assigned To
                  </span>
                </label>
                {isAdmin ? (
                  <select
                    id="assign-member"
                    name="assignedTo"
                    aria-label="Assign task to member"
                    value={task.assignedTo?._id || ''}
                    onChange={(e) => handleAssignChange(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-input bg-white border border-line text-sm text-ink focus:outline-none focus:border-ink"
                  >
                    <option value="">Unassigned</option>
                    {team.map((m) => (
                      <option key={m._id} value={m._id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="h-11 px-3.5 rounded-input bg-sand border border-line flex items-center gap-2 text-sm text-ink">
                    {task.assignedTo ? (
                      <>
                        <Avatar name={task.assignedTo.name} size="sm" />
                        <span>{task.assignedTo.name}</span>
                      </>
                    ) : (
                      <span className="text-muted">Unassigned</span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted pt-2 border-t border-line">
              <span>Created by {task.createdBy?.name || 'Unknown'}</span>
              <span>Updated {formatRelative(task.updatedAt)}</span>
            </div>
          </div>

          {/* Attachments Card */}
          <div className="bg-white rounded-card border border-line p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-ink">Attachments</h2>
              <span className="text-xs text-muted">{ALLOWED_UPLOAD_EXT_LABEL}</span>
            </div>

            {task.attachments?.length > 0 && (
              <ul className="space-y-2.5">
                {task.attachments.map((att) => {
                  const isPdf = att.mimeType === 'application/pdf';
                  return (
                    <li
                      key={att._id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-sand border border-line"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-white border border-line flex items-center justify-center shrink-0">
                          {isPdf ? (
                            <FileText className="w-5 h-5 text-coral" />
                          ) : (
                            <ImageIcon className="w-5 h-5 text-ink" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">{att.name}</p>
                          <p className="text-[11px] text-muted">
                            {(att.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-9 px-3 rounded-full bg-white border border-line text-xs font-medium text-ink inline-flex items-center gap-1 hover:bg-line/40"
                        >
                          Open <ExternalLink className="w-3 h-3" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(att._id)}
                          aria-label={`Remove ${att.name}`}
                          className="w-9 h-9 rounded-full bg-white border border-line text-muted hover:text-coral flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <label
              htmlFor="task-attachment-dropzone"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                const dropped = e.dataTransfer.files?.[0];
                if (dropped) processFileUpload(dropped);
              }}
              className={`flex flex-col items-center justify-center p-6 rounded-2xl border border-dashed cursor-pointer transition-colors ${
                dragOver ? 'border-ink bg-peach-soft/40' : 'border-line bg-sand/50 hover:bg-sand'
              }`}
            >
              <UploadCloud className="w-6 h-6 text-ink mb-2" />
              <p className="text-xs font-medium text-ink">
                {uploading ? 'Uploading attachment...' : 'Drop PNG, JPG, or PDF here, or click to browse'}
              </p>
              <p className="text-[11px] text-muted mt-0.5">Maximum file size: 5 MB</p>
              <input
                id="task-attachment-dropzone"
                name="file"
                type="file"
                accept=".png,.jpg,.jpeg,.pdf"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processFileUpload(file);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </label>

            {uploadError && (
              <div className="rounded-input bg-coral-soft border border-coral/30 px-3.5 py-2.5 text-xs font-medium text-ink">
                {uploadError}
              </div>
            )}
          </div>
        </div>

        {/* Right AI Panels (1 col) */}
        <div className="space-y-6">
          {/* AI Summary Panel */}
          <div className="bg-lavender-soft/50 rounded-card border border-lavender/40 p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                AI summary
              </h2>
              <Button variant="ink" size="sm" loading={summarizing} onClick={handleSummarize}>
                {task.aiSummary?.text ? 'Regenerate' : 'Summarise'}
              </Button>
            </div>

            {summaryError && (
              <div className="rounded-input bg-coral-soft border border-coral/30 p-3 text-xs text-ink">
                {summaryError}
              </div>
            )}

            {summarizing ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : task.aiSummary?.text ? (
              <div className="bg-white rounded-2xl border border-line p-4 space-y-2">
                <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                  {task.aiSummary.text}
                </p>
                {task.aiSummary.generatedAt && (
                  <p className="text-[10px] text-muted pt-1 border-t border-line">
                    Generated {formatRelative(task.aiSummary.generatedAt)}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-ink/75 leading-relaxed">
                Click <strong>Summarise</strong> to generate a concise objective, action-item list, and deadline overview from the task description using Gemini AI.
              </p>
            )}
          </div>

          {/* Ask Your Documents Panel */}
          <div className="bg-white rounded-card border border-line p-6 space-y-4">
            <h2 className="text-base font-semibold text-ink flex items-center gap-2">
              <MessageSquareText className="w-4 h-4" />
              Ask your documents
            </h2>

            <form onSubmit={handleAskDocuments} className="flex gap-2">
              <label htmlFor="ask-documents-input" className="sr-only">
                Ask your documents
              </label>
              <input
                id="ask-documents-input"
                name="question"
                type="text"
                value={docQuestion}
                onChange={(e) => setDocQuestion(e.target.value)}
                placeholder="Ask about attached PDFs..."
                className="flex-1 h-11 px-3.5 rounded-input bg-sand border border-line text-xs text-ink placeholder:text-muted focus:outline-none focus:border-ink focus:bg-white"
              />
              <Button type="submit" variant="ink" size="md" loading={askingDocs}>
                Ask
              </Button>
            </form>

            {docError && (
              <div className="rounded-input bg-coral-soft border border-coral/30 p-3 text-xs text-ink">
                {docError}
              </div>
            )}

            {docAnswer ? (
              <div className="rounded-2xl bg-sand border border-line p-4 space-y-2">
                <p className="text-xs text-ink whitespace-pre-wrap leading-relaxed">
                  {docAnswer.answer}
                </p>
                {docAnswer.sources?.length > 0 && (
                  <p className="text-[11px] text-muted pt-2 border-t border-line">
                    Sources: {docAnswer.sources.map((s) => s.name).join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-muted leading-relaxed">
                Grounded Q&A works on text-based PDF files attached to this task. Image files are stored as visual attachments and are not text-parsed.
              </p>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Delete task?"
        maxWidth="max-w-md"
      >
        <p className="text-sm text-muted mb-5">
          Are you sure you want to permanently delete <strong>{task.title}</strong> and its attachments?
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="soft" onClick={() => setDeleteConfirmOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleDeleteTask}>
            Delete task
          </Button>
        </div>
      </Modal>
    </div>
  );
}
