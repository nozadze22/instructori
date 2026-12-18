export const INSTRUCTOR_SUPPORT_SUBJECT_PREFIX = '[Support · ინსტრუქტორი]';

export type ContactChannel = 'instructor_support' | 'public';

export function contactChannelFromSubject(subject: string): ContactChannel {
  return subject.trimStart().startsWith(INSTRUCTOR_SUPPORT_SUBJECT_PREFIX)
    ? 'instructor_support'
    : 'public';
}