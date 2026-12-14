import type { InstructorSupportCategory } from './dto/instructor-support.dto';
import { INSTRUCTOR_SUPPORT_SUBJECT_PREFIX } from './contact-channel';

const SUBJECT_KA: Record<InstructorSupportCategory, string> = {
  double_charge: 'გადახდა — ორმაგი ჩამოჭრა',
  package_not_active: 'პაკეტი არ გააქტიურდა',
  refund: 'თანხის დაბრუნება',
  subscription: 'გამოწერა / ავტომატური განახლება',
  technical: 'ტექნიკური პრობლემა',
  other: 'სხვა',
};

export function instructorSupportSubject(
  category: InstructorSupportCategory,
): string {
  return `${INSTRUCTOR_SUPPORT_SUBJECT_PREFIX} ${SUBJECT_KA[category]}`;
}