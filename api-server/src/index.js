import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';

const PORT = Number(process.env.PORT || 4000);
const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME || 'habit_tracker';
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const allowedOrigins = CORS_ORIGIN === '*'
  ? '*'
  : CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);

if (!MONGODB_URI) {
  console.error('Missing MONGODB_URI in api-server/.env');
  process.exit(1);
}

const app = express();
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

const client = new MongoClient(MONGODB_URI);
await client.connect();
const db = client.db(MONGODB_DB_NAME);
const tasks = db.collection('tasks');
const streaks = db.collection('streaks');

app.get('/health', async (_req, res) => {
  try {
    await db.command({ ping: 1 });
    res.json({ ok: true, db: MONGODB_DB_NAME });
  } catch (error) {
    res.status(500).json({ ok: false, error: String(error) });
  }
});

app.post('/api/tasks', async (req, res) => {
  try {
    const { userId, parsedTask } = req.body;
    if (!userId || !parsedTask?.title || !parsedTask?.date) {
      return res.status(400).json({ error: 'userId and parsedTask are required' });
    }

    const doc = {
      userId,
      title: parsedTask.title,
      scheduled_date: parsedTask.date,
      suggested_time: parsedTask.suggested_time || parsedTask.time_window || null,
      duration_min: parsedTask.duration_minutes || 30,
      priority: parsedTask.priority || 'Medium',
      category: parsedTask.category_suggestion || 'General',
      status: 'pending',
      recurrence: parsedTask.recurrence || null,
      completed_at: null,
      created_at: new Date(),
      updated_at: new Date(),
    };

    const result = await tasks.insertOne(doc);
    res.status(201).json({ id: result.insertedId.toString(), ...doc });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.get('/api/tasks', async (req, res) => {
  try {
    const { userId, date } = req.query;
    if (!userId || !date) {
      return res.status(400).json({ error: 'userId and date query params are required' });
    }

    const list = await tasks
      .find({ userId: String(userId), scheduled_date: String(date) })
      .sort({ suggested_time: 1, created_at: 1 })
      .toArray();

    const response = list.map((t) => ({ ...t, id: t._id.toString() }));
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.get('/api/tasks/range', async (req, res) => {
  try {
    const { userId, startDate, endDate } = req.query;
    if (!userId || !startDate || !endDate) {
      return res.status(400).json({ error: 'userId, startDate and endDate query params are required' });
    }

    const list = await tasks
      .find({
        userId: String(userId),
        scheduled_date: { $gte: String(startDate), $lte: String(endDate) },
      })
      .sort({ scheduled_date: 1, suggested_time: 1, created_at: 1 })
      .toArray();

    const response = list.map((t) => ({ ...t, id: t._id.toString() }));
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.patch('/api/tasks/:id/done', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await tasks.updateOne(
      { _id: new ObjectId(id) },
      { $set: { status: 'done', completed_at: new Date(), updated_at: new Date() } }
    );

    if (!result.matchedCount) return res.status(404).json({ error: 'Task not found' });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.patch('/api/tasks/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const updates = req.body || {};
    delete updates._id;
    delete updates.id;

    const result = await tasks.updateOne(
      { _id: new ObjectId(id) },
      { $set: { ...updates, updated_at: new Date() } }
    );

    if (!result.matchedCount) return res.status(404).json({ error: 'Task not found' });
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.post('/api/streaks/:userId/increment', async (req, res) => {
  try {
    const userId = req.params.userId;
    const today = new Date().toISOString().slice(0, 10);

    await streaks.updateOne(
      { userId },
      {
        $setOnInsert: { userId, longest_streak: 0, created_at: new Date() },
        $set: { last_completed: today, updated_at: new Date() },
        $inc: { current_streak: 1 },
      },
      { upsert: true }
    );

    const streak = await streaks.findOne({ userId });
    if (streak && streak.current_streak > (streak.longest_streak || 0)) {
      await streaks.updateOne({ userId }, { $set: { longest_streak: streak.current_streak } });
    }

    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.get('/api/stats/:userId', async (req, res) => {
  try {
    const userId = String(req.params.userId);
    const days = Math.max(1, Number(req.query.days || 30));

    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - (days - 1));

    const startDate = start.toISOString().slice(0, 10);
    const endDate = end.toISOString().slice(0, 10);

    const list = await tasks
      .find({
        userId,
        scheduled_date: { $gte: startDate, $lte: endDate },
      })
      .toArray();

    const tasksScheduled = list.length;
    const tasksCompleted = list.filter((t) => t.status === 'done').length;
    const completionRate = tasksScheduled ? Math.round((tasksCompleted / tasksScheduled) * 100) : 0;
    const averagePerDay = Number((tasksCompleted / days).toFixed(1));

    const streakDoc = await streaks.findOne({ userId });
    const currentStreak = streakDoc?.current_streak || 0;
    const longestStreak = streakDoc?.longest_streak || 0;

    const week = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const dayTasks = list.filter((t) => t.scheduled_date === key);
      const completed = dayTasks.filter((t) => t.status === 'done').length;
      const pending = dayTasks.filter((t) => t.status !== 'done').length;
      week.push({ day: d.toLocaleDateString('en-US', { weekday: 'short' }), completed, pending });
    }

    const categoryMap = new Map();
    list.forEach((t) => {
      const name = t.category || 'General';
      const existing = categoryMap.get(name) || { sessions: 0, done: 0 };
      existing.sessions += 1;
      if (t.status === 'done') existing.done += 1;
      categoryMap.set(name, existing);
    });

    const topCategories = [...categoryMap.entries()]
      .map(([name, data]) => ({
        name,
        sessions: data.sessions,
        progress: data.sessions ? Math.round((data.done / data.sessions) * 100) : 0,
      }))
      .sort((a, b) => b.sessions - a.sessions)
      .slice(0, 6);

    res.json({
      currentStreak,
      longestStreak,
      tasksScheduled,
      tasksCompleted,
      completionRate,
      averagePerDay,
      week,
      topCategories,
    });
  } catch (error) {
    res.status(500).json({ error: String(error) });
  }
});

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});
