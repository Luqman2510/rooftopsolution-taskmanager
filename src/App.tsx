import { useState,useMemo } from 'react';
import { TaskCard } from './components/TaskCard';
import { FilterBar } from './components/FilterBar';
import { DependencyModal } from './components/DependencyModal';
import { DependencyView } from './components/DependencyView';
import { useTasks } from './hooks/useTasks';
import type { Task, TaskState } from './types/task';
import './App.css';


interface CreateTaskModalProps {
  onClose:() => void;
  onCreate: (title:string, description:string, dueDate?: string) => void;
}

const CreateTaskModal: React.FC<CreateTaskModalProps> = ({ onClose, onCreate }) => {

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a task title');
      return;
    }
    onCreate(title, description, dueDate || undefined);
    onClose();
  };

  return (
    <div className='modal-overlay' onClick={onClose}>
      <div className='modal' onClick={(e) => e.stopPropagation()}> 
        <h2 className='modal_title'>Create New Task</h2>
        <form onSubmit={handleSubmit}>
          <div className='form-group'>
            <label htmlFor='title'>Title</label>
            <input 
              id='title' 
              type='text' 
              value={title} 
              onChange={(e) => setTitle(e.target.value)} 
              placeholder='Enter task title'
              autoFocus
            />
            </div>

            <div className='form-group'>
              <label htmlFor='description'>Description</label>
              <textarea
                id='description'
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='Enter task description (optional)'
                rows={4}
              />
            </div>

            <div className='form-group'>
              <label htmlFor='dueDate'>Due Date</label>
              <input
                id='dueDate'
                type='date'
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>

            <div className='modal-actions'>
              <button type='button' className='button button--secondary' onClick={onClose}>Cancel</button>
              <button type='submit' className='button button--primary'>Create Task</button>
            </div>
        </form>
      </div>
    </div>
  );
};

interface EditTaskModalProps {
  task: Task;
  onClose: () => void;
  onUpdate: (taskId: number, title: string, description: string, dueDate?: string) => void;
}

const EditTaskModal: React.FC<EditTaskModalProps> = ({ task, onClose, onUpdate }) => {
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [dueDate, setDueDate] = useState(task.due_date || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Please enter a task title');
      return;
    }
    onUpdate(task.id, title, description, dueDate || undefined);
    onClose();
  };

  return (
    <div className='modal-overlay' onClick={onClose}>
      <div className='modal' onClick={(e) => e.stopPropagation()}>
        <h2 className='modal_title'>Edit Task</h2>
        <form onSubmit={handleSubmit}>
          <div className='form-group'>
            <label htmlFor='edit-title'>Title</label>
            <input
              id='edit-title'
              type='text'
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder='Enter task title'
              autoFocus
            />
          </div>

          <div className='form-group'>
            <label htmlFor='edit-description'>Description</label>
            <textarea
              id='edit-description'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Enter task description (optional)'
              rows={4}
            />
          </div>

          <div className='form-group'>
            <label htmlFor='edit-dueDate'>Due Date</label>
            <input
              id='edit-dueDate'
              type='date'
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>

          <div className='modal-actions'>
            <button type='button' className='button button--secondary' onClick={onClose}>Cancel</button>
            <button type='submit' className='button button--primary'>Update Task</button>
          </div>
        </form>
      </div>
    </div>
  );
};

function App() {
  const { tasks,loading, error, updateTaskState, createTask, updateTask, clearError, addDependency, removeDependency} = useTasks();
  const [activeFilter, setActiveFilter] = useState<TaskState | 'ALL'>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTaskForDependencies, setSelectedTaskForDependencies] = useState<Task | null>(null);
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState<Task | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'dependency'>('grid');

  const handleCreateTask = async (title:string, description:string, dueDate?: string) => {
    await createTask({
      title,
      description: description || null,
      state: 'TODO',
      due_date: dueDate || null
    });
    setShowCreateModal(false);
  };

  const handleUpdateTask = async (taskId: number, title: string, description: string, dueDate?: string) => {
    await updateTask(taskId, {
      title,
      description: description || null,
      due_date: dueDate || null
    });
    setSelectedTaskForEdit(null);
  };

  //Filter tasks based on active filter

  const filteredTasks = useMemo(() => {
    if (activeFilter === 'ALL') {
        return tasks;
    }
    return tasks.filter(task => task.state === activeFilter);
  }, [tasks, activeFilter]);

  const taskCounts = useMemo(() => {
    const counts: Record<string, number> = {
        ALL: tasks.length,
        TODO: 0,
        IN_PROGRESS: 0,
        DONE: 0,
        BLOCKED: 0,
    };
    tasks.forEach(task => {
        counts[task.state]++;
    });
    return counts;
  }, [tasks]);

  if (loading) {
    return (
      <div className='app'>
        <div className='loading'>Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className='app'>
      <header className='app-header'>
        <div className='header-left'>
          <h1 className='app-title'>Tasks</h1>
          <div className='task-stats'>
            <div className='stat-badge stat-badge--total'>
              <span className='stat-number'>{tasks.length}</span>
              <span className='stat-label'>Total</span>
            </div>
            <div className='stat-badge stat-badge--active'>
              <span className='stat-number'>{taskCounts.TODO + taskCounts.IN_PROGRESS}</span>
              <span className='stat-label'>Active</span>
            </div>
            <div className='stat-badge stat-badge--done'>
              <span className='stat-number'>{taskCounts.DONE}</span>
              <span className='stat-label'>Done</span>
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            className={`button ${viewMode === 'dependency' ? 'button--primary' : 'button--secondary'}`}
            onClick={() => setViewMode(viewMode === 'grid' ? 'dependency' : 'grid')}
            title="Toggle dependency view"
          >
            {viewMode === 'grid' ? '📊 Dependency View' : '📋 Grid View'}
          </button>
          <button
            className="button button--primary"
            onClick={() => setShowCreateModal(true)}>
            <span style={{ fontSize: '18px', fontWeight: '400' }}>+</span>
            New Task
          </button>
        </div>
      </header>

      {viewMode === 'grid' && (
        <FilterBar
          activeFilter={activeFilter}
          onFilterChange={setActiveFilter}
          taskCounts={taskCounts}
        />
      )}

      {error && (
        <div className='error-banner'>
          <span>⚠️ {error}</span>
          <button onClick={clearError}>✕</button>
        </div>
      )}

      {viewMode === 'grid' ? (
        <div className='task-grid'>
          {filteredTasks.length === 0 ? (
            <div className='empty-state'>
              <p>No tasks found.</p>
            </div>
          ) : (
            filteredTasks.map(task => (
              <TaskCard
                key={task.id}
                task={task}
                allTasks={tasks}
                onStateChange={updateTaskState}
                onManageDependencies={setSelectedTaskForDependencies}
                onEdit={setSelectedTaskForEdit}
              />
            ))
          )}
        </div>
      ) : (
        <DependencyView tasks={tasks} />
      )}

      {showCreateModal && (
        <CreateTaskModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateTask}
        />
      )}

      {selectedTaskForEdit && (
        <EditTaskModal
          task={selectedTaskForEdit}
          onClose={() => setSelectedTaskForEdit(null)}
          onUpdate={handleUpdateTask}
        />
      )}

      {selectedTaskForDependencies && (
        <DependencyModal
          task={selectedTaskForDependencies}
          allTasks={tasks}
          onClose={() => setSelectedTaskForDependencies(null)}
          onAddDependency={addDependency}
          onRemoveDependency={removeDependency}
        />
      )}
    </div>

      );






}

export default App
