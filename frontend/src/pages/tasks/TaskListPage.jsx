import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpDown, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { taskService, uploadService } from '../../services/endpoints';
import { extractErrorMessage } from '../../services/api';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import EmptyState from '../../components/ui/EmptyState';
import { TaskCardSkeleton } from '../../components/ui/Skeleton';
import TaskCard from '../../components/tasks/TaskCard';
import TaskForm from '../../components/tasks/TaskForm';

const STATUS_CHIPS = [
  { label: 'All', value: '' },
  { label: 'To do', value: 'pending' },
  { label: 'Doing', value: 'in_progress' },
  { label: 'Done', value: 'completed' },
];

export default function TaskListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const [tasks, setTasks] = useState([]);
  const [meta, setMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  useEffect(() => {
    const paramSearch = searchParams.get('search') || '';
    setSearchInput(paramSearch);
    setDebouncedSearch(paramSearch);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await taskService.list({
        search: debouncedSearch,
        status,
        priority,
        sortBy,
        sortOrder,
        page,
        limit: 9,
      });
      setTasks(res.data?.tasks || []);
      setMeta(res.meta || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load tasks'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, priority, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleCreateTask = async (payload, file) => {
    const res = await taskService.create(payload);
    const createdTask = res.data.task;
    if (file) {
      try {
        await uploadService.uploadToTask(createdTask._id, file);
      } catch (uploadErr) {
        toast.error(extractErrorMessage(uploadErr, 'Task created, but attachment upload failed'));
      }
    }
    toast.success('Task created!');
    setCreateOpen(false);
    fetchTasks();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Tasks</h1>
          <p className="text-xs text-muted mt-0.5">{meta.total} task(s) matching current view</p>
        </div>

        <Button variant="ink" onClick={() => setCreateOpen(true)}>
          <Plus className="w-4 h-4" />
          New Task
        </Button>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-card border border-line p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <label htmlFor="task-list-search" className="sr-only">
              Search tasks by title
            </label>
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="task-list-search"
              name="search"
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (!e.target.value && searchParams.has('search')) {
                  setSearchParams({});
                }
              }}
              placeholder="Search tasks by title..."
              className="w-full h-11 pl-10 pr-4 rounded-input bg-sand border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-ink focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-2.5">
            <label htmlFor="task-priority-filter" className="sr-only">
              Filter by priority
            </label>
            <select
              id="task-priority-filter"
              name="priority"
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => {
                setPriority(e.target.value);
                setPage(1);
              }}
              className="h-11 px-3.5 rounded-input bg-sand border border-line text-sm text-ink focus:outline-none focus:border-ink"
            >
              <option value="">All priorities</option>
              <option value="high">High priority</option>
              <option value="medium">Medium priority</option>
              <option value="low">Low priority</option>
            </select>

            <label htmlFor="task-sort-by" className="sr-only">
              Sort tasks by
            </label>
            <select
              id="task-sort-by"
              name="sortBy"
              aria-label="Sort tasks by"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="h-11 px-3.5 rounded-input bg-sand border border-line text-sm text-ink focus:outline-none focus:border-ink"
            >
              <option value="createdAt">Recently created</option>
              <option value="updatedAt">Recently updated</option>
              <option value="dueDate">Due date</option>
              <option value="priority">Priority</option>
            </select>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              title={`Sort order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
              className="h-11 px-3.5 rounded-input bg-sand border border-line text-xs font-medium text-ink inline-flex items-center gap-1.5 hover:bg-line/50"
            >
              <ArrowUpDown className="w-4 h-4" />
              {sortOrder === 'asc' ? 'Asc' : 'Desc'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {STATUS_CHIPS.map((chip) => (
            <Chip
              key={chip.label}
              active={status === chip.value}
              onClick={() => {
                setStatus(chip.value);
                setPage(1);
              }}
            >
              {chip.label}
            </Chip>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-card bg-coral-soft border border-coral/30 p-4 text-sm text-ink">
          {error}
        </div>
      )}

      {/* Task Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <TaskCardSkeleton key={n} />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Try clearing your search or filters, or create a new task."
          action={
            <Button variant="ink" onClick={() => setCreateOpen(true)}>
              <Plus className="w-4 h-4" />
              New Task
            </Button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tasks.map((task) => (
              <TaskCard key={task._id} task={task} useChipStatusLabels />
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted">
                Page {meta.page} of {meta.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="soft"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Prev
                </Button>
                <Button
                  variant="soft"
                  size="sm"
                  disabled={page >= meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="New Task">
        <TaskForm
          onSubmitTask={handleCreateTask}
          onCancel={() => setCreateOpen(false)}
          submitLabel="Save task"
          allowInitialAttachment
        />
      </Modal>
    </div>
  );
}
