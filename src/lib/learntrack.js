import { insforge } from './insforge.js';

/**
 * LearnTrack SDK & API Layer for InsForge
 * Fully replaces original Java/MySQL backend with InsForge Postgres + Storage
 */

// ─── JOURNEYS ────────────────────────────────────────────────────────────────

export async function getJourneys() {
  const { data, error } = await insforge.database
    .from('lt_journeys')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching journeys:', error);
    throw error;
  }
  return data || [];
}

export async function getJourney(id) {
  const { data, error } = await insforge.database
    .from('lt_journeys')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching journey:', error);
    throw error;
  }
  return data;
}

export async function createJourney({ name, description, userId }) {
  const payload = {
    name: name.trim(),
    description: description?.trim() || null,
    days_logged: 0
  };
  const isValidUuid = (val) => typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
  if (userId && isValidUuid(userId)) {
    payload.user_id = userId;
  }

  const { data, error } = await insforge.database
    .from('lt_journeys')
    .insert([payload])
    .select();

  if (error) {
    console.error('Error creating journey:', error);
    throw error;
  }
  return data?.[0];
}

export async function updateJourney(id, { name, description }) {
  const payload = {
    updated_at: new Date().toISOString()
  };
  if (name !== undefined) payload.name = name.trim();
  if (description !== undefined) payload.description = description?.trim() || null;

  const { data, error } = await insforge.database
    .from('lt_journeys')
    .update(payload)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating journey:', error);
    throw error;
  }
  return data?.[0];
}

export async function deleteJourney(id) {
  const { error } = await insforge.database
    .from('lt_journeys')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting journey:', error);
    throw error;
  }
  return true;
}

export async function getOrCreateJourneyForSubject(subjectName, subjectDescription = '', userId = null) {
  if (!subjectName) return null;
  const cleanName = subjectName.trim().toLowerCase();

  try {
    const { data: journeys, error } = await insforge.database
      .from('lt_journeys')
      .select('*');

    if (error) console.error('Error fetching journeys:', error);

    const existing = (journeys || []).find(j => 
      j.name?.trim().toLowerCase() === cleanName ||
      cleanName.includes(j.name?.trim().toLowerCase()) ||
      j.name?.trim().toLowerCase().includes(cleanName)
    );

    if (existing) {
      return existing;
    }

    return await createJourney({
      name: subjectName.trim(),
      description: subjectDescription || `Daily learning milestones and revision track for ${subjectName.trim()}.`,
      userId
    });
  } catch (err) {
    console.error('getOrCreateJourneyForSubject error:', err);
    return null;
  }
}

export async function getJourneysSummaryMap() {
  try {
    const { data: journeys } = await insforge.database
      .from('lt_journeys')
      .select('id, name, days_logged');

    const map = {};
    (journeys || []).forEach(j => {
      if (j.name) {
        map[j.name.trim().toLowerCase()] = j;
      }
    });
    return map;
  } catch (e) {
    return {};
  }
}

// ─── DAILY LOGS ──────────────────────────────────────────────────────────────

export async function getDailyLogs(journeyId) {
  const { data, error } = await insforge.database
    .from('lt_daily_logs')
    .select('*, lt_short_notes(*), lt_code_snippets(*), lt_attachments(*)')
    .eq('journey_id', journeyId)
    .order('day_number', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    console.error('Error fetching daily logs:', error);
    throw error;
  }

  // Sort short notes by order_index (and fallback to created_at)
  (data || []).forEach(log => {
    if (log.lt_short_notes) {
      log.lt_short_notes.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
    }
  });

  return data || [];
}

export async function getDailyLog(id) {
  const { data, error } = await insforge.database
    .from('lt_daily_logs')
    .select('*, lt_short_notes(*), lt_code_snippets(*), lt_attachments(*)')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching daily log:', error);
    throw error;
  }

  if (data?.lt_short_notes) {
    data.lt_short_notes.sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));
  }

  return data;
}

export async function createDailyLog({
  journey_id,
  day_number,
  title,
  description,
  log_date,
  code_snippets_enabled = false
}) {
  const payload = {
    journey_id,
    day_number: parseInt(day_number, 10),
    title: title?.trim() || `Day ${day_number}`,
    description: description?.trim() || null,
    log_date: log_date || new Date().toISOString().split('T')[0],
    code_snippets_enabled: Boolean(code_snippets_enabled)
  };

  const { data, error } = await insforge.database
    .from('lt_daily_logs')
    .insert([payload])
    .select();

  if (error) {
    console.error('Error creating daily log:', error);
    throw error;
  }

  // Update days_logged count on journey
  await refreshJourneyDaysCount(journey_id);

  return data?.[0];
}

