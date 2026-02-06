import React from "react";
import type { TaskState } from "../types/task";
import './FilterBar.css';

interface FilterBarProps {
    activeFilter: TaskState | 'ALL';
    onFilterChange: (filter: TaskState | 'ALL') => void;
    taskCounts: Record<string,number>;   
}


export const FilterBar: React.FC<FilterBarProps> = ({ 
    activeFilter, 
    onFilterChange, 
    taskCounts 
}) => {
    const filters: Array<{ label: string; value: TaskState | 'ALL' }> = [
        { label: 'All', value: 'ALL' },
        { label: 'Todo', value: 'TODO' },
        { label: 'In Progress', value: 'IN_PROGRESS' },
        { label: 'Done', value: 'DONE' },
        { label: 'Blocked', value: 'BLOCKED' },
    ];

    return (
        <div className="filter-bar">
            {filters.map(filter => (
                <button 
                    key={filter.value} 
                    className={`filter-bar__button ${activeFilter === filter.value ? 'filter-bar__button--active' : ''}`}
                    onClick={() => onFilterChange(filter.value)}
                >
                    {filter.label}
                    <span className="filter-button__count">{taskCounts[filter.value] || 0}</span>
                </button>
            ))}
        </div>
    );

};