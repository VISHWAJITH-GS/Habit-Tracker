import type { ParsedTask } from '../lib/gemini';
import { Calendar, Clock, RotateCcw, Tag, X, Check, Edit2 } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import './ConfirmationCard.css';

interface Props {
  task: ParsedTask | null;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export default function ConfirmationCard({ task, onConfirm, onCancel }: Props) {
  if (!task) return null;

  let formattedDate = task.date;
  try {
    formattedDate = format(parseISO(task.date), 'EEE, MMM d');
  } catch(e) {}

  return (
    <div className="confirmation-overlay animate-fade-in">
      <div className="confirmation-card surface">
        
        <div className="card-header">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <h3 className="font-semibold">Does this look right?</h3>
          </div>
          <button className="btn-icon" onClick={onCancel}><X size={18} /></button>
        </div>

        <div className="parsed-fields">
          <div className="field-row">
            <div className="field-icon"><Check size={16} /></div>
            <div className="field-content font-bold text-lg">{task.title}</div>
            <button className="btn-icon text-tertiary"><Edit2 size={14} /></button>
          </div>
          
          <div className="field-row">
            <div className="field-icon"><Calendar size={16} /></div>
            <div className="field-content">{formattedDate}</div>
            <button className="btn-icon text-tertiary"><Edit2 size={14} /></button>
          </div>

          <div className="field-row">
            <div className="field-icon"><Clock size={16} /></div>
            <div className="field-content">
              {task.suggested_time || task.time_window} • {task.duration_minutes} min
            </div>
            <button className="btn-icon text-tertiary"><Edit2 size={14} /></button>
          </div>

          {task.recurrence && (
            <div className="field-row">
              <div className="field-icon"><RotateCcw size={16} /></div>
              <div className="field-content capitalize">Repeats {task.recurrence}</div>
            </div>
          )}

          <div className="field-row">
            <div className="field-icon"><Tag size={16} /></div>
            <div className="field-content">
              <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                {task.priority} Priority
              </span>
              <span className="category-tag ml-2">{task.category_suggestion}</span>
            </div>
          </div>
        </div>

        <div className="card-actions mt-6">
          <button className="btn btn-secondary flex-1" onClick={onCancel}>
            Discard
          </button>
          <button className="btn btn-primary flex-1" onClick={onConfirm}>
            Save to Calendar
          </button>
        </div>

      </div>
    </div>
  );
}