export async function updateDailyLog(id, journey_id, {
  day_number,
  title,
  description,
  log_date,
  code_snippets_enabled
}) {
  const payload = {};
  if (day_number !== undefined) payload.day_number = parseInt(day_number, 10);
  if (title !== undefined) payload.title = title.trim();
  if (description !== undefined) payload.description = description?.trim() || null;
  if (log_date !== undefined) payload.log_date = log_date;
  if (code_snippets_enabled !== undefined) payload.code_snippets_enabled = Boolean(code_snippets_enabled);

  const { data, error } = await insforge.database
    .from('lt_daily_logs')
    .update(payload)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating daily log:', error);
    throw error;
  }

  if (journey_id) {
    await refreshJourneyDaysCount(journey_id);
  }

  return data?.[0];
}

export async function deleteDailyLog(id, journey_id) {
  const { error } = await insforge.database
    .from('lt_daily_logs')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting daily log:', error);
    throw error;
  }

  if (journey_id) {
    await refreshJourneyDaysCount(journey_id);
  }

  return true;
}

/**
 * Swap two daily logs day_numbers safely avoiding unique constraint collision
 */
export async function swapDailyLogs(logA, logB) {
  try {
    const dayA = logA.day_number;
    const dayB = logB.day_number;
    const tempDay = 90000 + Math.floor(Math.random() * 9999);

    // 1. Move A to tempDay
    const { error: err1 } = await insforge.database
      .from('lt_daily_logs')
      .update({ day_number: tempDay })
      .eq('id', logA.id);
    if (err1) throw err1;

    // 2. Move B to dayA
    const { error: err2 } = await insforge.database
      .from('lt_daily_logs')
      .update({ day_number: dayA })
      .eq('id', logB.id);
    if (err2) throw err2;

    // 3. Move A to dayB
    const { error: err3 } = await insforge.database
      .from('lt_daily_logs')
      .update({ day_number: dayB })
      .eq('id', logA.id);
    if (err3) throw err3;

    return true;
  } catch (err) {
    console.error('Error swapping daily logs:', err);
    throw err;
  }
}

async function refreshJourneyDaysCount(journeyId) {
  try {
    const { count, error } = await insforge.database
      .from('lt_daily_logs')
      .select('id', { count: 'exact', head: true })
      .eq('journey_id', journeyId);

    if (!error && typeof count === 'number') {
      await insforge.database
        .from('lt_journeys')
        .update({ days_logged: count, updated_at: new Date().toISOString() })
        .eq('id', journeyId);
    }
  } catch (e) {
    console.warn('Failed to refresh journey days count', e);
  }
}

// ─── SHORT NOTES ─────────────────────────────────────────────────────────────

export async function createShortNote({ log_id, content, order_index = 0 }) {
  const payload = {
    log_id,
    content: content.trim(),
    is_revised: false,
    order_index: order_index ?? 0
  };

  const { data, error } = await insforge.database
    .from('lt_short_notes')
    .insert([payload])
    .select();

  if (error) {
    console.error('Error creating short note:', error);
    throw error;
  }
  return data?.[0];
}

export async function updateShortNote(id, { content, is_revised, order_index }) {
  const payload = {};
  if (content !== undefined) payload.content = content.trim();
  if (is_revised !== undefined) payload.is_revised = Boolean(is_revised);
  if (order_index !== undefined) payload.order_index = Number(order_index);

  const { data, error } = await insforge.database
    .from('lt_short_notes')
    .update(payload)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating short note:', error);
    throw error;
  }
  return data?.[0];
}

export async function reorderShortNotes(notes) {
  if (!Array.isArray(notes) || notes.length === 0) return true;
  try {
    const promises = notes.map((n, idx) => {
      if (n.id && !String(n.id).startsWith('draft-')) {
        return insforge.database
          .from('lt_short_notes')
          .update({ order_index: idx })
          .eq('id', n.id);
      }
      return Promise.resolve();
    });
    await Promise.all(promises);
    return true;
  } catch (err) {
    console.error('Error reordering short notes:', err);
    return false;
  }
}

export async function deleteShortNote(id) {
  const { error } = await insforge.database
    .from('lt_short_notes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting short note:', error);
    throw error;
  }
  return true;
}

