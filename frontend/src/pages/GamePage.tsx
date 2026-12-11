import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GameSession, Scene, AnalysisResponse, DecisionLog, FinalReportResponse } from '../types/game';
import { api } from '../api/client';
import { HUD } from '../components/HUD';
import { SceneView } from '../components/SceneView';
import { EdenPanel } from '../components/EdenPanel';
import { InventoryPanel } from '../components/InventoryPanel';
import { EvidencePanel } from '../components/EvidencePanel';
import { DecisionHistory } from '../components/DecisionHistory';
import { DecisionImpactNotice } from '../components/DecisionImpact';
import { getDecisionImpacts, getShortImpacts, type DecisionImpact } from '../utils/decisionImpacts';
import { WhatIfPanel } from '../components/WhatIfPanel';
import { SensitivityPanel } from '../components/SensitivityPanel';
import { CharacterStatus } from '../components/CharacterStatus';
import { FinalReport } from '../components/FinalReport';
import { sfx } from '../utils/sfx';
import type { VisitedRoom } from '../components/ExplorationMap';
import { EndingScene, type TreatmentMoment } from '../components/SceneMoments';
import type { RescueMode } from '../components/StreetRescue';

interface GamePageProps {
  initialSession: GameSession;
  onRestartSession: () => void;
}

