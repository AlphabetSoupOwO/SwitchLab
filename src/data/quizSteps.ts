import { QUIZ_STEPS_PART1 } from './quizStepsPart1';
import { QUIZ_STEPS_PART2 } from './quizStepsPart2';
import { QUIZ_STEPS_PART3 } from './quizStepsPart3';
import { QUIZ_STEPS_PART4 } from './quizStepsPart4';

export { DEFAULT_ANSWERS } from './quizStepsPart1';
export type { QuizOptionDef, QuizStepDef } from './quizStepsPart1';

export const QUIZ_STEPS = [
  ...QUIZ_STEPS_PART1,
  ...QUIZ_STEPS_PART2,
  ...QUIZ_STEPS_PART3,
  ...QUIZ_STEPS_PART4,
];
