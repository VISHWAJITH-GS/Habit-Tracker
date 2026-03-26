import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { getTasksForRange, markTaskDone, type TaskInstance } from '../lib/firestore';
import './MonthView.css';

const USER_ID = 'demo-user-1';

function heatLevel(tasks: TaskInstance[]): number {
  if (!tasks.length) return 0;
  const done = tasks.filter((t) => t.status === 'done').length;
  const ratio = done / tasks.length;
  if (ratio === 0) return 1;
  if (ratio < 0.5) return 2;
  if (ratio < 1) return 3;
  return 4;
}

export default function MonthView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tasksByDate, setTasksByDate] = useState<Record<string, TaskInstance[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Starting day of week padding (0 = Sunday)
  const startOffset = monthStart.getDay();
  const paddingDays = Array.from({ length: startOffset }, (_, i) => i);

  const handlePrevMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const handleNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  useEffect(() => {
    let cancelled = false;

    async function loadMonthData() {
      setLoading(true);
      setError(null);
      try {
        const list = await getTasksForRange(USER_ID, format(monthStart, 'yyyy-MM-dd'), format(monthEnd, 'yyyy-MM-dd'));
        if (cancelled) return;

        const grouped: Record<string, TaskInstance[]> = {};
        list.forEach((task) => {
          if (!grouped[task.scheduled_date]) grouped[task.scheduled_date] = [];
          grouped[task.scheduled_date].push(task);
        });
        setTasksByDate(grouped);
      } catch (e) {
        if (!cancelled) setError('Failed to load calendar data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMonthData();
    return () => {
      cancelled = true;
    };
  }, [monthStart.getTime(), monthEnd.getTime()]);

  const selectedTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasksByDate[format(selectedDate, 'yyyy-MM-dd')] || [];
  }, [selectedDate, tasksByDate]);

  async function handleDone(taskId: string) {
    try {
      await markTaskDone(taskId);
      if (!selectedDate) return;
      const key = format(selectedDate, 'yyyy-MM-dd');
      setTasksByDate((prev) => {
        const next = { ...prev };
        next[key] = (next[key] || []).map((t) => (t.id === taskId ? { ...t, status: 'done' } : t));
        return next;
      });
    } catch {
      setError('Could not update task status.');
    }
  }

  return (
    <div className="month-view animate-fade-in">
      {/* Calendar Header */}
      <div className="calendar-header">
        <h2 className="month-title">{format(currentDate, 'MMMM yyyy')}</h2>
        <div className="month-nav">
          <button className="btn-icon" onClick={handlePrevMonth}>
            <ChevronLeft size={20} />
          </button>
          <button className="btn-icon" onClick={handleNextMonth}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Weekdays Row */}
      <div className="weekdays-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="weekday">{day}</div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="days-grid">
        {paddingDays.map(padding => (
          <div key={`padding-${padding}`} className="day-cell-empty"></div>
        ))}

        {daysInMonth.map(date => {
          const dateStr = format(date, 'yyyy-MM-dd');
          const intensity = heatLevel(tasksByDate[dateStr] || []);
          const isSelected = selectedDate && isSameDay(date, selectedDate);
          const dayTasks = tasksByDate[dateStr] || [];
          const completedCount = dayTasks.filter((t) => t.status === 'done').length;
          const pendingCount = dayTasks.length - completedCount;
          
          return (
            <div 
              key={dateStr} 
              className={`day-cell heatmap-${intensity} ${isSelected ? 'selected' : ''}`}
              onClick={() => setSelectedDate(date)}
            >
              <span className="day-num">{format(date, 'd')}</span>
              {dayTasks.length > 0 && (
                <div className="day-indicator">
                  {completedCount > 0 ? <span className="completed-badge">{completedCount}</span> : null}
                  {pendingCount > 0 ? <span className="pending-badge">{pendingCount}</span> : null}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {loading ? <p className="text-sm text-secondary">Loading calendar...</p> : null}
      {error ? <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>{error}</p> : null}

      {/* Legend */}
      <div className="heatmap-legend">
        <span className="text-xs text-tertiary">Less</span>
        <div className="legend-blocks">
          <div className="legend-block heatmap-0"></div>
          <div className="legend-block heatmap-1"></div>
          <div className="legend-block heatmap-2"></div>
          <div className="legend-block heatmap-3"></div>
          <div className="legend-block heatmap-4"></div>
        </div>
        <span className="text-xs text-tertiary">More</span>
      </div>

      {/* Day Panel Stub (When clicked) */}
      <div className={`day-panel-stub ${selectedDate ? 'open' : ''}`}>
        {selectedDate && (
          <div className="surface day-panel-content">
            <h3 className="text-lg font-display mb-2 border-b border-light pb-2">
              {format(selectedDate, 'EEEE, MMM do')}
            </h3>

            <div className="mock-task-list">
              {selectedTasks.length === 0 ? (
                <p className="text-sm text-secondary">No tasks for this day.</p>
              ) : (
                selectedTasks.map((task) => (
                  <div className="mock-task" key={task.id}>
                    <span className="mock-task-icon">{task.status === 'done' ? '✅' : '🗓️'}</span>
                    <div className="mock-task-info">
                      <p className="font-medium">{task.title}</p>
                      <p className="text-xs text-secondary">
                        {task.suggested_time || 'Any time'} · {task.duration_min} min · {task.priority}
                      </p>
                    </div>
                    {task.status !== 'done' ? (
                      <button className="btn-icon task-done-btn" onClick={() => handleDone(task.id)}>
                        <Check size={16} />
                      </button>
                    ) : null}
                  </div>
                ))
              )}
            </div>

          </div>
        )}
      </div>

    </div>
  );
}
