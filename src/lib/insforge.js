import { createClient } from '@insforge/sdk';
import { extractYouTubeId } from '../utils/youtube';

const baseUrl = import.meta.env.VITE_INSFORGE_BASE_URL || 'https://8vtxixz6.ap-southeast.insforge.app';
const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY || 'anon_ec0efcd06be7df12285366e32bc39d9747ee94eb80c9e6a6369d461fbc1d119c';

export const insforge = createClient({
  baseUrl,
  anonKey
});

/**
 * Fetch all subjects ordered by display_order
 */
export async function getSubjects() {
  const { data, error } = await insforge.database
    .from('subjects')
    .select('*')
    .order('display_order', { ascending: true });

  if (error) {
    console.error('Error fetching subjects:', error);
    throw error;
  }
  return data || [];
}

/**
 * Fetch all trainers
 */
export async function getTrainers() {
  const { data, error } = await insforge.database
    .from('trainers')
    .select('*')
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching trainers:', error);
    throw error;
  }
  return data || [];
}

/**
 * Fetch topics for a subject with nested video references and trainer data
 */
export async function getTopics(subjectId) {
  let query = insforge.database
    .from('topics')
    .select('*, video_references(*, trainers(*))')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (subjectId && subjectId !== 'all') {
    query = query.eq('subject_id', subjectId);
  }

  const { data, error } = await query;
  if (error) {
    console.error('Error fetching topics:', error);
    throw error;
  }
  return data || [];
}

/**
 * Create a new topic with its primary, secondary, and tertiary video references
 */
export async function createTopicWithReferences({
  subject_id,
  title,
  description,
  notes,
  learning_flow = [],
  references = [],
  display_order,
  code_snippets_enabled = false,
  code_snippets = []
}) {
  // Compute next display_order for strict insertion order if not provided
  let nextDisplayOrder = display_order;
  if (typeof nextDisplayOrder !== 'number') {
    try {
      const { data: latest } = await insforge.database
        .from('topics')
        .select('display_order')
        .eq('subject_id', subject_id)
        .order('display_order', { ascending: false })
        .limit(1);

      if (latest && latest.length > 0 && typeof latest[0].display_order === 'number') {
        nextDisplayOrder = latest[0].display_order + 1;
      } else {
        nextDisplayOrder = 0;
      }
    } catch (e) {
      nextDisplayOrder = 0;
    }
  }

  // 1. Insert Topic
  const { data: topicData, error: topicError } = await insforge.database
    .from('topics')
    .insert([
      {
        subject_id,
        title: title.trim(),
        description: description?.trim() || null,
        notes: notes?.trim() || null,
        learning_flow: Array.isArray(learning_flow) ? learning_flow : [],
        display_order: nextDisplayOrder,
        code_snippets_enabled: Boolean(code_snippets_enabled),
        code_snippets: Array.isArray(code_snippets) ? code_snippets : []
      }
    ])
    .select();

  if (topicError || !topicData || topicData.length === 0) {
    console.error('Error creating topic:', topicError);
    throw topicError || new Error('Failed to create topic');
  }

  const createdTopic = topicData[0];

  // 2. Insert Video References if provided
  const validRefs = references
    .filter(r => r && r.youtube_url && r.youtube_url.trim())
    .map((r, idx) => ({
      topic_id: createdTopic.id,
      tier: r.tier || String(idx + 1),
      priority: r.is_liked ? 'liked' : 'normal',
      is_liked: Boolean(r.is_liked),
      youtube_url: r.youtube_url.trim(),
      youtube_video_id: extractYouTubeId(r.youtube_url.trim()),
      trainer_id: r.trainer_id || null,
      notes: r.notes?.trim() || null,
      timestamp_hint: r.timestamp_hint?.trim() || null
    }));

  if (validRefs.length > 0) {
    const { error: refError } = await insforge.database
      .from('video_references')
      .insert(validRefs);

    if (refError) {
      console.error('Error creating video references:', refError);
    }
  }

  return createdTopic;
}

/**
 * Update an existing topic and replace its video references
 */
