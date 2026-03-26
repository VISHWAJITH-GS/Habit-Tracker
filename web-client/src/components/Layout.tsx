import { Outlet, NavLink } from 'react-router-dom';
import { CalendarDays, BarChart2, CheckSquare, Settings } from 'lucide-react';
import AgentInput from './AgentInput';
import './Layout.css';

export default function Layout() {
  return (
    <div className="app-container">
      {/* Top Navigation Bar */}
      <header className="top-nav">
        <h1 className="nav-title">Hobby Calendar</h1>
        <button className="btn-icon">
          <Settings size={20} />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        <Outlet />
      </main>

      {/* Persistent AI Agent Input */}
      <AgentInput />

      {/* Bottom Navigation */}
      <nav className="bottom-nav">
        <NavLink to="/" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <CalendarDays size={24} />
          <span className="text-xs">Calendar</span>
        </NavLink>
        <NavLink to="/day" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <CheckSquare size={24} />
          <span className="text-xs">Today</span>
        </NavLink>
        <NavLink to="/stats" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <BarChart2 size={24} />
          <span className="text-xs">Stats</span>
        </NavLink>
      </nav>
    </div>
  );
}
