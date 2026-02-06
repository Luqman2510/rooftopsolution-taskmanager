import React from 'react';
import type { Task } from '../types/task';
import './DependencyView.css';

interface DependencyViewProps {
  tasks: Task[];
}

/**
 * Topological sort to show tasks in dependency order
 * Tasks with no blockers come first, then tasks that depend on them, etc.
 */
const topologicalSort = (tasks: Task[]): Task[][] => {
  const levels: Task[][] = [];
  const processed = new Set<number>();

  while (processed.size < tasks.length) {
    const currentLevel: Task[] = [];
    
    for (const task of tasks) {
      if (processed.has(task.id)) continue;
      
      // Check if all blockers are processed
      const allBlockersProcessed = task.blockers.every(blockerId => processed.has(blockerId));
      
      if (allBlockersProcessed) {
        currentLevel.push(task);
      }
    }
    
    if (currentLevel.length === 0) {
      // Circular dependency or orphaned tasks - add remaining tasks
      const remaining = tasks.filter(t => !processed.has(t.id));
      if (remaining.length > 0) {
        levels.push(remaining);
        remaining.forEach(t => processed.add(t.id));
      }
      break;
    }
    
    currentLevel.forEach(t => processed.add(t.id));
    levels.push(currentLevel);
  }
  
  return levels;
};

const formatState = (state: string) => {
  return state.replace('_', ' ');
};

const getStateColor = (state: string): string => {
  const colors: Record<string, string> = {
    'TODO': '#3b82f6',
    'IN_PROGRESS': '#f59e0b',
    'DONE': '#10b981',
    'BLOCKED': '#ef4444',
  };
  return colors[state] || '#6b7280';
};

export const DependencyView: React.FC<DependencyViewProps> = ({ tasks }) => {
  const levels = topologicalSort(tasks);

  return (
    <div className="dependency-view">
      <div className="dependency-view__header">
        <h2>📊 Dependency Flow</h2>
        <p>Tasks organized by dependency order - top to bottom</p>
      </div>
      
      {levels.map((level, levelIndex) => (
        <div key={levelIndex} className="dependency-level">
          <div className="dependency-level__label">
            Level {levelIndex + 1}
            {levelIndex === 0 && <span className="level-badge">No Dependencies</span>}
          </div>
          
          <div className="dependency-level__tasks">
            {level.map(task => {
              const blockerTasks = task.blockers
                .map(id => tasks.find(t => t.id === id))
                .filter((t): t is Task => t !== undefined);
              
              const dependentTasks = task.dependents
                .map(id => tasks.find(t => t.id === id))
                .filter((t): t is Task => t !== undefined);
              
              return (
                <div key={task.id} className="dependency-task">
                  <div className="dependency-task__header">
                    <span className="dependency-task__id">#{task.id}</span>
                    <span 
                      className="dependency-task__state"
                      style={{ 
                        background: getStateColor(task.state),
                        color: 'white',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px'
                      }}
                    >
                      {formatState(task.state)}
                    </span>
                  </div>
                  
                  <h3 className="dependency-task__title">{task.title}</h3>
                  
                  {blockerTasks.length > 0 && (
                    <div className="dependency-task__blockers">
                      <span className="dependency-label">⬆️ Depends on:</span>
                      {blockerTasks.map(blocker => (
                        <span key={blocker.id} className="dependency-chip">
                          #{blocker.id} {blocker.title}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {dependentTasks.length > 0 && (
                    <div className="dependency-task__dependents">
                      <span className="dependency-label">⬇️ Blocks:</span>
                      {dependentTasks.map(dependent => (
                        <span key={dependent.id} className="dependency-chip dependency-chip--dependent">
                          #{dependent.id} {dependent.title}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  {task.due_date && (
                    <div className="dependency-task__date">
                      📅 {new Date(task.due_date).toLocaleDateString()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          
          {levelIndex < levels.length - 1 && (
            <div className="dependency-arrow">⬇️</div>
          )}
        </div>
      ))}
    </div>
  );
};

