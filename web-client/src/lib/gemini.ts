import { format } from 'date-fns';

export interface ParsedTask {
  title: string;
  category_suggestion: string;
  date: string;
  time_window: string;
  suggested_time: string | null;
  duration_minutes: number;
  priority: 'High' | 'Medium' | 'Low';
  recurrence: string | null;
}

const SYSTEM_PROMPT = `
You are an AI assistant for a minimalist Habit Tracker calendar app.
Your job is to parse unstructured user input into a precise JSON object representing a calendar task.
The current date and time is: {CURRENT_TIME}

Output only valid JSON using the following structure. Do not include markdown formatting or extra text.
{
  "title": "Short actionable title (e.g. Practice Guitar)",
  "category_suggestion": "One word string (e.g. Music, Fitness, Study, Creative, Core)",
  "date": "YYYY-MM-DD format (infer relative dates like 'tomorrow' based on CURRENT_TIME)",
  "time_window": "morning, afternoon, evening, or night",
  "suggested_time": "HH:MM A format or null if not specified (e.g. 06:00 PM)",
  "duration_minutes": integer (default to 30 if not specified),
  "priority": "High", "Medium", or "Low" (infer from user urgency, default "Medium"),
  "recurrence": "daily", "weekly", or null
}
`;

export async function parseTaskIntent(input: string): Promise<ParsedTask> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
  
  if (!apiKey) {
    console.warn("No Gemini API key found. Using mock parser fallback.");
    return mockParserFallback(input);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
  const currentTime = format(new Date(), "yyyy-MM-dd HH:mm:ss");
  
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: "user",
          parts: [{ text: SYSTEM_PROMPT.replace('{CURRENT_TIME}', currentTime) + "\n\nUser Input: " + input }]
        }]
      })
    });

    if (!response.ok) throw new Error('API Request Failed');
    
    const data = await response.json();
    const textOutput = data.candidates[0].content.parts[0].text;
    
    // Clean up markdown markers if Gemini ignores the prompt
    const cleanedJson = textOutput.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(cleanedJson) as ParsedTask;
  } catch (error) {
    console.error("Gemini Parsing Error:", error);
    return mockParserFallback(input);
  }
}

function detectTimeWindow(hour24: number): string {
  if (hour24 >= 5 && hour24 < 12) return 'morning';
  if (hour24 >= 12 && hour24 < 17) return 'afternoon';
  if (hour24 >= 17 && hour24 < 21) return 'evening';
  return 'night';
}

function to24Hour(hour: number, minute: number, meridiem?: string): { hour: number; minute: number } {
  let h = hour;
  const m = Math.max(0, Math.min(59, minute));

  if (meridiem) {
    const lower = meridiem.toLowerCase();
    if (lower === 'am') {
      if (h === 12) h = 0;
    } else if (lower === 'pm') {
      if (h < 12) h += 12;
    }
  }

  return { hour: Math.max(0, Math.min(23, h)), minute: m };
}

