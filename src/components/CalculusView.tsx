import React, { useState } from 'react';
import { Check, Info, Save } from 'lucide-react';
import { CALCULUS_MODULES } from '../data/curriculum';
import type { StoredCalculusProgress } from '../domain/studyEngine';
import { PdfPageCanvas } from './PdfPageCanvas';

interface CalculusViewProps {
  progressMap: Record<string, StoredCalculusProgress>;
  onSaveTopicProgress: (topicId: string, completed: boolean, note: string) => void;
}

export const CalculusView: React.FC<CalculusViewProps> = ({
  progressMap,
  onSaveTopicProgress,
}) => {
  const firstTopic = CALCULUS_MODULES[0].topics[0];
  const [selectedTopicId, setSelectedTopicId] = useState<string>(firstTopic.id);
  const [pdfPage, setPdfPage] = useState<number>(firstTopic.m3Page);
  const [noteDraft, setNoteDraft] = useState<string>(progressMap[firstTopic.id]?.note ?? '');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const allTopics = CALCULUS_MODULES.flatMap((m) =>
    m.topics.map((t) => ({ ...t, moduleTitle: m.title })),
  );
  const activeTopic = allTopics.find((t) => t.id === selectedTopicId) ?? allTopics[0];
  const activeProgress = progressMap[activeTopic.id];
  const completedCount = allTopics.filter((t) => progressMap[t.id]?.completed).length;

  const handleSelectTopic = (topicId: string, m3Page: number) => {
    setSelectedTopicId(topicId);
    setPdfPage(m3Page);
    setNoteDraft(progressMap[topicId]?.note ?? '');
    setSavedNotice(false);
  };

  const handleToggleCompleted = (topicId: string) => {
    const cur = progressMap[topicId];
    onSaveTopicProgress(topicId, !cur?.completed, cur?.note ?? '');
  };

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTopicProgress(activeTopic.id, Boolean(activeProgress?.completed), noteDraft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <p className="text-xs font-medium text-[#5B606E] dark:text-[#94A0B4] tabular-nums">
          Aba Opcional · Separada da Meta ENEM · {completedCount}/{allTopics.length} tópicos concluídos
        </p>
        <h1 className="text-3xl font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
          Cálculo Universitário (Parte II do Material 3)
        </h1>
        <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] max-w-3xl">
          Limites, Derivadas, Integrais e Séries organizados à parte para não misturar com seus indicadores de TRI do ENEM.
        </p>
      </div>

      {/* Transparent notice about Volume 01 of Material 4 */}
      <div className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 flex items-start gap-3 text-xs text-[#5B606E] dark:text-[#94A0B4]">
        <Info className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="font-semibold text-[#17191F] dark:text-[#ECEFF4]">Nota sobre o Livro das Respostas:</strong>{' '}
          o arquivo <span className="font-mono">01 - Livro respostas</span> enviado possui 330 páginas correspondendo ao Volume 01 completo (toda a Parte I de Pré-Cálculo usada no ENEM). Para esta Parte II de Cálculo Universitário, você tem acesso completo às páginas de exercícios do Material 3 (pp. 51–126), marcação de progresso e caderno pessoal sincronizado na nuvem.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left column: 4 Modules & Topic checklist */}
        <div className="xl:col-span-5 space-y-4">
          {CALCULUS_MODULES.map((mod) => (
            <section
              key={mod.id}
              className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 space-y-3"
            >
              <div>
                <p className="text-[11px] text-[#5B606E] dark:text-[#94A0B4]">{mod.subtitle}</p>
                <h2 className="text-base font-display font-semibold text-[#17191F] dark:text-[#ECEFF4]">
                  {mod.order}. {mod.title}
                </h2>
              </div>

              <div className="divide-y divide-[#E4E2DA]/70 dark:divide-[#262D3B]">
                {mod.topics.map((topic) => {
                  const done = Boolean(progressMap[topic.id]?.completed);
                  const active = selectedTopicId === topic.id;
                  return (
                    <div key={topic.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handleToggleCompleted(topic.id)}
                          aria-label={`Marcar "${topic.title}" como ${done ? 'não concluído' : 'concluído'}`}
                          className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            done
                              ? 'bg-[#059669] border-[#059669] text-white'
                              : 'border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117]'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectTopic(topic.id, topic.m3Page)}
                          className={`text-left text-xs truncate transition-colors ${
                            active
                              ? 'font-semibold text-[#1D4ED8] dark:text-[#93C5FD]'
                              : done
                                ? 'text-[#5B606E] dark:text-[#94A0B4] line-through'
                                : 'text-[#17191F] dark:text-[#ECEFF4] hover:text-[#1D4ED8]'
                          }`}
                        >
                          {topic.title}
                        </button>
                      </div>
                      <span className="text-[11px] font-mono text-[#5B606E] dark:text-[#94A0B4] tabular-nums shrink-0">
                        p. {topic.m3Page}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Right column: Material 3 PDF Viewer + Personal Notes */}
        <div className="xl:col-span-7 space-y-4">
          <PdfPageCanvas
            material="m3"
            page={pdfPage}
            onPageChange={setPdfPage}
            titleOverride={`Cálculo · ${activeTopic.title} (Material 3)`}
            compact
            testId="pdf-canvas-calculo"
          />

          <form
            onSubmit={handleSaveNote}
            className="bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="calc-note-textarea"
                className="text-xs font-semibold text-[#17191F] dark:text-[#ECEFF4]"
              >
                Caderno pessoal · {activeTopic.title}
              </label>
              {savedNotice && (
                <span className="text-xs font-medium text-[#059669] dark:text-[#34D399]">
                  Anotação salva
                </span>
              )}
            </div>
            <textarea
              id="calc-note-textarea"
              rows={3}
              maxLength={1500}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Anote teoremas, substituições que funcionaram ou dúvidas deste capítulo..."
              className="w-full text-xs rounded-lg border border-[#E4E2DA] dark:border-[#262D3B] bg-[#FAF9F5] dark:bg-[#0E1117] p-3 text-[#17191F] dark:text-[#ECEFF4]"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                Salvar anotação
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
