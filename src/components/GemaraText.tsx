import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Volume2, Star, BookOpen } from 'lucide-react';
import { toast } from 'sonner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { removeNiqqud, useDictionary, type DictionaryWord } from '@/contexts/DictionaryContext';
import { isAudioEnabled } from '@/lib/audio';

const PREFIXES = ['ו', 'ד', 'ב', 'כ', 'ל', 'מ', 'ש', 'ה'];

/** Strip standard punctuation from the displayed Talmud text */
export const stripPunctuation = (s: string) =>
  s
    .replace(/[?,.:;!"״”“()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const speakWord = (word: string) => {
  if (!isAudioEnabled()) {
    toast.info('השמע כבוי בהגדרות');
    return;
  }
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'he-IL';
    u.rate = 0.85;
    synth.speak(u);
  } catch {
    /* noop */
  }
};

/** Letters-only normalization: drops niqqud and any non-Hebrew-letter character. */
export const normalizeKey = (s: string) =>
  removeNiqqud(s)
    .replace(/[^\u05D0-\u05EA\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Sugya-structure markers, coloured when "structure" highlighting is on. */
const STRUCT_GROUPS: [string, string, string[]][] = [
  ['קושיא', 'bg-amber-400/25 text-amber-900 dark:text-amber-200 ring-amber-400/40', ['מאימתי', 'מנא הני מילי', 'מנהני מילי', 'מיתיבי', 'ורמינהו', 'תא שמע', 'איתיביה', 'מתקיף לה', 'ואי תימא', 'מאי טעמא', 'היכי דמי', 'קשיא', 'תיובתא', 'למימרא', 'בעי', 'איבעיא להו']],
  ['תירוץ', 'bg-emerald-400/25 text-emerald-900 dark:text-emerald-200 ring-emerald-400/40', ['אלא אמר', 'הכי קאמר', 'לא צריכא', 'שמע מינה', 'לעולם', 'אמר ליה', 'תיקו', 'הלכתא', 'והלכתא', 'אלא']],
  ['מקור', 'bg-sky-400/25 text-sky-900 dark:text-sky-200 ring-sky-400/40', ['דתניא', 'כדתניא', 'תניא', 'כדתנן', 'תנן', 'דתנן', 'תנו רבנן', 'שנאמר', 'דכתיב', 'כדכתיב', 'אמר קרא', 'מתני']],
];
const STRUCT_MAP = new Map<string, string>();
STRUCT_GROUPS.forEach(([, cls, list]) => list.forEach((w) => STRUCT_MAP.set(w, cls)));
export const STRUCT_LEGEND = STRUCT_GROUPS.map(([label, cls]) => ({ label, cls }));

/** Max words in a multi-word dictionary phrase we try to match. */
const MAX_PHRASE_WORDS = 3;

export const useDictMap = () => {
  const { dictionary } = useDictionary();
  return useMemo(() => {
    const map = new Map<string, DictionaryWord>();
    dictionary.forEach((w) => {
      const key = normalizeKey(w.aramaic);
      if (key && !map.has(key)) map.set(key, w);
    });
    return map;
  }, [dictionary]);
};

export const useDictLookup = () => {
  const dictMap = useDictMap();

  return useMemo(
    () =>
      (token: string): DictionaryWord | undefined => {
        const clean = normalizeKey(token);
        if (!clean) return undefined;
        // Strict whole-word match only — never a substring of a longer word.
        if (!/^[\u05D0-\u05EA]+$/.test(clean)) return undefined;
        const direct0 = dictMap.get(clean);
        if (direct0) return direct0;
        if (clean.length > 2 && PREFIXES.includes(clean[0])) {
          const stripped = clean.slice(1);
          const direct = dictMap.get(stripped);
          if (direct) return direct;
        }
        return undefined;
      },
    [dictMap]
  );
};


const WordChip = ({
  token,
  entry,
  onSave,
  saved,
}: {
  token: string;
  entry?: DictionaryWord;
  onSave?: (entry: DictionaryWord) => void;
  saved: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  if (!entry) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <span role="button" tabIndex={0} className="cursor-default rounded-sm outline-none">
            {token}
          </span>
        </PopoverTrigger>
        <PopoverContent side="top" align="center" className="w-56 text-right text-xs text-muted-foreground">
          מילה זו תתווסף למילון האתר בהמשך 📝
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onMouseEnter={() => setOpen(true)}
          onMouseLeave={() => setOpen(false)}
          aria-label={`${token} — ${entry.hebrew}`}
          className="rounded-md px-0.5 -mx-0.5 transition-colors duration-300 outline-none focus-visible:ring-2 focus-visible:ring-ring bg-yellow-100 dark:bg-yellow-500/25 decoration-primary/40 underline decoration-dotted underline-offset-4"
        >
          {token}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        className="w-64 text-right"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="font-display text-lg font-bold text-foreground">{entry.aramaic}</p>
          {entry.type && (
            <span className="text-[10px] font-semibold bg-primary/10 text-primary rounded-full px-2 py-0.5 shrink-0">
              {entry.type}
            </span>
          )}
        </div>
        <p className="text-primary font-semibold text-sm mt-0.5">{entry.hebrew}</p>
        {entry.culturalContext && (
          <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{entry.culturalContext}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <button
            onClick={() => speakWord(entry.aramaic)}
            className="flex items-center gap-1 text-xs font-medium bg-secondary text-secondary-foreground rounded-full px-3 py-1.5 hover:bg-secondary/70 transition-colors"
            aria-label="השמעת המילה"
          >
            <Volume2 className="w-3.5 h-3.5" /> השמע 🔊
          </button>
          {onSave && (
            <button
              onClick={() => onSave(entry)}
              className={`flex items-center gap-1 text-xs font-medium rounded-full px-3 py-1.5 transition-colors ${
                saved ? 'bg-primary text-primary-foreground' : 'bg-accent text-accent-foreground hover:bg-accent/70'
              }`}
              aria-label="שמור למילון אישי"
            >
              <Star className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
              {saved ? 'נשמר' : 'שמור'}
            </button>
          )}
          <button
            onClick={() => navigate(`/translator?q=${encodeURIComponent(entry.aramaic)}`)}
            className="flex items-center gap-1 text-xs font-medium bg-primary/10 text-primary rounded-full px-3 py-1.5 hover:bg-primary/20 transition-colors w-full justify-center"
          >
            <BookOpen className="w-3.5 h-3.5" /> לצפייה במילון האתר 📖
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
};

interface GemaraTextProps {
  lines: string[];
  /** Study mode: highlights + tooltips. Test mode: plain text, no hints at all. */
  studyMode: boolean;
  onSave?: (entry: DictionaryWord) => void;
  savedWords?: string[];
  /** Keep the original punctuation (default: stripped). */
  punctuation?: boolean;
  /** Colour sugya-structure markers. */
  structure?: boolean;
}

const GemaraText = ({ lines, studyMode, onSave, savedWords = [], punctuation = false, structure = false }: GemaraTextProps) => {
  const lookup = useDictLookup();
  const dictMap = useDictMap();

  /** Greedy longest-match scan: multi-word phrases first, then strict whole words. */
  const renderLine = (line: string) => {
    const words = line.split(/\s+/).filter(Boolean);
    const nodes: JSX.Element[] = [];
    let i = 0;
    while (i < words.length) {
      let entry: DictionaryWord | undefined;
      let span = 1;
      if (structure) {
        let cls: string | undefined;
        for (let n = Math.min(MAX_PHRASE_WORDS, words.length - i); n >= 1 && !cls; n--) {
          cls = STRUCT_MAP.get(normalizeKey(words.slice(i, i + n).join(' ')));
          if (cls) span = n;
        }
        if (cls) {
          nodes.push(
            <span key={i} className={`rounded-md px-1 -mx-0.5 ring-1 font-semibold transition-colors duration-500 ${cls}`}>
              {words.slice(i, i + span).join(' ')}
            </span>
          );
          if (i + span < words.length) nodes.push(<span key={`s-${i}`}> </span>);
          i += span;
          continue;
        }
        span = 1;
      }
      for (let n = Math.min(MAX_PHRASE_WORDS, words.length - i); n >= 1; n--) {
        const phrase = words.slice(i, i + n).join(' ');
        const key = normalizeKey(phrase);
        const hit = n > 1 ? dictMap.get(key) : lookup(phrase);
        if (hit) {
          entry = hit;
          span = n;
          break;
        }
      }
      const token = words.slice(i, i + span).join(' ');
      nodes.push(
        <WordChip
          key={i}
          token={token}
          entry={entry}
          onSave={onSave}
          saved={entry ? savedWords.includes(entry.aramaic) : false}
        />
      );
      if (i + span < words.length) nodes.push(<span key={`s-${i}`}> </span>);
      i += span;
    }
    return nodes;
  };

  return (
    <div className="text-justify">
      {lines.map((raw, li) => {
        const line = punctuation ? raw.replace(/\s+/g, ' ').trim() : stripPunctuation(raw);
        if (!studyMode) {
          return (
            <p key={li} className="mb-4 leading-[2.2] text-lg md:text-xl font-display text-foreground select-none">
              {line}
            </p>
          );
        }
        return (
          <p key={li} className="mb-4 leading-[2.2] text-lg md:text-xl font-display text-foreground">
            {renderLine(line)}
          </p>
        );
      })}
    </div>
  );
};

export default GemaraText;
