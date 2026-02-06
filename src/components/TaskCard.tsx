import React from "react";
import type { Task, TaskState } from "../types/task.ts";
import './TaskCard.css';

interface TaskCardProps {
    task: Task;
    allTasks: Task[];  // Need all tasks to resolve blocker/dependent names
    onStateChange: (task_id: number, newState: TaskState) => void;
    onManageDependencies?: (task: Task) => void;  // Optional callback to open dependency modal
    onEdit?: (task: Task) => void;  // Optional callback to open edit modal
}

// Users cannot manually set BLOCKED state - it's automatic based on dependencies
const STATE_OPTIONS: TaskState[] = ['TODO', 'IN_PROGRESS', 'DONE'];


export const TaskCard: React.FC<TaskCardProps> = ({ task, allTasks, onStateChange, onManageDependencies, onEdit }) => {

    const [showStateMenu, setShowStateMenu] = React.useState(false);

    const handleStateChange = (newState: TaskState) => {
        onStateChange(task.id, newState);
        setShowStateMenu(false);
    };

    const handleCardClick = (e: React.MouseEvent) => {
        // Don't trigger edit if clicking on buttons or interactive elements
        const target = e.target as HTMLElement;
        if (
            target.tagName === 'BUTTON' ||
            target.closest('button') ||
            target.closest('.task-card__state-wrapper') ||
            target.closest('.task-card__actions')
        ) {
            return;
        }
        if (onEdit) {
            onEdit(task);
        }
    };

    const formatState = (state: string) => {
        return state.replace('_', ' ');
    };

    // Get blocker task names
    const blockerTasks = task.blockers
        .map(blockerId => allTasks.find(t => t.id === blockerId))
        .filter((t): t is Task => t !== undefined);

    // Get dependent task names
    const dependentTasks = task.dependents
        .map(dependentId => allTasks.find(t => t.id === dependentId))
        .filter((t): t is Task => t !== undefined);

    // Check if task is blocked
    const isBlocked = task.state === 'BLOCKED';

    return (
        <div
            className={`task-card ${isBlocked ? 'task-card--blocked' : ''}`}
            onClick={handleCardClick}
            style={{ cursor: onEdit ? 'pointer' : 'default' }}
        >
            <div className="task-card__header">
                <h3 className="task-card__title">{task.title}</h3>
                <div className="task-card__state-wrapper">
                     <button
                        className={`task-card__badge task-card__badge--${task.state.toLowerCase()}`}
                        onClick={() => setShowStateMenu(!showStateMenu)}
                        title="Click to change state"
                     >
                        {formatState(task.state)}
                     </button>

                     {showStateMenu && (
                        <div className="task-card__state-menu">
                            {STATE_OPTIONS.filter(state => state !== task.state).map(state => (
                                <button
                                    key={state}
                                    className="state-menu-item"
                                    onClick={() => handleStateChange(state)}
                                >
                                    {formatState(state)}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <p className="task-card__description">{task.description || 'No description'}</p>

            {blockerTasks.length > 0 && (
                <div className="task-card__blockers">
                    <strong>🚫 Blocked by:</strong>
                    <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
                        {blockerTasks.map(blocker => (
                            <li key={blocker.id}>
                                #{blocker.id} - {blocker.title} ({formatState(blocker.state)})
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {dependentTasks.length > 0 && (
                <div className="task-card__dependents">
                    <strong>🔗 Blocks:</strong>
                    <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
                        {dependentTasks.map(dependent => (
                            <li key={dependent.id}>
                                #{dependent.id} - {dependent.title}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="task-card__footer">
                <span className="task-card__id">#{task.id}</span>
                <div className="task-card__actions">
                    {task.due_date && (
                        <span className="task-card__date">
                           📅  {new Date(task.due_date).toLocaleDateString()}
                        </span>
                    )}
                    {onManageDependencies && (
                        <button
                            className="task-card__dependency-btn"
                            onClick={() => onManageDependencies(task)}
                            title="Manage dependencies"
                        >
                            🔗 Dependencies
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};