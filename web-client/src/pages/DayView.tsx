import { useEffect, useMemo, useState } from 'react';
import { Check, Play, X, Camera, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { getTasksForDate, markTaskDone, updateStreak, type TaskInstance } from '../lib/firestore';
import './DayView.css';

const USER_ID = 'demo-user-1';

function iconForCategory(category: string): string {
  const key = category.toLowerCase();
  if (key.includes('music')) return '🎸';
  if (key.includes('fitness')) return '🏃';
  if (key.includes('study')) return '📚';
  if (key.includes('creative')) return '🎨';
  if (key.includes('wellness')) return '🧘';
  return '✨';
}

export default function DayView() {
  const [showArtifactModal, setShowArtifactModal] = useState(false);
  const [tasks, setTasks] = useState<TaskInstance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const todayKey = format(new Date(), 'yyyy-MM-dd');

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      setLoading(true);
      setError(null);
      try {
        const list = await getTasksForDate(USER_ID, todayKey);
        if (!cancelled) setTasks(list);
      } catch {
        if (!cancelled) setError('Failed to load today tasks.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      cancelled = true;
    };
  }, [todayKey]);

  const pendingTasks = useMemo(() => tasks.filter((t) => t.status !== 'done'), [tasks]);
  const completedTasks = useMemo(() => tasks.filter((t) => t.status === 'done'), [tasks]);

  const handleDone = async (taskId: string) => {
    try {
      await markTaskDone(taskId);
      await updateStreak(USER_ID);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: 'done', completed_at: new Date().toISOString() } : t)));
      setShowArtifactModal(true);
    } catch {
      setError('Could not mark task as done.');
    }
  };

  return (
    <div className="day-view animate-fade-in">
      
      {/* Date Header */}
      <div className="day-header">
        <h2 className="text-xl font-display">{format(new Date(), 'EEEE, MMMM do, yyyy')}</h2>
        <div className="streak-badge">
          🔥 Live Data
        </div>
      </div>

      {loading ? <p className="text-sm text-secondary">Loading tasks...</p> : null}
      {error ? <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>{error}</p> : null}

      <div className="task-section">
        <h3 className="section-title">Pending ({pendingTasks.length})</h3>
        <div className="task-list">
          {pendingTasks.map(task => (
            <div key={task.id} className="task-card pending">
              <div className="task-icon">{iconForCategory(task.category)}</div>
              <div className="task-info">
                <h4 className="task-title">{task.title}</h4>
                <div className="task-meta">
                  <span>{task.suggested_time || 'Any time'}</span> • <span>{task.duration_min} min</span> •
                  <span className={`priority-badge ${task.priority.toLowerCase()}`}>
                    {task.priority}
                  </span>
                </div>
              </div>
              <div className="task-actions">
                <button className="btn-icon task-btn done" onClick={() => handleDone(task.id)}>
                  <Check size={18} />
                </button>
                <button className="btn-icon task-btn play">
                  <Play size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="task-section mt-6">
        <h3 className="section-title">Completed ({completedTasks.length})</h3>
        <div className="task-list">
          {completedTasks.map(task => (
            <div key={task.id} className="task-card completed">
              <div className="task-icon opacity-50">{iconForCategory(task.category)}</div>
              <div className="task-info opacity-50">
                <h4 className="task-title line-through">{task.title}</h4>
                <div className="task-meta">
                  <span>Done at {task.completed_at ? format(new Date(task.completed_at), 'p') : '-'}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Artifact Modal (Bottom Sheet style) */}
      <div className={`artifact-modal-overlay ${showArtifactModal ? 'open' : ''}`}>
        <div className="artifact-modal surface">
          <div className="modal-header">
            <h3 className="text-lg font-bold">Great Job! 🎉</h3>
            <button className="btn-icon" onClick={() => setShowArtifactModal(false)}>
              <X size={20} />
            </button>
          </div>
          <p className="text-sm text-secondary mb-4">
            Add a photo or a quick note to your hobby diary.
          </p>
          
          <div className="modal-actions">
            <button className="artifact-btn">
              <div className="artifact-icon-box bg-blue"><Camera size={24} /></div>
              <span>Add Photo</span>
            </button>
            <button className="artifact-btn">
              <div className="artifact-icon-box bg-purple"><FileText size={24} /></div>
              <span>Add Note</span>
            </button>
          </div>

          <button 
            className="btn btn-primary w-full mt-6"
            onClick={() => setShowArtifactModal(false)}
          >
            Skip for now
          </button>
        </div>
      </div>

    </div>
  );
}
