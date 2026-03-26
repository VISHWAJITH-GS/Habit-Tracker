import { useEffect, useMemo, useState } from 'react';
import { getUserStats, type UserStats } from '../lib/firestore';
import './StatsView.css';

const USER_ID = 'demo-user-1';

export default function StatsView() {
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getUserStats(USER_ID, 30);
        if (!cancelled) setStats(result);
      } catch {
        if (!cancelled) setError('Failed to load stats.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const weekData = stats?.week || [];
  const maxCompleted = useMemo(() => Math.max(1, ...weekData.map((d) => d.completed)), [weekData]);

  return (
    <div className="stats-view animate-fade-in">
      {loading ? <p className="text-sm text-secondary">Loading stats...</p> : null}
      {error ? <p className="text-sm" style={{ color: 'var(--accent-danger)' }}>{error}</p> : null}

      {/* Stats Header - Big Numbers */}
      <div className="stats-grid-main">
        <div className="stat-card primary">
          <div className="stat-icon">🔥</div>
          <div className="stat-content">
            <span className="stat-number">{stats?.currentStreak ?? 0}</span>
            <span className="stat-label">Day Streak</span>
          </div>
        </div>

        <div className="stat-card secondary">
          <div className="stat-icon">🏆</div>
          <div className="stat-content">
            <span className="stat-number">{stats?.longestStreak ?? 0}</span>
            <span className="stat-label">Best Streak</span>
          </div>
        </div>

        <div className="stat-card tertiary">
          <div className="stat-icon">✨</div>
          <div className="stat-content">
            <span className="stat-number">{stats?.completionRate ?? 0}%</span>
            <span className="stat-label">Completion Rate</span>
          </div>
        </div>
      </div>

      {/* Overall Stats */}
      <div className="section">
        <h3 className="section-title">Overall Progress</h3>
        <div className="progress-cards">
          <div className="progress-item">
            <div className="progress-header">
              <span>Tasks Completed</span>
              <span className="progress-value">{stats?.tasksCompleted ?? 0}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{width: `${stats?.completionRate ?? 0}%`}}></div>
            </div>
            <span className="text-xs text-tertiary">Of {stats?.tasksScheduled ?? 0} scheduled</span>
          </div>

          <div className="progress-item">
            <div className="progress-header">
              <span>Average Per Day</span>
              <span className="progress-value">{stats?.averagePerDay ?? 0}</span>
            </div>
            <p className="text-xs text-tertiary mt-2">Tasks completed daily on average</p>
          </div>
        </div>
      </div>

      {/* This Week Chart */}
      <div className="section">
        <h3 className="section-title">This Week</h3>
        <div className="chart-container">
          <div className="bar-chart">
            {weekData.map((day, idx) => (
              <div key={idx} className="chart-bar">
                <div className="bar-container">
                  <div 
                    className="bar-fill completed"
                    style={{height: `${(day.completed / maxCompleted) * 100}%`}}
                    title={`${day.completed} done`}
                  ></div>
                  <div 
                    className="bar-fill pending"
                    style={{height: `${(day.pending / maxCompleted) * 100}%`}}
                    title={`${day.pending} pending`}
                  ></div>
                </div>
                <span className="bar-label">{day.day}</span>
              </div>
            ))}
          </div>
          <div className="chart-legend">
            <div className="legend-item">
              <div className="legend-box completed"></div>
              <span className="text-xs">Completed</span>
            </div>
            <div className="legend-item">
              <div className="legend-box pending"></div>
              <span className="text-xs">Pending</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Hobbies */}
      <div className="section">
        <h3 className="section-title">Top Hobbies</h3>
        <div className="hobbies-list">
          {(stats?.topCategories || []).map((hobby, idx) => (
            <div key={idx} className="hobby-card">
              <div className="hobby-header">
                <div className="hobby-name">
                  <span className="hobby-icon">📌</span>
                  <span>{hobby.name}</span>
                </div>
                <span className="hobby-count">{hobby.sessions}x</span>
              </div>
              <div className="progress-bar-small">
                <div 
                  className="progress-fill-small"
                  style={{width: `${hobby.progress}%`}}
                ></div>
              </div>
              <span className="text-xs text-tertiary">{hobby.progress}% consistency</span>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements Section */}
      <div className="section mb-6">
        <h3 className="section-title">Achievements</h3>
        <div className="achievements-grid">
          <div className="achievement unlocked">
            <span className="achievement-icon">🏃</span>
            <span className="achievement-name">First Steps</span>
            <span className="text-xs text-secondary">Complete 1 habit</span>
          </div>
          <div className="achievement unlocked">
            <span className="achievement-icon">🔥</span>
            <span className="achievement-name">On Fire!</span>
            <span className="text-xs text-secondary">7-day streak</span>
          </div>
          <div className="achievement unlocked">
            <span className="achievement-icon">⭐</span>
            <span className="achievement-name">Consistent</span>
            <span className="text-xs text-secondary">30 habits done</span>
          </div>
          <div className="achievement locked">
            <span className="achievement-icon">👑</span>
            <span className="achievement-name">Legend</span>
            <span className="text-xs text-secondary">100 habits</span>
          </div>
          <div className="achievement locked">
            <span className="achievement-icon">🌍</span>
            <span className="achievement-name">World Class</span>
            <span className="text-xs text-secondary">5 hobbies</span>
          </div>
          <div className="achievement locked">
            <span className="achievement-icon">💎</span>
            <span className="achievement-name">Perfectionist</span>
            <span className="text-xs text-secondary">100% week</span>
          </div>
        </div>
      </div>
    </div>
  );
}
