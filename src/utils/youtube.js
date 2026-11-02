/**
 * Utility functions for parsing and embedding YouTube links
 */

export function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return null;
  
  const trimmed = url.trim();
  
  // Direct 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  
  // Standard patterns: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID, youtube.com/embed/ID
  const patterns = [
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/))([\w-]{11})/,
    /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/
  ];

  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match) {
      const id = match[1] || match[7];
      if (id && id.length === 11) {
        return id;
      }
    }
  }

  return null;
}

export function getYouTubeThumbnail(videoId, quality = 'hq') {
  if (!videoId) return null;
  // Qualities: maxres (1280x720), hq (480x360), mq (320x180), default (120x90)
  if (quality === 'maxres') {
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  }
  if (quality === 'mq') {
    return `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
  }
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export function getYouTubeEmbedUrl(videoId, autoplay = 1) {
  if (!videoId) return '';
  return `https://www.youtube.com/embed/${videoId}?autoplay=${autoplay}&rel=0&modestbranding=1&playsinline=1`;
}

export function getYouTubeAppUrl(videoId, fallbackUrl) {
  if (!videoId) return fallbackUrl || '#';
  // Check user agent for mobile
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  if (isMobile) {
    // Standard web URL automatically opens the YouTube app on iOS & Android
    return `https://www.youtube.com/watch?v=${videoId}`;
  }
  return `https://www.youtube.com/watch?v=${videoId}`;
}