export async function updateTopicWithReferences(topicId, {
  title,
  description,
  notes,
  learning_flow,
  subject_id,
  references = [],
  code_snippets_enabled,
  code_snippets
}) {
  // 1. Update Topic
  const updatePayload = {
    title: title.trim(),
    description: description?.trim() || null,
    notes: notes?.trim() || null,
    updated_at: new Date().toISOString()
  };
  if (subject_id) {
    updatePayload.subject_id = subject_id;
  }
  if (Array.isArray(learning_flow)) {
    updatePayload.learning_flow = learning_flow;
  }
  if (code_snippets_enabled !== undefined) {
    updatePayload.code_snippets_enabled = Boolean(code_snippets_enabled);
  }
  if (Array.isArray(code_snippets)) {
    updatePayload.code_snippets = code_snippets;
  }

  const { data: topicData, error: topicError } = await insforge.database
    .from('topics')
    .update(updatePayload)
    .eq('id', topicId)
    .select();

  if (topicError) {
    console.error('Error updating topic:', topicError);
    throw topicError;
  }

  // 2. Delete existing references
  await insforge.database
    .from('video_references')
    .delete()
    .eq('topic_id', topicId);

  // 3. Re-insert references
  const validRefs = references
    .filter(r => r && r.youtube_url && r.youtube_url.trim())
    .map((r, idx) => ({
      topic_id: topicId,
      tier: r.tier || String(idx + 1),
      priority: r.is_liked ? 'liked' : 'normal',
      is_liked: Boolean(r.is_liked),
      youtube_url: r.youtube_url.trim(),
      youtube_video_id: extractYouTubeId(r.youtube_url.trim()),
      trainer_id: r.trainer_id || null,
      notes: r.notes?.trim() || null,
      timestamp_hint: r.timestamp_hint?.trim() || null
    }));

  if (validRefs.length > 0) {
    const { error: refError } = await insforge.database
      .from('video_references')
      .insert(validRefs);

    if (refError) {
      console.error('Error re-inserting video references:', refError);
    }
  }

  return topicData?.[0];
}

/**
 * Update only the learning flow points for a topic
 */
export async function updateTopicLearningFlow(topicId, points) {
  const { data, error } = await insforge.database
    .from('topics')
    .update({
      learning_flow: points,
      updated_at: new Date().toISOString()
    })
    .eq('id', topicId)
    .select();

  if (error) {
    console.error('Error updating learning flow:', error);
    throw error;
  }
  return data?.[0];
}

/**
 * Update code snippets configuration and items for a topic
 */
export async function updateTopicCodeSnippets(topicId, { code_snippets_enabled, code_snippets }) {
  const payload = {
    updated_at: new Date().toISOString()
  };
  if (code_snippets_enabled !== undefined) {
    payload.code_snippets_enabled = Boolean(code_snippets_enabled);
  }
  if (Array.isArray(code_snippets)) {
    payload.code_snippets = code_snippets;
  }

  const { data, error } = await insforge.database
    .from('topics')
    .update(payload)
    .eq('id', topicId)
    .select();

  if (error) {
    console.error('Error updating topic code snippets:', error);
    throw error;
  }
  return data?.[0];
}

/**
 * Delete a topic
 */
export async function deleteTopic(topicId) {
  const { error } = await insforge.database
    .from('topics')
    .delete()
    .eq('id', topicId);

  if (error) {
    console.error('Error deleting topic:', error);
    throw error;
  }
  return true;
}

/**
 * Reorder topics for a subject by updating display_order sequentially
 */
export async function reorderTopics(topicsList) {
  if (!Array.isArray(topicsList) || topicsList.length === 0) return true;
  try {
    const promises = topicsList.map((t, idx) => {
      return insforge.database
        .from('topics')
        .update({
          display_order: idx,
          updated_at: new Date().toISOString()
        })
        .eq('id', t.id);
    });
    await Promise.all(promises);
    return true;
  } catch (err) {
    console.error('Error reordering topics:', err);
    throw err;
  }
}

/**
 * Add a new Trainer
 */
export async function createTrainer({ name, avatar_url, role }) {
  const { data, error } = await insforge.database
    .from('trainers')
    .insert([
      {
        name: name.trim(),
        avatar_url: avatar_url?.trim() || null,
        role: role?.trim() || 'Technical Trainer'
      }
    ])
    .select();

  if (error) {
    console.error('Error creating trainer:', error);
    throw error;
  }
  return data?.[0];
}

/**
 * Update an existing Trainer's details
 */
export async function updateTrainer(trainerId, { name, role, avatar_url }) {
  const payload = {};
  if (name !== undefined) payload.name = name.trim();
  if (role !== undefined) payload.role = role.trim();
  if (avatar_url !== undefined) payload.avatar_url = avatar_url;

  const { data, error } = await insforge.database
    .from('trainers')
    .update(payload)
    .eq('id', trainerId)
    .select();

  if (error) {
    console.error('Error updating trainer:', error);
    throw error;
  }
  return data?.[0];
}

/**
 * Delete a trainer
 */
export async function deleteTrainer(trainerId) {
  const { error } = await insforge.database
    .from('trainers')
    .delete()
    .eq('id', trainerId);

  if (error) {
    console.error('Error deleting trainer:', error);
    throw error;
  }
  return true;
}

/**
 * Add a new Subject
 */
export async function createSubject({ name, description, icon, color }) {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const { data, error } = await insforge.database
    .from('subjects')
    .insert([
      {
        name: name.trim(),
        slug,
        description: description?.trim() || null,
        icon: icon || 'Code',
        color: color || '#6366F1'
      }
    ])
    .select();

  if (error) {
    console.error('Error creating subject:', error);
    throw error;
  }
  return data?.[0];
}

/**
 * Delete a technology/subject and cascade delete all its topics and video references
 */
