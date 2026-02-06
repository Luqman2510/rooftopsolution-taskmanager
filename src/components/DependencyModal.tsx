import React, { useState } from 'react';
import type { Task } from '../types/task';
import './DependencyModal.css';

interface DependencyModalProps {
    task: Task;
    allTasks: Task[];
    onClose: () => void;
    onAddDependency: (taskId: number, blockerId: number) => Promise<void>;
    onRemoveDependency: (taskId: number, blockerId: number) => Promise<void>;
}

export const DependencyModal: React.FC<DependencyModalProps> = ({
    task,
    allTasks,
    onClose,
    onAddDependency,
    onRemoveDependency,
}) => {
    const [selectedBlockerId, setSelectedBlockerId] = useState<number | null>(null);
    const [isAdding, setIsAdding] = useState(false);

    // Get tasks that can be added as blockers (exclude self and existing blockers)
    const availableBlockers = allTasks.filter(
        t => t.id !== task.id && !task.blockers.includes(t.id)
    );

    // Get current blocker tasks
    const currentBlockers = task.blockers
        .map(blockerId => allTasks.find(t => t.id === blockerId))
        .filter((t): t is Task => t !== undefined);

    const handleAddDependency = async () => {
        if (selectedBlockerId === null) return;
        
        setIsAdding(true);
        try {
            await onAddDependency(task.id, selectedBlockerId);
            setSelectedBlockerId(null);
        } finally {
            setIsAdding(false);
        }
    };

    const handleRemoveDependency = async (blockerId: number) => {
        await onRemoveDependency(task.id, blockerId);
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>Manage Dependencies</h2>
                    <button className="modal-close" onClick={onClose}>✕</button>
                </div>

                <div className="modal-body">
                    <div className="task-info">
                        <h3>Task: {task.title}</h3>
                        <p className="task-id">#{task.id}</p>
                    </div>

                    <div className="dependency-section">
                        <h4>Current Blockers</h4>
                        {currentBlockers.length === 0 ? (
                            <p className="empty-message">No blockers. This task is not blocked by any other tasks.</p>
                        ) : (
                            <ul className="blocker-list">
                                {currentBlockers.map(blocker => (
                                    <li key={blocker.id} className="blocker-item">
                                        <div className="blocker-info">
                                            <span className="blocker-id">#{blocker.id}</span>
                                            <span className="blocker-title">{blocker.title}</span>
                                            <span className={`blocker-state blocker-state--${blocker.state.toLowerCase()}`}>
                                                {blocker.state.replace('_', ' ')}
                                            </span>
                                        </div>
                                        <button
                                            className="button button--danger-small"
                                            onClick={() => handleRemoveDependency(blocker.id)}
                                        >
                                            Remove
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>

                    <div className="dependency-section">
                        <h4>Add New Blocker</h4>
                        {availableBlockers.length === 0 ? (
                            <p className="empty-message">No tasks available to add as blockers.</p>
                        ) : (
                            <div className="add-blocker-form">
                                <select
                                    className="blocker-select"
                                    value={selectedBlockerId || ''}
                                    onChange={(e) => setSelectedBlockerId(Number(e.target.value))}
                                >
                                    <option value="">Select a task...</option>
                                    {availableBlockers.map(t => (
                                        <option key={t.id} value={t.id}>
                                            #{t.id} - {t.title} ({t.state.replace('_', ' ')})
                                        </option>
                                    ))}
                                </select>
                                <button
                                    className="button button--primary"
                                    onClick={handleAddDependency}
                                    disabled={selectedBlockerId === null || isAdding}
                                >
                                    {isAdding ? 'Adding...' : 'Add Blocker'}
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="info-box">
                        <p><strong>ℹ️ How dependencies work:</strong></p>
                        <ul>
                            <li>A task is <strong>blocked</strong> if ANY of its blockers is not DONE</li>
                            <li>A task becomes <strong>actionable</strong> when ALL blockers are DONE</li>
                            <li>You cannot create circular dependencies</li>
                        </ul>
                    </div>
                </div>

                <div className="modal-footer">
                    <button className="button button--secondary" onClick={onClose}>
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

