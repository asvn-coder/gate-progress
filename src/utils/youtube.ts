export function buildYouTubeSearchUrl(topicName: string, teacherLabel: string): string {
  // Strip parenthetical channel note so YouTube query stays sharp and matches the exact template
  const cleanTeacher = teacherLabel.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  const query = `${topicName} by ${cleanTeacher} basic playlist`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function buildYouTubeQueryText(topicName: string, teacherLabel: string): string {
  const cleanTeacher = teacherLabel.replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  return `${topicName} by ${cleanTeacher} basic playlist`;
}
