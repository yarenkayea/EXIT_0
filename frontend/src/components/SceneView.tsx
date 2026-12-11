import React from 'react';
import { Scene, CharacterState } from '../types/game';
import { DialogueBox } from './DialogueBox';
import { ChoiceList } from './ChoiceList';
import { PixelCrew, type CrewReaction } from './PixelCrew';
import { PixelScene } from './PixelScene';
import { ExplorationMap, type VisitedRoom } from './ExplorationMap';
import { SceneHotspot } from './SceneHotspot';
import { TreatmentScene, type TreatmentMoment } from './SceneMoments';
import { StreetRescue, type RescueMode } from './StreetRescue';
import { RadioConsole } from './RadioConsole';

const crewReactions: Record<string, CrewReaction> = {
  school_bell_02: { code: 'lara', line: 'O… ben miyim?', tone: 'alert' },
  triage_cctv_02: { code: 'kerem', line: 'Bir kişi fazla.', tone: 'alert' },
  triage_injury_03: { code: 'selin', line: 'Aras, bacağını oynatma.', tone: 'care' },
  station_terminal_02: { code: 'kerem', line: 'Bir kayıt buldum.', tone: 'observe' },
  mall_01: { code: 'ece', line: 'İki anons birbiriyle çelişiyor.', tone: 'observe' },
  maintenance_01: { code: 'deniz', line: 'Ses borulardan geliyor.', tone: 'observe' },
};

interface SceneViewProps {
  scene: Scene;
  characters: CharacterState[];
  hasFlashlight: boolean;
  devicePowered: boolean;
  exitDirection?: 'left' | 'right';
  treatment?: TreatmentMoment;
  rescueMode?: RescueMode;
  visitedRooms: VisitedRoom[];
  lastOutcome?: string | null;
  onSelectChoice: (choiceId: string) => void;
  edenRecommendation?: string;
  isLoading?: boolean;
}

export const SceneView: React.FC<SceneViewProps> = ({
  scene,
  characters,
  hasFlashlight,
  devicePowered,
  exitDirection,
  treatment,
  rescueMode,
  visitedRooms,
  lastOutcome,
  onSelectChoice,
  edenRecommendation,
  isLoading = false,
}) => {
  const crossing = scene.id === 'city_crossing_02';
  const radioLink = scene.id === 'dispatch_booth' &&
    (scene.choices.find(choice => choice.id === 'dispatch_radio' && choice.is_available) ??
      scene.choices.find(choice => choice.id === 'dispatch_exchange' && choice.is_available));
  const anomaly = scene.id === 'school_bell_02' ? 'bell' :
    scene.id === 'triage_cctv_02' ? 'cctv' : undefined;
  const canSaveFootage = anomaly === 'cctv' &&
    scene.choices.some(choice => choice.id === 'cctv_log_evidence' && choice.is_available);
  const stationTerminal = scene.id === 'station_terminal_02' &&
    scene.choices.find(choice => choice.id === 'term_download_log' && choice.is_available);
  const stationPlatform = scene.id === 'station_01' ? 'platform' :
    scene.id === 'station_rush_03' ? 'collapse' : undefined;
  const maintenanceActions = scene.id === 'maintenance_01' ? {
    left: scene.choices.some(choice => choice.id === 'maint_trace_frequency' && choice.is_available)
      ? () => onSelectChoice('maint_trace_frequency') : undefined,
    right: scene.choices.some(choice => choice.id === 'maint_ignore_voices' && choice.is_available)
      ? () => onSelectChoice('maint_ignore_voices') : undefined,
  } : undefined;
  return (
    <div
      style={{
        position: 'relative',
        flex: 1,
        minHeight: 'calc(100vh - 2rem)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '1.5rem',
        borderRadius: '8px',
        overflow: 'hidden',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {/* Background procedural environment */}
      <div className={`scene-environment ${scene.background_key || 'env-orientation'}`} />

      {/* Main Narrative Content */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', width: '100%', maxWidth: '820px', margin: '0 auto', zIndex: 1 }}>
        <PixelScene key={scene.id} background={scene.background_key} flashlight={hasFlashlight}
          powered={devicePowered} exit={exitDirection} focus={Boolean(treatment || rescueMode)} crossing={crossing}
          explorable={!crossing && !scene.is_ending} controlsDisabled={isLoading}
          onInspectTerminal={stationTerminal ? () => onSelectChoice(stationTerminal.id) : undefined}
          stationPlatform={stationPlatform}
          maintenanceActions={maintenanceActions}
          anomaly={anomaly}
          onSaveEvidence={canSaveFootage ? () => onSelectChoice('cctv_log_evidence') : undefined}
          hotspot={<SceneHotspot key={scene.id} scene={scene} busy={isLoading} onSelect={onSelectChoice} />}>
          {crossing ? <StreetRescue mode={rescueMode} /> :
            treatment ? <TreatmentScene treatment={treatment} /> :
              <PixelCrew characters={characters} playerAlive moving={Boolean(exitDirection)}
                reaction={isLoading ? undefined : crewReactions[scene.id]} inScene />}
        </PixelScene>
        {radioLink && (
          <RadioConsole busy={isLoading} portable={radioLink.id === 'dispatch_radio'}
            onConnect={() => onSelectChoice(radioLink.id)} />
        )}
        <DialogueBox scene={scene} lastOutcome={lastOutcome}
          edenRecommendation={edenRecommendation}
          character={characters.find(person => scene.speaker?.toLocaleLowerCase('tr') === person.name.toLocaleLowerCase('tr'))} />
        <ExplorationMap visited={visitedRooms} current={{ id: scene.id, title: scene.title }} />
        <ChoiceList
          choices={scene.choices}
          onSelectChoice={onSelectChoice}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
};
