/**
 * Deep, smart search utility for Classico.
 * Matches across:
 * - Technology names and descriptions
 * - Topic titles, descriptions, and notes
 * - Interactive Class Flow / Prep Notes points
 * - Tagged trainers (names and roles)
 * - Video timestamp hints, notes, and metadata
 */

export function matchTopic(topic, query, subjectName = '') {
  if (!query || !query.trim()) {
    return { matches: true, type: null, snippet: null };
  }
  const q = query.trim().toLowerCase();

  // 1. Topic Title match
  if (topic.title && topic.title.toLowerCase().includes(q)) {
    return { matches: true, type: 'Title', snippet: topic.title };
  }

  // 2. Topic Description match
  if (topic.description && topic.description.toLowerCase().includes(q)) {
    return { matches: true, type: 'Description', snippet: topic.description };
  }

  // 3. Class Flow / Prep Notes points match
  if (Array.isArray(topic.learning_flow)) {
    const matchedPoint = topic.learning_flow.find(pt => 
      typeof pt === 'string' && pt.toLowerCase().includes(q)
    );
    if (matchedPoint) {
      return { matches: true, type: 'Class Flow', snippet: matchedPoint };
    }
  }

  // 4. Topic Notes match
  if (topic.notes && topic.notes.toLowerCase().includes(q)) {
    return { matches: true, type: 'Notes', snippet: topic.notes };
  }

  // 5. Video References match (Trainer name/role, timestamp hint, notes)
  if (Array.isArray(topic.video_references)) {
    for (const ref of topic.video_references) {
      const trainerName = ref.trainers?.name?.toLowerCase() || '';
      const trainerRole = ref.trainers?.role?.toLowerCase() || '';
      if (trainerName.includes(q)) {
        return { matches: true, type: 'Trainer', snippet: ref.trainers.name };
      }
      if (trainerRole.includes(q)) {
        return { matches: true, type: 'Trainer Role', snippet: ref.trainers.role };
      }
      if (ref.timestamp_hint && ref.timestamp_hint.toLowerCase().includes(q)) {
        return { matches: true, type: 'Timestamp', snippet: ref.timestamp_hint };
      }
      if (ref.notes && ref.notes.toLowerCase().includes(q)) {
        return { matches: true, type: 'Video Notes', snippet: ref.notes };
      }
    }
  }

  // 6. Parent Technology Name match
  if (subjectName && subjectName.toLowerCase().includes(q)) {
    return { matches: true, type: 'Technology', snippet: subjectName };
  }

  return { matches: false, type: null, snippet: null };
}

export function matchTechnology(technology, topics = [], query) {
  if (!query || !query.trim()) {
    const techTopics = topics.filter(t => t.subject_id === technology.id);
    return {
      matches: true,
      matchingTopics: techTopics,
      nameMatch: false,
      descMatch: false
    };
  }

  const q = query.trim().toLowerCase();
  const nameMatch = technology.name && technology.name.toLowerCase().includes(q);
  const descMatch = technology.description && technology.description.toLowerCase().includes(q);

  const techTopics = topics.filter(t => t.subject_id === technology.id);
  const matchingTopics = techTopics.filter(t => 
    matchTopic(t, q, technology.name).matches
  );

  const matches = Boolean(nameMatch || descMatch || matchingTopics.length > 0);

  return {
    matches,
    matchingTopics,
    nameMatch,
    descMatch
  };
}

/**
 * Returns comprehensive global search results grouped by category
 */
export function getGlobalSearchResults(subjects = [], topics = [], query = '') {
  if (!query || !query.trim()) {
    return { technologies: [], topics: [], totalCount: 0 };
  }

  const q = query.trim().toLowerCase();

  // 1. Matching Technologies
  const matchedTechnologies = subjects.filter(s => {
    const nameMatch = s.name && s.name.toLowerCase().includes(q);
    const descMatch = s.description && s.description.toLowerCase().includes(q);
    return nameMatch || descMatch;
  });

  // 2. Matching Topics
  const matchedTopics = [];
  for (const t of topics) {
    const parentTech = subjects.find(s => s.id === t.subject_id);
    const result = matchTopic(t, q, parentTech?.name || '');
    if (result.matches) {
      matchedTopics.push({
        topic: t,
        technology: parentTech,
        matchType: result.type,
        snippet: result.snippet
      });
    }
  }

  return {
    technologies: matchedTechnologies,
    topics: matchedTopics,
    totalCount: matchedTechnologies.length + matchedTopics.length
  };
}