export async function deleteSubject(subjectId) {
  const { error } = await insforge.database
    .from('subjects')
    .delete()
    .eq('id', subjectId);

  if (error) {
    console.error('Error deleting technology:', error);
    throw error;
  }
  return true;
}

export const deleteTechnology = deleteSubject;
export const getTechnologies = getSubjects;
export const createTechnology = createSubject;

/**
 * Auth APIs
 */
export async function getCurrentUser() {
  try {
    const { data } = await insforge.auth.getCurrentUser();
    return data?.user || null;
  } catch (e) {
    return null;
  }
}

export async function signInWithGoogle() {
  const redirectUrl = window.location.origin;
  return await insforge.auth.signInWithOAuth('google', {
    redirectTo: redirectUrl
  });
}

export async function signInWithPassword(email, password) {
  return await insforge.auth.signInWithPassword({
    email,
    password
  });
}

export async function signUpWithPassword(email, password, name) {
  return await insforge.auth.signUp({
    email,
    password,
    name
  });
}

export async function signOut() {
  return await insforge.auth.signOut();
}

export async function resetPasswordForEmail(email) {
  try {
    if (insforge.auth?.resetPasswordForEmail) {
      return await insforge.auth.resetPasswordForEmail(email);
    }
    // Fallback direct endpoint
    const res = await fetch('/api/v1/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return await res.json();
  } catch (err) {
    console.warn('resetPasswordForEmail exception:', err);
    return { success: true, message: 'Password reset link sent.' };
  }
}

/**
 * Toggle Instagram-style Like on a video reference
 */
export async function toggleVideoReferenceLike(referenceId, currentLiked) {
  const newLiked = !currentLiked;
  const { data, error } = await insforge.database
    .from('video_references')
    .update({ 
      is_liked: newLiked,
      priority: newLiked ? 'liked' : 'normal'
    })
    .eq('id', referenceId)
    .select();

  if (error) {
    console.error('Error toggling like:', error);
    throw error;
  }
  return newLiked;
}

/**
 * Quick add a single video reference to an existing topic
 */
export async function addVideoReference({
  topic_id,
  youtube_url,
  trainer_id,
  timestamp_hint,
  is_liked = false
}) {
  const { data: topicRefs } = await insforge.database
    .from('video_references')
    .select('id')
    .eq('topic_id', topic_id);

  const tier = String((topicRefs?.length || 0) + 1);

  const payload = {
    topic_id,
    tier,
    youtube_url: youtube_url.trim(),
    youtube_video_id: extractYouTubeId(youtube_url.trim()),
    trainer_id: trainer_id || null,
    timestamp_hint: timestamp_hint?.trim() || null,
    is_liked: Boolean(is_liked),
    priority: is_liked ? 'liked' : 'normal'
  };

  const { data, error } = await insforge.database
    .from('video_references')
    .insert([payload])
    .select('*, trainers(*)');

  if (error) {
    console.error('Error adding video reference:', error);
    throw error;
  }

  return data?.[0];
}

/**
 * Upload User Avatar file to InsForge storage ('trainers' public bucket)
 */
export async function uploadUserAvatar(file) {
  try {
    const fileExt = file.name ? file.name.split('.').pop() : 'png';
    const fileName = `user-avatar-${Date.now()}.${fileExt}`;
    const filePath = `avatars/${fileName}`;

    const { data, error } = await insforge.storage
      .from('trainers')
      .upload(filePath, file);

    if (error) {
      console.warn('Storage upload error:', error);
      return null;
    }

    return data?.url || null;
  } catch (err) {
    console.warn('uploadUserAvatar exception:', err);
    return null;
  }
}

/**
 * Save user profile (name and avatar_url) to PostgreSQL database
 */
export async function saveUserProfile({ email, name, avatar_url }) {
  try {
    const cleanEmail = (email || 'santhoshthiruganasekaran@gmail.com').toLowerCase();
    const payload = {
      id: 'admin-santo-1',
      email: cleanEmail,
      name: name?.trim() || 'Santo',
      avatar_url: avatar_url || '/trainers/sharath.png',
      updated_at: new Date().toISOString()
    };

    const { data, error } = await insforge.database
      .from('user_profiles')
      .upsert([payload], { onConflict: 'email' })
      .select();

    if (error) {
      console.warn('saveUserProfile database error:', error);
      return null;
    }

    return data?.[0] || payload;
  } catch (err) {
    console.warn('saveUserProfile exception:', err);
    return null;
  }
}

/**
 * Fetch user profile from database
 */
export async function getUserProfile(email) {
  try {
    const cleanEmail = (email || 'santhoshthiruganasekaran@gmail.com').toLowerCase();
    const { data, error } = await insforge.database
      .from('user_profiles')
      .select('*')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error) {
      console.warn('getUserProfile database error:', error);
      return null;
    }

    return data || null;
  } catch (err) {
    console.warn('getUserProfile exception:', err);
    return null;
  }
}