function extractExplicitTime(input: string): { suggested_time: string; time_window: string } | null {
  const normalized = input.toLowerCase();

  // Matches 11.30pm, 11:30 pm, 11pm, 7 am
  const ampmPattern = /(\b\d{1,2})(?:[.:](\d{1,2}))?\s*(am|pm)\b/i;
  const ampmMatch = normalized.match(ampmPattern);
  if (ampmMatch) {
    const hour = parseInt(ampmMatch[1], 10);
    const minute = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const { hour: h24, minute: m } = to24Hour(hour, minute, ampmMatch[3]);
    const suggested_time = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { suggested_time, time_window: detectTimeWindow(h24) };
  }

  // Matches 24h with separator: 23:30 or 23.30
  const h24Pattern = /\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/;
  const h24Match = normalized.match(h24Pattern);
  if (h24Match) {
    const h24 = parseInt(h24Match[1], 10);
    const m = parseInt(h24Match[2], 10);
    const suggested_time = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { suggested_time, time_window: detectTimeWindow(h24) };
  }

  // Matches compact 4-digit time: 2330
  const compactPattern = /\b([01]\d|2[0-3])([0-5]\d)\b/;
  const compactMatch = normalized.match(compactPattern);
  if (compactMatch) {
    const h24 = parseInt(compactMatch[1], 10);
    const m = parseInt(compactMatch[2], 10);
    const suggested_time = `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    return { suggested_time, time_window: detectTimeWindow(h24) };
  }

  return null;
}

// Fallback logic for when API key is not present (for MVP testing)
function mockParserFallback(input: string): ParsedTask {
  const lowerInput = input.toLowerCase();
  const date = new Date();
  
  // Parse relative dates
  if (lowerInput.includes('tomorrow')) {
    date.setDate(date.getDate() + 1);
  } else if (lowerInput.includes('today')) {
    // Keep today
  } else if (lowerInput.includes('next monday')) {
    const d = new Date();
    d.setDate(d.getDate() + ((1 + 7 - d.getDay()) % 7));
    date.setTime(d.getTime());
  } else if (lowerInput.includes('this weekend')) {
    const d = new Date();
    d.setDate(d.getDate() + (6 - d.getDay())); // Saturday
    date.setTime(d.getTime());
  }

  // Extract duration (minutes)
  let duration = 30; // default
  const durationMatch = input.match(/(\d+)\s*(?:min|mins|minutes|min\.|hr|hours?)/i);
  if (durationMatch) {
    let value = parseInt(durationMatch[1]);
    if (input.match(/(\d+)\s*(?:hr|hours?)/i)) value *= 60; // convert hours to minutes
    duration = value;
  }

  // Parse frequency/recurrence
  let recurrence = null;
  if (lowerInput.includes('daily') || lowerInput.includes('every day')) {
    recurrence = 'daily';
  } else if (lowerInput.includes('weekly') || lowerInput.includes('week')) {
    recurrence = 'weekly';
  }

  // Parse time window
  let time_window = 'evening';
  let suggested_time = '18:00'; // 6 PM default

  const explicitTime = extractExplicitTime(input);
  if (explicitTime) {
    time_window = explicitTime.time_window;
    suggested_time = explicitTime.suggested_time;
  }
  
  if (!explicitTime && (lowerInput.includes('morning') || lowerInput.includes('early'))) {
    time_window = 'morning';
    suggested_time = '08:00';
  } else if (!explicitTime && lowerInput.includes('afternoon')) {
    time_window = 'afternoon';
    suggested_time = '14:00';
  } else if (!explicitTime && lowerInput.includes('night')) {
    time_window = 'night';
    suggested_time = '22:00';
  }

  // Parse priority
  let priority: 'High' | 'Medium' | 'Low' = 'Medium';
  if (lowerInput.includes('asap') || lowerInput.includes('urgent') || lowerInput.includes('important')) {
    priority = 'High';
  } else if (lowerInput.includes('casual') || lowerInput.includes('sometime')) {
    priority = 'Low';
  }

  // Infer category from keywords
  let category_suggestion = 'Creative';
  const categoryMap: Record<string, string> = {
    'guitar|piano|music|singing|song|instrument': 'Music',
    'run|running|exercise|gym|yoga|workout|fitness|walk': 'Fitness',
    'read|reading|book|study|learn|coding|programming': 'Study',
    'sketch|draw|paint|art|craft': 'Creative',
    'meditate|meditation|journal|journaling': 'Wellness',
    'cook|cooking|recipe': 'Cooking'
  };

  for (const [keywords, cat] of Object.entries(categoryMap)) {
    if (new RegExp(keywords, 'i').test(input)) {
      category_suggestion = cat;
      break;
    }
  }

  // Extract task title (remove time/duration mentions)
  let title = input
    .replace(/\b(tomorrow|today|this|next|at|for|in|on|by|before|after)\b/gi, '')
    .replace(/\b(i\s+have|i\s+need\s+to|i\s+want\s+to|please|schedule|set\s+up)\b/gi, '')
    .replace(/(\d{1,2})(?:[.:](\d{1,2}))?\s*(am|pm)\b/gi, '')
    .replace(/\b([01]?\d|2[0-3])[.:]([0-5]\d)\b/gi, '')
    .replace(/\b([01]\d|2[0-3])([0-5]\d)\b/gi, '')
    .replace(/(\d+)\s*(min|mins|minutes|hr|hours?)/gi, '')
    .replace(/\b(morning|afternoon|evening|night|daily|weekly|urgent|important|asap)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .slice(0, 5)
    .join(' ');
  
  if (!title) title = 'New Habit';

  return {
    title: title,
    category_suggestion: category_suggestion,
    date: format(date, 'yyyy-MM-dd'),
    time_window: time_window,
    suggested_time: suggested_time,
    duration_minutes: duration,
    priority: priority,
    recurrence: recurrence
  };
}