export const GamePage: React.FC<GamePageProps> = ({
  initialSession,
  onRestartSession,
}) => {
  const [session, setSession] = useState<GameSession>(initialSession);
  const [scene, setScene] = useState<Scene | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResponse | null>(null);
  const [lastOutcome, setLastOutcome] = useState<string | null>(null);
  const [impactNotice, setImpactNotice] = useState<DecisionImpact[]>([]);
  const [loadingDecision, setLoadingDecision] = useState<boolean>(false);
  const decisionPending = useRef(false);
  const [exitDirection, setExitDirection] = useState<'left' | 'right'>();
  const [treatment, setTreatment] = useState<TreatmentMoment>();
  const [rescueMode, setRescueMode] = useState<RescueMode>();
  const [showEnding, setShowEnding] = useState(false);
  const closeEnding = useCallback(() => setShowEnding(false), []);
  const [visitedRooms, setVisitedRooms] = useState<VisitedRoom[]>([]);
  const [decisionLogs, setDecisionLogs] = useState<DecisionLog[]>([]);
  const [finalReport, setFinalReport] = useState<FinalReportResponse | null>(null);

  // Modals state
  const [isEdenOpen, setIsEdenOpen] = useState<boolean>(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState<boolean>(false);
  const [isEvidenceOpen, setIsEvidenceOpen] = useState<boolean>(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [isCharactersOpen, setIsCharactersOpen] = useState<boolean>(false);
  const [isSensitivityOpen, setIsSensitivityOpen] = useState<boolean>(false);
  const [selectedWhatIfLog, setSelectedWhatIfLog] = useState<DecisionLog | null>(null);

  useEffect(() => {
    if (!impactNotice.length) return;
    const timer = window.setTimeout(() => setImpactNotice([]), 4200);
    return () => window.clearTimeout(timer);
  }, [impactNotice]);

  // Load current scene and background analysis
  const loadSceneAndAnalysis = async (sessId: string) => {
    try {
      const [curScene, history] = await Promise.all([
        api.getCurrentScene(sessId),
        api.getDecisionHistory(sessId).catch(() => null),
      ]);
      if (history) setVisitedRooms(history.logs.map(log => ({
        id: log.scene_id,
        title: log.scene_title ?? log.scene_id.replaceAll('_', ' '),
      })));
      setScene(curScene);
      if (curScene.is_ending) {
        setFinalReport(await api.getFinalReport(sessId));
        return;
      }

      // Auto-load analysis in background so recommendations are ready
      try {
        const dss = await api.getAnalysis(sessId);
        setAnalysis(dss);
        if (dss.dynamic_notice) {
          sfx.playAlert();
        }
      } catch (err) {
        setAnalysis(null);
      }
    } catch (err) {
      console.error('Failed to load scene', err);
    }
  };

  useEffect(() => {
    loadSceneAndAnalysis(session.id);
  }, [session.id]);

  // Keyboard navigation & accessibility
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const anyModalOpen =
        isEdenOpen ||
        isInventoryOpen ||
        isEvidenceOpen ||
        isHistoryOpen ||
        isCharactersOpen ||
        isSensitivityOpen ||
        !!selectedWhatIfLog;

      if (e.key === 'Escape') {
        setIsEdenOpen(false);
        setIsInventoryOpen(false);
        setIsEvidenceOpen(false);
        setIsHistoryOpen(false);
        setIsCharactersOpen(false);
        setIsSensitivityOpen(false);
        setSelectedWhatIfLog(null);
        return;
      }

      if (anyModalOpen) return;

      if (e.key === 'e' || e.key === 'E') {
        sfx.playEden();
        setIsEdenOpen((prev) => !prev);
        return;
      }
      if (e.key === 'i' || e.key === 'I') {
        sfx.playClick();
        setIsInventoryOpen((prev) => !prev);
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        sfx.playClick();
        setIsEvidenceOpen((prev) => !prev);
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        sfx.playClick();
        handleOpenHistory();
        return;
      }

      // Choice hotkeys: 1-5 or a-d
      if (scene && scene.choices && !loadingDecision) {
        let choiceIndex = -1;
        if (['1', '2', '3', '4', '5'].includes(e.key)) {
          choiceIndex = parseInt(e.key, 10) - 1;
        } else if (['a', 'b', 'c', 'd'].includes(e.key.toLowerCase())) {
          choiceIndex = e.key.toLowerCase().charCodeAt(0) - 97;
        }

        if (choiceIndex >= 0 && choiceIndex < scene.choices.length) {
          const targetChoice = scene.choices[choiceIndex];
          if (targetChoice.is_available !== false) {
            handleSelectChoice(targetChoice.id);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    scene,
    loadingDecision,
    isEdenOpen,
    isInventoryOpen,
    isEvidenceOpen,
    isHistoryOpen,
    isCharactersOpen,
    isSensitivityOpen,
    selectedWhatIfLog,
  ]);

  // Handle player choice
  const handleSelectChoice = async (choiceId: string) => {
    if (!scene || decisionPending.current) return;
    decisionPending.current = true;
    sfx.playSelect();
    setImpactNotice([]);
    setLoadingDecision(true);
    try {
      const res = await api.makeDecision(session.id, choiceId);
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (choiceId === 'med_use_kit' || choiceId === 'med_improvise') {
        const before = session.characters.find(person => person.code === 'aras');
        const after = res.session_state.characters.find(person => person.code === 'aras');
        if (before && after) {
          setTreatment({
            before: before.health,
            after: after.health,
            aid: choiceId === 'med_use_kit' ? 'kit' : 'bandage',
          });
          await new Promise<void>(resolve => window.setTimeout(resolve, reducedMotion ? 1000 : 1650));
          setTreatment(undefined);
        }
      }
      if (choiceId === 'cross_group_rescue' || choiceId === 'cross_quick_reach') {
        setRescueMode(choiceId === 'cross_group_rescue' ? 'group' : 'solo');
        await new Promise<void>(resolve => window.setTimeout(resolve, reducedMotion ? 500 : 1400));
        setRescueMode(undefined);
      } else if (res.next_scene.id !== scene.id && !reducedMotion) {
        const choiceIndex = scene.choices.findIndex(choice => choice.id === choiceId);
        setExitDirection(choiceIndex % 2 === 0 ? 'left' : 'right');
        await new Promise<void>(resolve => window.setTimeout(resolve, 480));
        setExitDirection(undefined);
      }
      setVisitedRooms(rooms => [...rooms, { id: scene.id, title: scene.title }]);
      setSession(res.session_state);
      setScene(res.next_scene);
      setLastOutcome(res.choice_outcome || null);
      setImpactNotice(getShortImpacts(getDecisionImpacts(session, res.session_state)));

      // Check if ending reached
      if (res.session_state.status === 'COMPLETED' || res.session_state.status === 'GAME_OVER' || res.next_scene.is_ending) {
        try {
          const report = await api.getFinalReport(session.id);
          setShowEnding(true);
          setFinalReport(report);
          sfx.playEden();
        } catch (e) {
          console.error('Failed to get final report', e);
        }
      } else {
        // Fetch new analysis for the next scene
        try {
          const dss = await api.getAnalysis(session.id);
          setAnalysis(dss);
          if (dss.dynamic_notice) {
            sfx.playAlert();
          }
        } catch {
          setAnalysis(null);
        }
      }
    } catch (err: any) {
      alert(`Karar uygulanamadı: ${err.message}`);
    } finally {
      decisionPending.current = false;
      setLoadingDecision(false);
    }
  };

  // Open Decision History and fetch logs
  const handleOpenHistory = async () => {
    sfx.playClick();
    try {
      const data = await api.getDecisionHistory(session.id);
      setDecisionLogs(data.logs);
      setIsHistoryOpen(true);
    } catch (e) {
      console.error('History load failed', e);
    }
  };

  // If game is completed, show FinalReport
  if (finalReport) {
    if (showEnding && scene) return (
      <>
        <EndingScene scene={scene} onComplete={closeEnding} />
        <DecisionImpactNotice impacts={impactNotice} />
      </>
    );
    return (
      <div style={{ position: 'relative', minHeight: '100vh', padding: '1rem' }}>
        <DecisionImpactNotice impacts={impactNotice} />
        <FinalReport
          report={finalReport}
          onRestart={onRestartSession}
        />
      </div>
    );
  }

  if (!scene) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }} className="font-mono">
        SİMÜLASYON BAĞLANTISI KURULUYOR...
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        minHeight: '100vh',
        gap: '1rem',
        padding: '1rem',
        position: 'relative',
        maxWidth: '1600px',
        margin: '0 auto',
      }}
    >

      <DecisionImpactNotice impacts={impactNotice} />

      {/* Main Scene View (approx 70% width on desktop) */}
      <SceneView
        scene={scene}
        characters={session.characters}
        hasFlashlight={session.items.some(item => item.code === 'flashlight')}
        devicePowered={session.evidence.some(item => item.code === 'repeated_service')}
        exitDirection={exitDirection}
        treatment={treatment}
        rescueMode={rescueMode}
        visitedRooms={visitedRooms}
        lastOutcome={lastOutcome}
        onSelectChoice={handleSelectChoice}
        edenRecommendation={analysis?.scene_id === scene.id ? analysis.recommended_choice_label : undefined}
        isLoading={loadingDecision}
      />

      {/* HUD Sidebar (approx 30% width on desktop) */}
      <HUD
        session={session}
        onOpenEden={() => setIsEdenOpen(true)}
        onOpenInventory={() => setIsInventoryOpen(true)}
        onOpenEvidence={() => setIsEvidenceOpen(true)}
        onOpenHistory={handleOpenHistory}
        onOpenCharacters={() => setIsCharactersOpen(true)}
      />

      {/* Modals */}
      <EdenPanel
        isOpen={isEdenOpen}
        onClose={() => setIsEdenOpen(false)}
        analysis={analysis}
        session={session}
        onOpenSensitivity={() => {
          setIsEdenOpen(false);
          setIsSensitivityOpen(true);
        }}
      />

      <InventoryPanel
        isOpen={isInventoryOpen}
        onClose={() => setIsInventoryOpen(false)}
        items={session.items}
      />

      <EvidencePanel
        isOpen={isEvidenceOpen}
        onClose={() => setIsEvidenceOpen(false)}
        evidence={session.evidence}
        posterior={session.bayes_posterior}
      />

      <DecisionHistory
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        logs={decisionLogs}
        onOpenWhatIf={(log) => setSelectedWhatIfLog(log)}
      />

      <WhatIfPanel
        isOpen={!!selectedWhatIfLog}
        onClose={() => setSelectedWhatIfLog(null)}
        decisionLog={selectedWhatIfLog}
        sessionId={session.id}
      />

      <SensitivityPanel
        isOpen={isSensitivityOpen}
        onClose={() => setIsSensitivityOpen(false)}
        sessionId={session.id}
        sceneId={scene.id}
        method={analysis?.method ?? scene.decision_method}
      />

      <CharacterStatus
        isOpen={isCharactersOpen}
        onClose={() => setIsCharactersOpen(false)}
        characters={session.characters}
      />
    </div>
  );
};
