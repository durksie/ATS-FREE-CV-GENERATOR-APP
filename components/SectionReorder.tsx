import React, { useState, useRef } from 'react';
import { ReorderableSectionName } from '../types';
import { GripVerticalIcon } from './icons';

interface SectionReorderProps {
  order: ReorderableSectionName[];
  setOrder: (order: ReorderableSectionName[]) => void;
}

const SECTION_LABELS: Record<ReorderableSectionName, string> = {
    summary: 'Professional Summary',
    experience: 'Work Experience',
    projects: 'Projects',
    education: 'Education',
    skills: 'Skills'
};

export const SectionReorder: React.FC<SectionReorderProps> = ({ order, setOrder }) => {
    const [draggedItem, setDraggedItem] = useState<ReorderableSectionName | null>(null);
    const dragOverItem = useRef<ReorderableSectionName | null>(null);

    const handleDragStart = (e: React.DragEvent<HTMLLIElement>, item: ReorderableSectionName) => {
        setDraggedItem(item);
        // This is to make the drag image less opaque.
        e.dataTransfer.effectAllowed = "move";
    };

    const handleDragEnter = (item: ReorderableSectionName) => {
        dragOverItem.current = item;
    };

    const handleDragEnd = () => {
        if (!draggedItem || !dragOverItem.current || draggedItem === dragOverItem.current) {
            setDraggedItem(null);
            dragOverItem.current = null;
            return;
        }

        const newOrder = [...order];
        const draggedItemIndex = order.indexOf(draggedItem);
        const dragOverItemIndex = order.indexOf(dragOverItem.current);

        // Remove the dragged item and insert it at the new position
        const [removed] = newOrder.splice(draggedItemIndex, 1);
        newOrder.splice(dragOverItemIndex, 0, removed);
        
        setOrder(newOrder);

        setDraggedItem(null);
        dragOverItem.current = null;
    };

    return (
        <div className="space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-400">Drag and drop to change the order of sections on your resume.</p>
            <ul className="border border-slate-200 dark:border-slate-600 rounded-lg">
                {order.map((section, index) => (
                    <li
                        key={section}
                        draggable
                        onDragStart={(e) => handleDragStart(e, section)}
                        onDragEnter={() => handleDragEnter(section)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => e.preventDefault()}
                        className={`flex items-center p-3 cursor-grab user-select-none transition-colors duration-200
                                   ${index !== order.length - 1 ? 'border-b border-slate-200 dark:border-slate-600' : ''}
                                   ${draggedItem === section ? 'opacity-50 bg-primary-100 dark:bg-primary-500/20' : 'bg-white dark:bg-slate-700'}`}
                    >
                        <GripVerticalIcon className="w-5 h-5 text-slate-400 mr-3" />
                        <span className="font-medium text-slate-700 dark:text-slate-200">{SECTION_LABELS[section]}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};