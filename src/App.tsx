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
  Music,
  Mic,
  MicOff,
  RefreshCw,
  Gem,
} from 'lucide-react';
import type {
  AppData,
  JournalEntry,
  MeditationModeId,
  MeditationSession,
  MoodId,
  SoundscapePresetId,
  TabId,
} from './types';
import {
  exportAppData,
  loadAppData,
  parseImportedData,
  saveAppData,
} from './lib/storage';
import { SOUNDSCAPE_PRESETS, soundscape } from './lib/soundscape';
import { voiceGuide } from './lib/voiceGuide';
import HomeView from './views/HomeView';
import JournalView from './views/JournalView';
import MeditateView from './views/MeditateView';
import JourneyView from './views/JourneyView';
import HabitsView from './views/HabitsView';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [tab, setTab] = useState<TabId>('home');
  const [pendingMood, setPendingMood] = useState<MoodId | null>(null);
  const [pendingJournalDate, setPendingJournalDate] = useState<string | null>(null);
  const [pendingEditEntry, setPendingEditEntry] = useState<JournalEntry | null>(null);
  const [pendingMeditationMode, setPendingMeditationMode] = useState<MeditationModeId | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [updatingApp, setUpdatingApp] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  useEffect(() => {
    voiceGuide.onSpeakingChange((speaking) => {
      soundscape.setDucked(speaking);
    });
    return () => {
      voiceGuide.onSpeakingChange(null);
      voiceGuide.stop();
      soundscape.stop();
    };
  }, []);

  useEffect(() => {
    soundscape.setVolume(data.settings.soundscapeVolume);
  }, [data.settings.soundscapeVolume]);

  useEffect(() => {
    if (data.settings.soundscapeEnabled && data.settings.soundscapePreset !== 'silencio') {
      soundscape.start(data.settings.soundscapePreset, data.settings.soundscapeVolume);
    } else {
      soundscape.stop();
    }
  }, [data.settings.soundscapeEnabled, data.settings.soundscapePreset]);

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

  const handleToggleSoundscape = () => {
    const nextEnabled = !data.settings.soundscapeEnabled;
    const nextPreset: SoundscapePresetId =
      nextEnabled && data.settings.soundscapePreset === 'silencio'
        ? 'caverna'
        : data.settings.soundscapePreset;
    handleUpdateSettings({
      soundscapeEnabled: nextEnabled,
      soundscapePreset: nextPreset,
    });
    showToast(nextEnabled ? 'Trilha ambiente ligada.' : 'Trilha ambiente pausada.');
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
    a.download = `emerald-diary-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('JSON completo exportado (backup e análise por IA).');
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

  const handleForceUpdate = async () => {
    if (updatingApp) return;
    setUpdatingApp(true);
    showToast('Buscando versão mais recente...');
    try {
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          registrations.map(async (reg) => {
            try {
              await reg.update();
            } catch {
              // Ignore offline/network errors and still unregister
            }
            await reg.unregister();
          })
        );
      }
      if ('caches' in window) {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      }
    } catch {
      // Proceed to reload even if cache API is unavailable
    } finally {
      const url = new URL(window.location.href);
      url.searchParams.set('v', String(Date.now()));
      window.location.replace(url.toString());
    }
  };

  const isJourney = tab === 'journey';

  return (
    <div className={`app-shell ${isJourney ? 'app-shell--journey' : ''}`}>
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <header className={`top-bar ${isJourney ? 'top-bar--floating' : ''}`}>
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

        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className={`icon-btn ${
              data.settings.soundscapeEnabled && data.settings.soundscapePreset !== 'silencio'
                ? 'icon-btn--active'
                : ''
            }`}
            aria-label={
              data.settings.soundscapeEnabled
                ? 'Pausar trilha ambiente'
                : 'Tocar trilha ambiente'
            }
            onClick={handleToggleSoundscape}
          >
            <Music
              size={17}
              color={
                data.settings.soundscapeEnabled && data.settings.soundscapePreset !== 'silencio'
                  ? '#5eead4'
                  : undefined
              }
            />
          </button>

          <button
            type="button"
            className="icon-btn"
            aria-label="Ajustes e backup"
            onClick={() => setSettingsOpen(true)}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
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
            targetDate={pendingJournalDate}
            externalEditingEntry={pendingEditEntry}
            chimeEnabled={data.settings.chimeEnabled}
            onConsumeInitialMood={() => setPendingMood(null)}
            onConsumeTargetDate={() => setPendingJournalDate(null)}
            onConsumeExternalEdit={() => setPendingEditEntry(null)}
            onExportJson={handleExport}
            onSaveEntry={handleSaveEntry}
            onDeleteEntry={handleDeleteEntry}
          />
        )}

        {tab === 'meditate' && (
          <MeditateView
            settings={data.settings}
            initialMode={pendingMeditationMode}
            onConsumeInitialMode={() => setPendingMeditationMode(null)}
            onUpdateSettings={handleUpdateSettings}
            onSaveSession={handleSaveMeditation}
          />
        )}

        {tab === 'journey' && (
          <JourneyView
            entries={data.entries}
            meditations={data.meditations}
            onStartMode={(nextMode) => {
              setPendingMeditationMode(nextMode);
              setTab('meditate');
            }}
          />
        )}

        {tab === 'habits' && (
          <HabitsView
            entries={data.entries}
            meditations={data.meditations}
            onDeleteMeditation={handleDeleteMeditation}
            onWriteForDate={(dateKey) => {
              setPendingJournalDate(dateKey);
              setTab('journal');
            }}
            onEditEntry={(entry) => {
              setPendingEditEntry(entry);
              setTab('journal');
            }}
            onDeleteEntry={handleDeleteEntry}
          />
        )}
      </main>

      <nav className="bottom-dock" aria-label="Navegação principal">
        <button
          type="button"
          className={`dock-item ${tab === 'home' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('home')}
        >
          <Home size={18} strokeWidth={tab === 'home' ? 2.2 : 1.8} />
          <span>Início</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'journal' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('journal')}
        >
          <BookOpen size={18} strokeWidth={tab === 'journal' ? 2.2 : 1.8} />
          <span>Diário</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'meditate' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('meditate')}
        >
          <Wind size={18} strokeWidth={tab === 'meditate' ? 2.2 : 1.8} />
          <span>Meditar</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'journey' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('journey')}
        >
          <Gem size={18} strokeWidth={tab === 'journey' ? 2.2 : 1.8} />
          <span>Jornada</span>
        </button>

        <button
          type="button"
          className={`dock-item ${tab === 'habits' ? 'dock-item--active' : ''}`}
          onClick={() => setTab('habits')}
        >
          <CalendarHeart size={18} strokeWidth={tab === 'habits' ? 2.2 : 1.8} />
          <span>Ritmo</span>
        </button>
      </nav>

      {settingsOpen && (() => {
        const activeSoundscape =
          SOUNDSCAPE_PRESETS.find((p) => p.id === data.settings.soundscapePreset) ??
          SOUNDSCAPE_PRESETS[0];

        return (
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
              <div style={{ minWidth: 0 }}>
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

            <div className="glass-card stack-md" style={{ padding: 16 }}>
              <div className="settings-row">
                <div className="settings-row__lead">
                  <Music
                    size={18}
                    color={
                      data.settings.soundscapeEnabled &&
                      data.settings.soundscapePreset !== 'silencio'
                        ? '#5eead4'
                        : '#6f9587'
                    }
                  />
                  <div className="settings-row__text">
                    <div className="settings-row__title">Trilha ambiente</div>
                    <div className="micro-copy">
                      Toca no app inteiro ou durante a meditação (100% offline)
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm settings-row__action ${
                    data.settings.soundscapeEnabled &&
                    data.settings.soundscapePreset !== 'silencio'
                      ? 'btn--soft'
                      : 'btn--ghost'
                  }`}
                  onClick={handleToggleSoundscape}
                >
                  {data.settings.soundscapeEnabled &&
                  data.settings.soundscapePreset !== 'silencio'
                    ? 'Ligada'
                    : 'Pausada'}
                </button>
              </div>

              <div className="stack-sm" style={{ gap: 8 }}>
                <div className="pill-group pill-group--left">
                  {SOUNDSCAPE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className={`pill pill--compact ${
                        data.settings.soundscapePreset === preset.id ? 'pill--calm-active' : ''
                      }`}
                      onClick={() =>
                        handleUpdateSettings({
                          soundscapePreset: preset.id,
                          soundscapeEnabled: preset.id !== 'silencio',
                        })
                      }
                    >
                      {preset.shortLabel}
                    </button>
                  ))}
                </div>
                <p className="micro-copy" style={{ lineHeight: 1.45 }}>
                  {activeSoundscape.description}
                </p>
              </div>

              <label className="audio-slider-row">
                <span className="micro-copy">Volume da trilha</span>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={data.settings.soundscapeVolume}
                  onChange={(e) =>
                    handleUpdateSettings({ soundscapeVolume: Number(e.target.value) })
                  }
                  className="audio-slider"
                />
              </label>

              <div className="settings-divider" />

              <div className="settings-row">
                <div className="settings-row__lead">
                  {data.settings.voiceEnabled ? (
                    <Mic size={18} color="#7dd3fc" />
                  ) : (
                    <MicOff size={18} color="#6f9587" />
                  )}
                  <div className="settings-row__text">
                    <div className="settings-row__title">Voz guiada na meditação</div>
                    <div className="micro-copy">
                      Permite meditar de olhos fechados com fone
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm settings-row__action ${
                    data.settings.voiceEnabled ? 'btn--soft' : 'btn--ghost'
                  }`}
                  onClick={() =>
                    handleUpdateSettings({ voiceEnabled: !data.settings.voiceEnabled })
                  }
                >
                  {data.settings.voiceEnabled ? 'Ligada' : 'Muda'}
                </button>
              </div>

              {data.settings.voiceEnabled && (
                <label className="audio-slider-row">
                  <span className="micro-copy">Volume da voz</span>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.05}
                    value={data.settings.voiceVolume}
                    onChange={(e) =>
                      handleUpdateSettings({ voiceVolume: Number(e.target.value) })
                    }
                    className="audio-slider"
                  />
                </label>
              )}

              <div className="settings-divider" />

              <div className="settings-row">
                <div className="settings-row__lead">
                  {data.settings.chimeEnabled ? (
                    <Volume2 size={18} color="#5eead4" />
                  ) : (
                    <VolumeX size={18} color="#6f9587" />
                  )}
                  <div className="settings-row__text">
                    <div className="settings-row__title">Sino suave na meditação</div>
                    <div className="micro-copy">
                      Toca no início e ao finalizar cada pausa
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn--sm settings-row__action ${
                    data.settings.chimeEnabled ? 'btn--soft' : 'btn--ghost'
                  }`}
                  onClick={() =>
                    handleUpdateSettings({ chimeEnabled: !data.settings.chimeEnabled })
                  }
                >
                  {data.settings.chimeEnabled ? 'Ligado' : 'Mudo'}
                </button>
              </div>
            </div>

            <div className="glass-card stack-sm" style={{ padding: 16 }}>
              <div className="row" style={{ alignItems: 'center' }}>
                <Smartphone size={18} color="#7dd3fc" />
                <div className="settings-row__title">Instalar no celular (PWA)</div>
              </div>
              <p className="micro-copy" style={{ lineHeight: 1.55 }}>
                No Android (Chrome): toque em <strong>⋮ → Adicionar à tela inicial</strong>.
                No iPhone (Safari): toque em <strong>Compartilhar → Adicionar à Tela de Início</strong>.
              </p>
            </div>

            <div className="glass-card stack-sm" style={{ padding: 16 }}>
              <div className="settings-row">
                <div className="settings-row__lead">
                  <RefreshCw
                    size={17}
                    color="#5eead4"
                    className={updatingApp ? 'spin-slow' : undefined}
                  />
                  <div className="settings-row__text">
                    <div className="settings-row__title">Atualizar aplicativo</div>
                    <div className="micro-copy">
                      Limpa o cache e baixa a versão mais nova sem apagar seus registros
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--soft btn--sm settings-row__action"
                  disabled={updatingApp}
                  onClick={() => void handleForceUpdate()}
                >
                  {updatingApp ? 'Atualizando...' : 'Atualizar'}
                </button>
              </div>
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
                  <span>Exportar JSON</span>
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
        );
      })()}
    </div>
  );
}
