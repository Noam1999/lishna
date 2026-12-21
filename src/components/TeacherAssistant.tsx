import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { motion } from 'framer-motion';
import { Bot, Loader2, Send, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { haptic } from '@/lib/haptics';

type Msg = { role: 'user' | 'assistant'; content: string };

const QUICK = [
  'מי מהתלמידים צריך חיזוק, ולפי אילו נתונים?',
  'מה הממוצע ואחוז ההגשה בכיתה?',
  'איך אפשר להסביר קושיה בגמרא בצורה ברורה?',
];

const TeacherAssistant = ({ classId }: { classId: string }) => {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [left, setLeft] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadQuota = async () => {
    const { data } = await supabase.rpc('teacher_ai_quota');
    const quota = data as { ok?: boolean; chat_left?: number } | null;
    if (quota?.ok && typeof quota.chat_left === 'number') setLeft(quota.chat_left);
  };

  useEffect(() => { if (open) loadQuota(); }, [open]);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  const send = async (value: string) => {
    const question = value.trim();
    if (!question || loading || left === 0) return;
    haptic();
    const next: Msg[] = [...messages, { role: 'user' as const, content: question }].slice(-10);
    setMessages(next);
    setInput('');
    setError('');
    setLoading(true);
    const { data, error: invokeError } = await supabase.functions.invoke('teacher-ai', {
      body: { mode: 'chat', classId, messages: next },
    });
    let message = data?.error;
    if (!message && invokeError) {
      try { message = (await invokeError.context?.json())?.error; } catch { /* use fallback */ }
    }
    if (invokeError || message) {
      setMessages(messages);
      setInput(question);
      setError(message || 'שגיאה, נסה שוב');
      if (data?.usage?.chat_left === 0) setLeft(0);
    } else {
      setMessages([...next, { role: 'assistant', content: data.result }]);
      if (typeof data.usage?.chat_left === 'number') setLeft(data.usage.chat_left);
    }
    setLoading(false);
  };

  return (
    <>
      <motion.button
        type="button"
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => { haptic(); setOpen(true); }}
        className="fixed bottom-24 right-4 z-40 glass rounded-full h-14 pr-2.5 pl-5 flex items-center gap-2 shadow-soft animate-glass-float"
        aria-label="פתח את עוזר המורה"
      >
        <span className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </span>
        <span className="text-sm font-semibold">עוזר המורה</span>
      </motion.button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" dir="rtl" className="glass w-full sm:max-w-md p-0 flex flex-col gap-0 [&>button]:left-4 [&>button]:right-auto">
          <SheetHeader className="p-4 border-b border-border/50 text-right space-y-1">
            <SheetTitle className="flex items-center gap-2 font-display">
              <span className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center"><Bot className="w-4 h-4" /></span>
              עוזר המורה AI
            </SheetTitle>
            <SheetDescription className="text-xs">
              מנתח את נתוני הכיתה ועונה על שאלות הוראה וגמרא
              {left !== null && ` · נותרו ${left} שאלות היום`}
            </SheetDescription>
          </SheetHeader>

          <div className="px-4 py-3 flex flex-wrap gap-1.5 border-b border-border/50">
            {QUICK.map((q) => (
              <button key={q} type="button" disabled={loading || left === 0} onClick={() => send(q)}
                className="glass rounded-full px-3 py-1.5 text-xs hover:bg-primary/10 disabled:opacity-50">{q}</button>
            ))}
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {!messages.length && !loading && (
              <div className="text-center py-10 space-y-3">
                <motion.span initial={{ rotate: -8 }} animate={{ rotate: 0 }} className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center"><Sparkles className="w-7 h-7" /></motion.span>
                <p className="font-semibold">מה תרצה לדעת על הכיתה?</p>
                <p className="text-xs text-muted-foreground">אני רואה ממוצעים, הגשות ותוצאות תלמידים, וגם יכול לעזור בהבנת סוגיות ובתכנון שיעור.</p>
              </div>
            )}
            {messages.map((m, i) => m.role === 'user' ? (
              <div key={i} className="flex justify-start"><div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-3.5 py-2 text-sm">{m.content}</div></div>
            ) : (
              <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="prose prose-sm max-w-none text-foreground [&_h2]:text-primary [&_h2]:text-base [&_ul]:list-disc [&_ul]:pr-5 [&_ol]:pr-5 [&_p]:my-1 leading-relaxed"><ReactMarkdown>{m.content}</ReactMarkdown></motion.div>
            ))}
            {loading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="w-4 h-4 animate-spin text-primary" />בודק את נתוני הכיתה וחושב...</div>}
            {error && <p role="alert" className="text-sm text-destructive text-center">{error}</p>}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-3 border-t border-border/50 flex items-end gap-2">
            <Textarea value={input} onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder={left === 0 ? 'המכסה היומית נוצלה' : 'שאל על תלמיד, הכיתה או סוגיה...'}
              disabled={left === 0} className="glass-input min-h-[44px] max-h-32 resize-none text-sm" maxLength={1000} rows={1} />
            <button type="submit" disabled={loading || !input.trim() || left === 0}
              className="shrink-0 w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-50" aria-label="שלח שאלה">
              <Send className="w-4 h-4 -scale-x-100" />
            </button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default TeacherAssistant;
