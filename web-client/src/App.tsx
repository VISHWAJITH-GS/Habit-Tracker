import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import MonthView from './pages/MonthView';
import DayView from './pages/DayView';
import StatsView from './pages/StatsView';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<MonthView />} />
          <Route path="day" element={<DayView />} />
          <Route path="stats" element={<StatsView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