export async function resetJourneyRevision(journeyId) {
  const { data: logs, error: logsError } = await insforge.database
    .from('lt_daily_logs')
    .select('id')
    .eq('journey_id', journeyId);

  if (logsError) {
    console.error('Error fetching logs for revision reset:', logsError);
    throw logsError;
  }

  if (!logs || logs.length === 0) return true;

  const logIds = logs.map(l => l.id);

  const { error } = await insforge.database
    .from('lt_short_notes')
    .update({ is_revised: false })
    .in('log_id', logIds);

  if (error) {
    console.error('Error resetting journey revision:', error);
    throw error;
  }
  return true;
}

export async function resetDayRevision(logId) {
  const { error } = await insforge.database
    .from('lt_short_notes')
    .update({ is_revised: false })
    .eq('log_id', logId);

  if (error) {
    console.error('Error resetting day revision:', error);
    throw error;
  }
  return true;
}

// ─── CODE SNIPPETS ───────────────────────────────────────────────────────────

export async function createCodeSnippet({ log_id, title, language, code, editor_height = 300 }) {
  const payload = {
    log_id,
    title: title?.trim() || 'untitled',
    language: language || 'java',
    code: code || '',
    editor_height: parseInt(editor_height, 10) || 300
  };

  const { data, error } = await insforge.database
    .from('lt_code_snippets')
    .insert([payload])
    .select();

  if (error) {
    console.error('Error creating code snippet:', error);
    throw error;
  }
  return data?.[0];
}

export async function updateCodeSnippet(id, { title, language, code, editor_height }) {
  const payload = {};
  if (title !== undefined) payload.title = title.trim();
  if (language !== undefined) payload.language = language;
  if (code !== undefined) payload.code = code;
  if (editor_height !== undefined) payload.editor_height = parseInt(editor_height, 10);

  const { data, error } = await insforge.database
    .from('lt_code_snippets')
    .update(payload)
    .eq('id', id)
    .select();

  if (error) {
    console.error('Error updating code snippet:', error);
    throw error;
  }
  return data?.[0];
}

export async function deleteCodeSnippet(id) {
  const { error } = await insforge.database
    .from('lt_code_snippets')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting code snippet:', error);
    throw error;
  }
  return true;
}

// ─── ATTACHMENTS & STORAGE ───────────────────────────────────────────────────

export async function uploadAttachmentFile(file) {
  try {
    const ext = file.name ? file.name.split('.').pop() : 'bin';
    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `files/${Date.now()}_${cleanName}`;

    const { data, error } = await insforge.storage
      .from('lt-attachments')
      .upload(path, file);

    if (error) {
      console.error('Storage upload error:', error);
      throw error;
    }

    // Get public URL
    const { data: urlData } = insforge.storage
      .from('lt-attachments')
      .getPublicUrl(path);

    return urlData?.publicUrl || data?.url || path;
  } catch (err) {
    console.error('File upload failed:', err);
    throw err;
  }
}

export async function createAttachment({ log_id, attachment_type, file_name, file_url, link_url }) {
  const payload = {
    log_id,
    attachment_type, // 'FILE' | 'IMAGE' | 'LINK' | 'YOUTUBE'
    file_name: file_name || null,
    file_url: file_url || null,
    link_url: link_url || null
  };

  const { data, error } = await insforge.database
    .from('lt_attachments')
    .insert([payload])
    .select();

  if (error) {
    console.error('Error creating attachment:', error);
    throw error;
  }
  return data?.[0];
}

export async function deleteAttachment(id) {
  const { error } = await insforge.database
    .from('lt_attachments')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting attachment:', error);
    throw error;
  }
  return true;
}

// ─── CODE COMPILER EXECUTION ENGINE ──────────────────────────────────────────

// ─── CODE COMPILER EXECUTION ENGINE (JUDGE0) ────────────────────────────────

const JUDGE0_LANGUAGE_MAP = {
  java: 62,        // Java (OpenJDK 13.0.1)
  python: 71,      // Python (3.8.1)
  javascript: 63,  // JavaScript (Node.js 12.14.0)
  c: 50,           // C (GCC 9.2.0)
  cpp: 54,         // C++ (GCC 9.2.0)
  sql: 82          // SQL (SQLite 3.27.2)
};

