import scrollImage from '@/assets/course/course-scroll.webp.asset.json';
import dialogueImage from '@/assets/course/course-dialogue.webp.asset.json';

export type CourseImage = 'scroll' | 'dialogue';
export const COURSE_IMAGES: Record<CourseImage, string> = {
  scroll: scrollImage.url,
  dialogue: dialogueImage.url,
};

export interface CourseWord {
  id: string;
  aramaic: string;
  hebrew: string;
  pronunciation: string;
  explanation: string;
  example: string;
}

interface LearnStep {
  id: string;
  type: 'learn';
  word: CourseWord;
  image?: CourseImage;
}

export interface ChoiceStep {
  id: string;
  type: 'choice';
  prompt: string;
  word: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface SwipeStep {
  id: string;
  type: 'swipe';
  prompt: string;
  word: string;
  proposedAnswer: string;
  isMatch: boolean;
  image: CourseImage;
  explanation: string;
}

export interface BuildStep {
  id: string;
  type: 'build';
  prompt: string;
  tokens: string[];
  correctAnswer: string;
  explanation: string;
}

export type LessonStep = LearnStep | ChoiceStep | SwipeStep | BuildStep;

export interface CourseLesson {
  id: string;
  unitId: string;
  title: string;
  subtitle: string;
  kind: 'lesson' | 'chest' | 'challenge';
  steps: LessonStep[];
}

export interface CourseUnit {
  id: string;
  number: number;
  title: string;
  description: string;
  image: CourseImage;
  words: CourseWord[];
  lessons: CourseLesson[];
}

export interface CourseAnswer {
  stepId: string;
  prompt: string;
  selectedAnswer: string;
  correctAnswer: string;
  explanation: string;
  correct: boolean;
}

const word = (
  id: string,
  aramaic: string,
  hebrew: string,
  pronunciation: string,
  explanation: string,
  example: string,
): CourseWord => ({ id, aramaic, hebrew, pronunciation, explanation, example });

const unitOneWords: CourseWord[] = [
  word('mai', 'מאי', 'מה', 'מַאי', 'מילת השאלה המרכזית בארמית. היא פותחת שאלה על פירוש, טעם או דין.', 'מאי טעמא? — מה הטעם?'),
  word('amar', 'אמר', 'אמר', 'אָמַר', 'פועל שמציג דברי חכם, פסוק או שיטה בתוך הסוגיה.', 'אמר רב — אמר רב.'),
  word('tama', 'טעמא', 'טעם / סיבה', 'טַעְמָא', 'הסיבה שבגללה נאמר הדין או הדעה.', 'מאי טעמא? — מה הסיבה?'),
  word('kra', 'קרא', 'פסוק', 'קְרָא', 'בגמרא המילה מתייחסת לרוב לפסוק המקרא המובא כמקור.', 'אמר קרא — אמר הפסוק.'),
  word('man', 'מאן', 'מי', 'מַאן', 'מילת שאלה שמבקשת לזהות אדם, חכם או בעל דעה.', 'מאן אמר? — מי אמר?'),
  word('menalan', 'מנלן', 'מניין לנו', 'מְנָלַן', 'שאלה שמבקשת את המקור או את הראיה לדין.', 'מנלן? — מניין לנו את הדין הזה?'),
  word('peshita', 'פשיטא', 'פשוט הוא', 'פְּשִׁיטָא', 'הגמרא מציינת שהדבר מובן מאליו ולכן אין צורך לשאול עליו.', 'פשיטא! — זה פשוט ומובן.'),
  word('hachi', 'הכי', 'כך', 'הָכִי', 'מילה שמצביעה על ניסוח, כוונה או מצב מסוים.', 'הכי קאמר — כך הוא אומר.'),
  word('baei', 'בעי', 'שואל / צריך', 'בְּעֵי', 'מילה רב־שימושית: לפעמים שואל, ולפעמים צריך או מבקש. ההקשר קובע.', 'בעי למימר — צריך לומר.'),
  word('tenan', 'תנן', 'שנינו במשנה', 'תְּנַן', 'פתיחה להבאת ראיה מן המשנה שלפנינו.', 'תנן — כך שנינו במשנה.'),
];

const unitTwoWords: CourseWord[] = [
  word('mai-tama', 'מאי טעמא', 'מה הטעם', 'מַאי טַעְמָא', 'שאלה שמחפשת את הסיבה לדין או לדעה.', 'מאי טעמא דרב? — מה הטעם של רב?'),
  word('mai-kamar', 'מאי קאמר', 'מה הוא אומר', 'מַאי קָאָמַר', 'בירור של כוונת החכם או משמעות המשפט.', 'מאי קאמר? — מה הוא באמת אומר?'),
  word('hachi-kamar', 'הכי קאמר', 'כך הוא אומר', 'הָכִי קָאָמַר', 'תשובה שמסבירה את כוונת הדברים בניסוח מסוים.', 'הכי קאמר — זו כוונתו.'),
  word('lo-kashya', 'לא קשיא', 'אין כאן קושיה', 'לָא קַשְׁיָא', 'פתרון המסיר סתירה לכאורה בין שני דברים.', 'לא קשיא — אין כאן סתירה.'),
  word('amar-kra', 'אמר קרא', 'אמר הפסוק', 'אָמַר קְרָא', 'הבאת פסוק כמקור או כראיה לדברי הגמרא.', 'אמר קרא — הפסוק מלמד אותנו.'),
  word('ibaet-eima', 'איבעית אימא', 'אם תרצה, אמור', 'אִיבַּעִית אֵימָא', 'פתיחה לתשובה נוספת או להסבר חלופי.', 'איבעית אימא — אפשר לומר גם כך.'),
];

const distractors = (current: CourseWord, pool: CourseWord[]) => {
  const start = Math.max(0, pool.findIndex((item) => item.id === current.id));
  const others = pool.filter((item) => item.id !== current.id && item.hebrew !== current.hebrew);
  return [...others.slice(start), ...others.slice(0, start)].slice(0, 3).map((item) => item.hebrew);
};

interface LessonOptions {
  introduce?: boolean;
  build?: Omit<BuildStep, 'id' | 'type'>;
  swipeWrong?: boolean;
}

const makeLesson = (
  unitId: string,
  id: string,
  title: string,
  subtitle: string,
  words: CourseWord[],
  pool: CourseWord[],
  image: CourseImage,
  kind: CourseLesson['kind'] = 'lesson',
  options: LessonOptions = {},
): CourseLesson => {
  const introduce = options.introduce ?? true;
  const learnSteps: LearnStep[] = introduce
    ? words.map((item, index) => ({
        id: `${id}-learn-${item.id}`,
        type: 'learn',
        word: item,
        image: index === 0 ? image : undefined,
      }))
    : [];

  const choiceSteps: ChoiceStep[] = words.map((item) => ({
    id: `${id}-choice-${item.id}`,
    type: 'choice',
    prompt: 'מה הפירוש של:',
    word: item.aramaic,
    options: [item.hebrew, ...distractors(item, pool)],
    correctAnswer: item.hebrew,
    explanation: `״${item.aramaic}״ פירושו ״${item.hebrew}״. ${item.explanation}`,
  }));

  const swipeWord = words[0];
  const wrongWord = pool.find((item) => item.id !== swipeWord.id && item.hebrew !== swipeWord.hebrew) ?? pool[0];
  const isMatch = !options.swipeWrong;
  const swipeStep: SwipeStep = {
    id: `${id}-swipe`,
    type: 'swipe',
    prompt: 'האם ההתאמה נכונה? גררו ימינה אם כן, שמאלה אם לא.',
    word: swipeWord.aramaic,
    proposedAnswer: isMatch ? swipeWord.hebrew : wrongWord.hebrew,
    isMatch,
    image,
    explanation: isMatch
      ? `נכון: ״${swipeWord.aramaic}״ הוא ״${swipeWord.hebrew}״.`
      : `ההתאמה אינה נכונה: ״${swipeWord.aramaic}״ פירושו ״${swipeWord.hebrew}״, ולא ״${wrongWord.hebrew}״.`,
  };

  const buildStep: BuildStep[] = options.build
    ? [{ ...options.build, id: `${id}-build`, type: 'build' }]
    : [];

  return {
    id,
    unitId,
    title,
    subtitle,
    kind,
    steps: [...learnSteps, ...choiceSteps, swipeStep, ...buildStep],
  };
};

const unitOneLessons: CourseLesson[] = [
  makeLesson('unit-1', 'u1-l1', 'המילים הראשונות', 'מאי ואמר — שאלה ודיבור', unitOneWords.slice(0, 2), unitOneWords, 'scroll'),
  makeLesson('unit-1', 'u1-l2', 'שאלה ומקור', 'טעמא וקרא', unitOneWords.slice(2, 4), unitOneWords, 'scroll', 'lesson', { swipeWrong: true }),
  makeLesson('unit-1', 'u1-l3', 'מי ומניין', 'מאן ומנלן', unitOneWords.slice(4, 6), unitOneWords, 'scroll'),
  makeLesson('unit-1', 'u1-l4', 'כך זה פשוט', 'פשיטא והכי', unitOneWords.slice(6, 8), unitOneWords, 'scroll', 'lesson', { swipeWrong: true }),
  makeLesson('unit-1', 'u1-l5', 'משנה ושאלה', 'בעי ותנן', unitOneWords.slice(8, 10), unitOneWords, 'scroll'),
  makeLesson('unit-1', 'u1-chest', 'תיבת אוצר', 'חזרה מהירה על ארבע מילים', [unitOneWords[0], unitOneWords[3], unitOneWords[5], unitOneWords[8]], unitOneWords, 'scroll', 'chest', { introduce: false, swipeWrong: true }),
  makeLesson('unit-1', 'u1-challenge', 'אתגר היחידה', 'חמש שאלות לפני היחידה הבאה', [unitOneWords[1], unitOneWords[2], unitOneWords[4], unitOneWords[6], unitOneWords[9]], unitOneWords, 'scroll', 'challenge', { introduce: false }),
];

const unitTwoLessons: CourseLesson[] = [
  makeLesson('unit-2', 'u2-l1', 'מה הטעם?', 'שואלים ומבהירים', unitTwoWords.slice(0, 2), unitTwoWords, 'dialogue', 'lesson', {
    build: { prompt: 'הרכיבו את הביטוי: מה הטעם?', tokens: ['טעמא', 'קאמר', 'מאי'], correctAnswer: 'מאי טעמא', explanation: 'מאי = מה, טעמא = טעם. יחד: מאי טעמא — מה הטעם.' },
  }),
  makeLesson('unit-2', 'u2-l2', 'כך פותרים קושיה', 'הכי קאמר ולא קשיא', unitTwoWords.slice(2, 4), unitTwoWords, 'dialogue', 'lesson', {
    swipeWrong: true,
    build: { prompt: 'הרכיבו את הביטוי: אין כאן קושיה', tokens: ['קשיא', 'הכי', 'לא'], correctAnswer: 'לא קשיא', explanation: 'לא = לא, קשיא = קושיה. יחד: לא קשיא — אין כאן קושיה.' },
  }),
  makeLesson('unit-2', 'u2-l3', 'פסוק וניסוח', 'אמר קרא ואיבעית אימא', unitTwoWords.slice(4, 6), unitTwoWords, 'dialogue', 'lesson', {
    build: { prompt: 'הרכיבו את הביטוי: אמר הפסוק', tokens: ['קרא', 'אימא', 'אמר'], correctAnswer: 'אמר קרא', explanation: 'אמר = אמר, קרא = פסוק. יחד: אמר קרא — אמר הפסוק.' },
  }),
  makeLesson('unit-2', 'u2-chest', 'תיבת אוצר', 'חזרה על ביטויי הסוגיה', [unitTwoWords[0], unitTwoWords[2], unitTwoWords[3], unitTwoWords[5]], unitTwoWords, 'dialogue', 'chest', { introduce: false, swipeWrong: true }),
  makeLesson('unit-2', 'u2-challenge', 'אתגר הסוגיה', 'הביטויים שכבר אפשר לזהות בגמרא', [unitTwoWords[1], unitTwoWords[2], unitTwoWords[3], unitTwoWords[4], unitTwoWords[5]], unitTwoWords, 'dialogue', 'challenge', { introduce: false }),
];

export const COURSE_UNITS: CourseUnit[] = [
  {
    id: 'unit-1',
    number: 1,
    title: 'עשרת המילים המרכזיות',
    description: 'צעד אחר צעד: מזהים, מתרגלים ומסמנים התקדמות.',
    image: 'scroll',
    words: unitOneWords,
    lessons: unitOneLessons,
  },
  {
    id: 'unit-2',
    number: 2,
    title: 'שאלות וחיבור משפטים בסוגיה',
    description: 'מהמילים שכבר למדתם — לביטויים שחוזרים בגמרא.',
    image: 'dialogue',
    words: unitTwoWords,
    lessons: unitTwoLessons,
  },
];

export const ALL_COURSE_LESSONS = COURSE_UNITS.flatMap((unit) => unit.lessons);
export const getCourseLesson = (id?: string) => ALL_COURSE_LESSONS.find((lesson) => lesson.id === id);

export const isLessonUnlocked = (lessonId: string, completed: Record<string, unknown>) => {
  const index = ALL_COURSE_LESSONS.findIndex((lesson) => lesson.id === lessonId);
  if (index < 0) return false;
  return index === 0 || Boolean(completed[ALL_COURSE_LESSONS[index - 1].id]);
};

export const getNextLesson = (lessonId: string) => {
  const index = ALL_COURSE_LESSONS.findIndex((lesson) => lesson.id === lessonId);
  return index >= 0 ? ALL_COURSE_LESSONS[index + 1] : undefined;
};

export const getLessonMistakes = (answers: CourseAnswer[]) => answers.filter((answer) => !answer.correct);
