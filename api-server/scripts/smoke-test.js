const BASE = process.env.API_BASE_URL || 'http://localhost:4000';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function jsonOrThrow(response) {
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${typeof data === 'string' ? data : JSON.stringify(data)}`);
  }
  return data;
}

async function run() {
  const userId = `smoke-${Date.now()}`;
  const date = new Date().toISOString().slice(0, 10);

  const health = await fetch(`${BASE}/health`);
  const healthData = await jsonOrThrow(health);
  assert(healthData.ok === true, 'Health check failed');

  const create = await fetch(`${BASE}/api/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      userId,
      parsedTask: {
        title: 'Smoke Test Task',
        category_suggestion: 'General',
        date,
        time_window: 'evening',
        suggested_time: '18:30',
        duration_minutes: 20,
        priority: 'Medium',
        recurrence: null,
      },
    }),
  });
  const created = await jsonOrThrow(create);
  assert(created.id, 'Task creation failed');

  const range = await fetch(`${BASE}/api/tasks/range?userId=${encodeURIComponent(userId)}&startDate=${date}&endDate=${date}`);
  const rangeData = await jsonOrThrow(range);
  assert(Array.isArray(rangeData), 'Range response is not an array');
  assert(rangeData.length > 0, 'Range endpoint returned no tasks');

  const stats = await fetch(`${BASE}/api/stats/${encodeURIComponent(userId)}?days=7`);
  const statsData = await jsonOrThrow(stats);
  assert(typeof statsData.tasksScheduled === 'number', 'Stats payload missing tasksScheduled');
  assert(Array.isArray(statsData.week), 'Stats payload missing week array');

  console.log('Smoke tests passed');
}

run().catch((error) => {
  console.error('Smoke tests failed:', error.message);
  process.exit(1);
});