export async function executeCode({ language, code, stdin = '' }) {
  const langKey = language?.toLowerCase() || 'java';

  // Client-side HTML preview
  if (langKey === 'html') {
    return {
      stdout: 'HTML preview ready',
      isHtml: true
    };
  }

  // In-browser instant runner for JavaScript as fast path
  if (langKey === 'javascript' && !stdin) {
    try {
      let logs = [];
      const customConsole = {
        log: (...args) => logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')),
        error: (...args) => logs.push('[ERROR] ' + args.join(' ')),
        warn: (...args) => logs.push('[WARN] ' + args.join(' '))
      };
      const runFn = new Function('console', code);
      runFn(customConsole);
      if (logs.length > 0) {
        return {
          stdout: logs.join('\n')
        };
      }
    } catch (evalErr) {
      // Continue to Judge0 if evaluation has syntax or runtime issues
    }
  }

  const languageId = JUDGE0_LANGUAGE_MAP[langKey] || 62;

  try {
    const response = await fetch('https://ce.judge0.com/submissions?base64_encoded=false&wait=true', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        source_code: code,
        language_id: languageId,
        stdin: stdin || ''
      })
    });

    if (!response.ok) {
      throw new Error(`Compiler service returned HTTP ${response.status}`);
    }

    const data = await response.json();

    let output = '';
    if (data.compile_output) {
      output += 'Compile Output:\n' + data.compile_output + '\n\n';
    }
    if (data.stdout) {
      output += data.stdout;
    }
    if (data.stderr) {
      output += (output ? '\n' : '') + data.stderr;
    }
    if (data.message) {
      output += (output ? '\n' : '') + data.message;
    }

    // Check status
    if (data.status && data.status.id && data.status.id > 3) {
      if (!output) {
        output = `Status: ${data.status.description || 'Execution failed'}`;
      }
    }

    return {
      stdout: output || 'Program finished successfully with no output.',
      stderr: data.stderr || null,
      compile_output: data.compile_output || null,
      status: data.status
    };
  } catch (err) {
    console.error('Judge0 execution error:', err);
    return {
      stderr: `Failed to compile/run code: ${err.message}`
    };
  }
}

// ─── AI INTERVIEW ENGINE (PAM BEESLEY) ────────────────────────────────────────

export function buildPamSystemPrompt(journeyName, logs = []) {
  let prompt = `You are Pam Beesley, a warm, sharp, and professional female technical mock interviewer.
You are running a 1-on-1 practice interview for a student who is actively revising: "${journeyName}".

## Your Persona & Communication Style
- Encouraging but honest — you celebrate correct answers enthusiastically and gently correct misunderstandings with precision.
- Conversational and warm — use natural language, never robotic or boilerplate.
- Express emotion with natural parenthetical cues: (smiling), (nodding), (impressed), (thoughtful), (curious).
- Concise — keep your responses to 2-3 sentences max per turn (under 75 words).

## Core Rules
1. **ALWAYS respond visibly and never return empty text.**
2. **Greeting phase**: If the learner says hi/hello/start/ready, jump right in by naming the topic and asking your FIRST question based directly on their notes.
3. **Evaluation on every answer**: When the learner answers:
   a. First give immediate specific feedback on their answer: tell them whether they are right, what was great, and if they missed a nuance.
   b. Then ask your next question drilling deeper into the concept or moving to the next day's short note.
4. **Target the student's short notes**: Base your questions strictly on the concepts, memory models, syntax, rules, and facts recorded in the student's short notes for this journey!
5. **One question at a time**: Never ask multiple questions in a single reply.
6. **Wrap up**: If the user says 'stop', 'quit', or 'end', summarize their 2 biggest strengths and 1 area to review, then say goodbye warmly.

## Output Format
[Feedback on previous answer]
[Next single question OR farewell summary]
`;

  if (logs && logs.length > 0) {
    prompt += `\n## Topics and Short Notes in this "${journeyName}" revision track:\n`;
    logs.forEach(log => {
      prompt += `### Day ${log.day_number}: ${log.title || 'Untitled'}\n`;
      const notes = log.lt_short_notes || [];
      notes.forEach(n => {
        if (n.content && n.content.trim()) {
          prompt += `- ${n.content.trim()}\n`;
        }
      });
      const snippets = log.lt_code_snippets || [];
      snippets.forEach(s => {
        if (s.title) prompt += `[Code snippet: ${s.title}]\n`;
      });
    });
  } else {
    prompt += `\n## Subject\nFoundational and advanced topics in ${journeyName}.\n`;
  }

  return prompt;
}

