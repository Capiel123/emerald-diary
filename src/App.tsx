import { useEffect, useState } from 'react';
import {
  Download,
  Home,
  BookOpen,
  Wind,
  CalendarHeart,
  SlidersHorizontal,
  X,
  Upload,
  Smartphone,
  Volume2,
  VolumeX,
  Trash2,
} from 'lucide-react';
import type {
  AppData,
  JournalEntry,
  MeditationSession,
  MoodId,
  TabId,
} from './types';
import {
  exportAppData,
  loadAppData,
  parseImportedData,
  saveAppData,
} from './lib/storage';
import HomeView from './views/HomeView';
import JournalView from './views/JournalView';
import MeditateView from './views/MeditateView';
import HabitsView from './views/HabitsView';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [tab, setTab] = useState<TabId>('home');
  const [pendingMood, setPendingMood] = useState<MoodId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const showToast = (message: string) => {
    setToast(message);
    window.clearTimeout((window as unknown as { __emToast?: number }).__emToast);
    (window as unknown as { __emToast?: number }).__emToast = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  };

  const handleSaveEntry = (entry: JournalEntry) => {
    setData((prev) => {
      const exists = prev.entries.some((item) => item.id === entry.id);
      const nextEntries = exists
        ? prev.entries.map((item) => (item.id === entry.id ? entry : item))
        : [entry, ...prev.entries];
      return { ...prev, entries: nextEntries };
    });
    showToast('Página guardada com carinho.');
  };

  const handleDeleteEntry = (id: string) => {
    setData((prev) => ({
      ...prev,
      entries: prev.entries.filter((item) => item.id !== id),
    }));
    showToast('Registro removido.');
  };

  const handleSaveMeditation = (session: MeditationSession) => {
    setData((prev) => ({
      ...prev,
      meditations: [session, ...prev.meditations],
    }));
    showToast('Pausa registrada.');
  };

  const handleDeleteMeditation = (id: string) => {
    setData((prev) => ({
      ...prev,
      meditations: prev.meditations.filter((item) => item.id !== id),
    }));
    showToast('Sessão removida.');
  };

  const handleUpdateSettings = (partial: Partial<AppData['settings']>) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }));
  };

  const handleQuickMood = (mood: MoodId) => {
    setPendingMood(mood);
    setTab('journal');
  };

  const handleExport = () => {
    const json = exportAppData(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `emerald-diary-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup baixado.');
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedData(String(reader.result ?? ''));
      if (!parsed) {
        showToast('Arquivo inválido. Use um backup do Emerald.');
        return;
      }
      setData(parsed);
      setSettingsOpen(false);
      showToast('Backup restaurado.');
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleClearAll = () => {
    setData({
      version: 1,
      entries: [],
      meditations: [],
      settings: data.settings,
    });
    setConfirmReset(false);
    setSettingsOpen(false);
    showToast('Dados locais limpos.');
  };

  return (
    <div className="app-shell">
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <header className="top-bar">
        <div className="brand-mark">
          <div className="brand-gem" aria-hidden="true">
            <img
              src="./icons/emerald.svg"
              alt=""
              width={20}
              height={20}
              style={{ borderRadius: 5 }}
            />
          </div>
          <span className="brand-name">Emerald Diary</span>
        </div>

        <button
          type="button"
          className="icon-btn"
          aria-label="Ajustes e backup"
          onClick={() => setSettingsOpen(true)}
        >
          <SlidersHorizontal size={18} />
        </button>
      </header>

      <main style={{ flex: 1 }}>
        {tab === 'home' && (
          <HomeView
            entries={data.entries}
            meditations={data.meditations}
            onSelectMood={handleQuickMood}
            onOpenJournal={() => setTab('journal')}
            onOpenMeditate={() => setTab('meditate')}
            onOpenHabits={() => setTab('habits')}
          />
        )}

        {tab === 'journal' && (
          <JournalView
            entries={data.entries}
            initialMood={pendingMood}
            onConsumeInitialMood={() => setPendingMood(null)}
            onSaveEntry={handleSaveEntry}
            onDeleteEntry={handleDeleteEntry}
          />
        )}

        {tab === 'meditate' && (
          <MeditateView
            settings={data.settings}
            onUpdateSettings={handleUpdateSettings}
            onSaveSession={handleSaveMeditation}
          />
        )}

        {tab === 'habits' && (
          <HabitsView
            entries={data.entries}
            meditations={data.meditations}
            onDeleteMeditation={handleDeleteMeditation}
          />
        )}
      </main>

      <nav className="bottom-dock" aria-label="Navegação principal">
        <button
          type="button"
          className={`dock-item ${tab === 'home' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('home')}
        >
          <Home size={19} strokeWidth={tab === 'home' ? 2.2 : 1.8} />
          <span>Início</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'journal' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('journal')}
        >
          <BookOpen size={19} strokeWidth={tab === 'journal' ? 2.2 : 1.8} />
          <span>Diário</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'meditate' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('meditate')}
        >
          <Wind size={19} strokeWidth={tab === 'meditate' ? 2.2 : 1.8} />
          <span>Meditar</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'habits' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('habits')}
        >
          <CalendarHeart size={19} strokeWidth={tab === 'habits' ? 2.2 : 1.8} />
          <span>Jornada</span>
        </button>
      </nav>

      {settingsOpen && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Ajustes e backup"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSettingsOpen(false);
              setConfirmReset(false);
            }
          }}
        >
          <div className="sheet">
            <div className="sheet-header">
              <div>
                <p className="eyebrow">Preferências</p>
                <h2 className="section-title">Seu refúgio</h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                aria-label="Fechar"
                onClick={() => {
                  setSettingsOpen(false);
                  setConfirmReset(false);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="glass-card stack-sm" style={{ padding: 16 }}>
              <div className="row-between">
                <div className="row">
                  {data.settings.chimeEnabled ? (
                    <Volume2 size={18} color="#5eead4" />
                  ) : (
                    <VolumeX size={18} color="#6f9587" />
                  )}
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                      Sino suave na meditação
                    </div>
                    <div className="micro-copy">
                      Toca no início e ao finalizar cada pausa
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm ${data.settings.chimeEnabled ? 'btn--soft' : 'btn--ghost'}`}
                  onClick={() =>
                    handleUpdateSettings({ chimeEnabled: !data.settings.chimeEnabled })
                  }
                >
                  {data.settings.chimeEnabled ? 'Ligado' : 'Mudo'}
                </button>
              </div>
            </div>

            <div className="glass-card stack-sm" style={{ padding: 16 }}>
              <div className="row">
                <Smartphone size={18} color="#7dd3fc" />
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                  Instalar no celular (PWA)
                </div>
              </div>
              <p className="micro-copy" style={{ lineHeight: 1.55 }}>
                No Android (Chrome): toque em <strong>⋮ → Adicionar à tela inicial</strong>.
                No iPhone (Safari): toque em <strong>Compartilhar → Adicionar à Tela de Início</strong>.
              </p>
            </div>

            <div className="stack-sm">
              <div className="micro-copy">
                Seus registros ficam salvos só neste aparelho ({data.entries.length}{' '}
                {data.entries.length === 1 ? 'página' : 'páginas'} e {data.meditations.length}{' '}
                {data.meditations.length === 1 ? 'sessão' : 'sessões'}).
              </div>

              <div className="row">
                <button type="button" className="btn btn--ghost btn--full" onClick={handleExport}>
                  <Download size={16} />
                  <span>Exportar</span>
                </button>
                <label
                  className="btn btn--ghost btn--full"
                  style={{ cursor: 'pointer', textAlign: 'center' }}
                >
                  <Upload size={16} />
                  <span>Importar</span>
                  <input
                    type="file"
                    accept="application/json"
                    onChange={handleImportFile}
                    style={{ display: 'none' }}
                  />
                </label>
              </div>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                className="btn btn--danger-soft btn--sm"
                onClick={() => setConfirmReset(true)}
                style={{ alignSelf: 'flex-start' }}
              >
                <Trash2 size={14} />
                <span>Limpar dados locais</span>
              </button>
            ) : (
              <div className="glass-card stack-sm" style={{ padding: 14, borderColor: 'rgba(244,114,182,0.3)' }}>
                <p className="micro-copy" style={{ color: '#f9a8d4' }}>
                  Tem certeza? Isso apaga todas as páginas e sessões salvas neste dispositivo.
                </p>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn--danger-soft btn--sm"
                    onClick={handleClearAll}
                  >
                    Sim, limpar tudo
                  </button>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => setConfirmReset(false)}
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