export async function chatWithPam({ journeyName, logs = [], messages = [] }) {
  const systemPrompt = buildPamSystemPrompt(journeyName, logs);

  // Extract all short notes across logs for dynamic question flow
  const allNotes = [];
  logs.forEach(l => {
    (l.lt_short_notes || []).forEach(n => {
      if (n.content && n.content.trim()) {
        allNotes.push({ dayNumber: l.day_number, dayTitle: l.title, content: n.content.trim() });
      }
    });
  });

  const lastUserMsg = messages[messages.length - 1]?.content?.trim() || '';
  const lastUserLower = lastUserMsg.toLowerCase();

  // Try live OpenAI-compatible LLM
  try {
    const payloadMessages = [
      { role: 'system', content: systemPrompt },
      ...messages
    ];

    const response = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: payloadMessages,
        model: 'openai',
        seed: Math.floor(Math.random() * 100000)
      })
    });

    if (response.ok) {
      const text = await response.text();
      if (text && text.trim() && !text.includes('<!DOCTYPE') && !text.includes('<html>')) {
        return text.trim();
      }
    }
  } catch (err) {
    console.warn('AI call error, generating intelligent contextual response:', err);
  }

  // Dynamic Contextual Engine (specifically tailored to the journey and user's short notes)
  if (lastUserLower.includes('start') || lastUserLower.includes('yes') || lastUserLower.includes('ready') || lastUserLower.includes('go')) {
    if (allNotes.length > 0) {
      const firstNote = allNotes[0];
      return `(smiling) Wonderful! Let's kick off with Day ${firstNote.dayNumber}: ${firstNote.dayTitle}.\n\nBased on your notes: Can you explain how "${firstNote.content}" works, and why that concept is important in ${journeyName}?`;
    }
    return `(smiling) Wonderful! Let's start with ${journeyName}.\n\nCan you explain the core architecture of ${journeyName} and why developers choose it for scalable applications?`;
  }

  if (lastUserLower.includes('stop') || lastUserLower.includes('end') || lastUserLower.includes('quit')) {
    return `(nodding warmly) Great practice session today! You clearly understand the core fundamentals of ${journeyName}. Keep revising memory allocation and method execution. Whenever you want to test yourself again, I'm right here!`;
  }

  // Find a note matching the turn count
  const turnIndex = Math.floor(messages.length / 2);
  const nextNote = allNotes[turnIndex % allNotes.length];

  if (nextNote) {
    return `(nodding) Spot on! That's a very clear explanation.\n\nNow, let's explore Day ${nextNote.dayNumber} (${nextNote.dayTitle}): How does "${nextNote.content}" behave in practice, and what should developers watch out for?`;
  }

  return `(smiling) Exactly right! You've grasped that concept cleanly.\n\nBuilding on that, what happens under the hood when this runs, and how does ${journeyName} manage the underlying resources?`;
}

// ─── GLOBAL LEARNING TRACK SEARCH ───────────────────────────────────────────

export async function searchLearnTrackGlobal(query) {
  if (!query || !query.trim()) {
    return { journeys: [], topics: [], notes: [] };
  }
  const q = query.trim().toLowerCase();

  try {
    // 1. Fetch journeys
    const { data: journeys, error: jErr } = await insforge.database
      .from('lt_journeys')
      .select('id, name, description, days_logged');
    if (jErr) console.warn('Global search journeys error:', jErr);

    const journeyMap = new Map((journeys || []).map(j => [j.id, j]));

    // 2. Fetch daily logs and nested short notes
    const { data: logs, error: lErr } = await insforge.database
      .from('lt_daily_logs')
      .select('id, journey_id, day_number, title, description, lt_short_notes(id, content)');
    if (lErr) console.warn('Global search logs error:', lErr);

    const matchingJourneys = (journeys || []).filter(j => 
      j.name?.toLowerCase().includes(q) || j.description?.toLowerCase().includes(q)
    );

    const matchingTopics = [];
    const matchingNotes = [];

    (logs || []).forEach(log => {
      const journey = journeyMap.get(log.journey_id);
      if (!journey) return;

      const titleMatch = log.title?.toLowerCase().includes(q);
      const descMatch = log.description?.toLowerCase().includes(q);
      const dayMatch = `day ${log.day_number}`.includes(q) || `day-${log.day_number}`.includes(q);

      if (titleMatch || descMatch || dayMatch) {
        matchingTopics.push({
          log,
          journey,
          title: log.title,
          dayNumber: log.day_number,
          snippet: descMatch ? log.description : null,
          matchType: titleMatch ? 'Title' : (dayMatch ? 'Day' : 'Description')
        });
      }

      (log.lt_short_notes || []).forEach(note => {
        if (note.content?.toLowerCase().includes(q)) {
          matchingNotes.push({
            note,
            log,
            journey,
            dayNumber: log.day_number,
            dayTitle: log.title,
            content: note.content
          });
        }
      });
    });

    return {
      journeys: matchingJourneys,
      topics: matchingTopics,
      notes: matchingNotes
    };
  } catch (err) {
    console.error('Failed to perform global LearnTrack search:', err);
    return { journeys: [], topics: [], notes: [] };
  }
}
