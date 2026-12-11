import React from 'react';
import { FinalReportResponse, FinalOutcome, FinalOutcomeCharacter } from '../types/game';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { RouteSimulationPanel } from './RouteSimulationPanel';

interface FinalReportProps {
  report: FinalReportResponse;
  onRestart: () => void;
}

const panelStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.025)',
  border: '1px solid var(--border-subtle)',
  borderRadius: '6px',
  padding: '1.25rem',
};

const smallLabelStyle: React.CSSProperties = {
  color: 'var(--text-muted)',
  fontSize: '0.75rem',
  letterSpacing: '0.04em',
};

function displayCount(value: number | null | undefined, total?: number): string {
  if (value === null || value === undefined) return 'Belirsiz';
  return total === undefined ? String(value) : `${value} / ${total}`;
}

function evacuationText(outcome: FinalOutcome): string {
  if (outcome.physical_evacuated_count !== null) {
    return displayCount(outcome.physical_evacuated_count, outcome.total_participants);
  }
  if (outcome.physical_evacuated_min > 0) {
    return `En az ${outcome.physical_evacuated_min} / ${outcome.total_participants}`;
  }
  return 'Belirsiz';
}

function personalEvacuation(value: boolean | null): string {
  if (value === true) return 'Fiziksel tahliye edildi';
  if (value === false) return 'Fiziksel tahliye edilmedi';
  return 'Fiziksel tahliyesi bilinmiyor';
}

function characterStatus(person: FinalOutcomeCharacter): string {
  const status = person.alive ? 'Hayatta' : 'Hayatta değil';
  const additions: string[] = [];
  if (person.injured) additions.push('yaralı');
  if (person.separated) additions.push('gruptan ayrılmış');
  return additions.length ? `${status} · ${additions.join(' · ')}` : status;
}

function MetricCard({ label, value, note, accent = '#38bdf8' }: {
  label: string;
  value: string | number;
  note?: string;
  accent?: string;
}) {
  return (
    <div style={{
      background: 'rgba(0,0,0,0.30)',
      padding: '1rem',
      borderRadius: '6px',
      border: '1px solid var(--border-subtle)',
    }}>
      <div style={smallLabelStyle} className="font-mono">{label}</div>
      <div style={{ fontSize: '1.7rem', fontWeight: 800, color: accent, marginTop: '0.25rem' }} className="font-mono">
        {value}
      </div>
      {note && <div style={{ fontSize: '0.73rem', color: 'var(--text-secondary)', marginTop: '0.35rem', lineHeight: 1.5 }}>{note}</div>}
    </div>
  );
}

function EndingOutcomeSection({ outcome }: { outcome: FinalOutcome }) {
  return (
    <section style={panelStyle}>
      <div style={{ color: '#67e8f9', fontWeight: 800, fontSize: '0.95rem', letterSpacing: '0.05em' }} className="font-mono">
        FİNAL SONUCU // KURTULUŞ ANALİZİ
      </div>
      <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6, fontSize: '0.83rem', marginTop: '0.6rem' }}>
        Fiziksel tahliye, simülasyonda hayatta olma ve bilincin korunması birbirinden farklı sonuçlardır.
        Oyuncu dahil toplam {outcome.total_participants} kişi değerlendirilir.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginTop: '1rem' }}>
        <MetricCard
          label="FİZİKSEL TAHLİYE"
          value={evacuationText(outcome)}
          accent="#34d399"
          note={outcome.physical_evacuated_count === null ? 'Kesin toplam bilinmiyor; belirtilen değer doğrulanmış alt sınırdır.' : 'Final anlatısından doğrulanan sayı.'}
        />
        <MetricCard
          label="SİMÜLASYONDA KALAN"
          value={displayCount(outcome.simulation_retained_count)}
          accent="#c4b5fd"
        />
        <MetricCard
          label="BİLİNCİ KORUNAN"
          value={displayCount(outcome.consciousness_preserved_count)}
          accent="#38bdf8"
        />
        <MetricCard
          label="GERİ DÖNDÜRÜLEMEZ KAYIP"
          value={displayCount(outcome.irreversibly_lost_count)}
          accent="#fb7185"
          note={outcome.irreversibly_lost_count === null ? "Bu son için kesin kayıp sayısı bilinmiyor." : undefined}
        />
      </div>

      {(outcome.official_records_missing_count !== null || outcome.identity_integrity !== 'unknown') && (
        <div style={{ marginTop: '0.8rem', fontSize: '0.78rem', lineHeight: 1.6, color: 'var(--text-secondary)' }}>
          {outcome.official_records_missing_count !== null && (
            <div>Resmî kaydı bulunamayan kişi: <strong style={{ color: '#f8fafc' }}>{outcome.official_records_missing_count}</strong></div>
          )}
          {outcome.identity_integrity === 'compromised' && <div>Bilinç / kimlik bütünlüğü: <strong style={{ color: '#fbbf24' }}>Bozulmuş</strong></div>}
          {outcome.identity_integrity === 'records_erased_or_unverified' && <div>Kimlik kayıtları: <strong style={{ color: '#fbbf24' }}>Silinmiş veya doğrulanamıyor</strong></div>}
        </div>
      )}

      <div style={{ marginTop: '1.3rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '1rem' }}>
        <h3 style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.86rem', margin: '0 0 0.75rem' }} className="font-mono">
          KARAKTER DURUMU // 6 ARKADAŞ + OYUNCU
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.6rem' }}>
          {outcome.characters.map((person) => (
            <div key={person.code} style={{ padding: '0.75rem', background: 'rgba(0,0,0,0.3)', borderRadius: '5px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ fontSize: '0.83rem', fontWeight: 700, color: '#e2e8f0' }}>{person.name}</div>
              <div style={{ marginTop: '0.3rem', fontSize: '0.77rem', color: 'var(--text-secondary)' }}>{characterStatus(person)}</div>
              <div style={{ marginTop: '0.3rem', fontSize: '0.74rem', color: person.physically_evacuated === true ? '#34d399' : '#a5b4fc' }}>
                {personalEvacuation(person.physically_evacuated)}
              </div>
            </div>
          ))}
          <div style={{ padding: '0.75rem', background: 'rgba(6,182,212,0.06)', borderRadius: '5px', border: '1px solid rgba(6,182,212,0.28)' }}>
            <div style={{ fontSize: '0.83rem', fontWeight: 700, color: '#67e8f9' }}>{outcome.player.name} (Oyuncu)</div>
            <div style={{ marginTop: '0.3rem', fontSize: '0.77rem', color: 'var(--text-secondary)' }}>
              Tahliye kararını veren katılımcı.
            </div>
            <div style={{ marginTop: '0.3rem', fontSize: '0.74rem', color: '#a5b4fc' }}>
              {personalEvacuation(outcome.player.physically_evacuated)}
            </div>
          </div>
        </div>
      </div>

      {outcome.decision_consequences.length > 0 && (
        <div style={{ marginTop: '1.25rem' }}>
          <h3 style={{ color: '#fbbf24', fontSize: '0.85rem', fontWeight: 700 }} className="font-mono">
            ÖNCEKİ KARARLARIN ETKİLERİ
          </h3>
          <ul style={{ margin: '0.6rem 0 0', paddingLeft: '1.25rem', color: 'var(--text-secondary)', fontSize: '0.81rem', lineHeight: 1.7 }}>
            {outcome.decision_consequences.map((note, index) => <li key={`${index}-${note}`}>{note}</li>)}
          </ul>
        </div>
      )}

      {outcome.notes.length > 0 && (
        <div style={{ marginTop: '1.1rem', padding: '0.9rem', borderLeft: '3px solid #38bdf8', background: 'rgba(56,189,248,0.04)' }}>
          <h3 style={{ color: 'var(--text-primary)', fontSize: '0.83rem', fontWeight: 700, margin: '0 0 0.6rem' }}>
            EDEN // FİNAL AÇIKLAMASI
          </h3>
          {outcome.notes.map((note, index) => (
            <p key={`${index}-${note}`} style={{ color: 'var(--text-secondary)', fontSize: '0.79rem', lineHeight: 1.65, margin: index ? '0.5rem 0 0' : 0 }}>
              {note}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}

export const FinalReport: React.FC<FinalReportProps> = ({ report, onRestart }) => {
  return (
    <div style={{ maxWidth: '920px', margin: '2rem auto', padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }} className="glass-panel">
      <div style={{ borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem' }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', letterSpacing: '0.1em' }} className="font-mono">
          EXIT_0 // NİHAİ SİMÜLASYON RAPORU & KARAR ANALİTİĞİ
        </div>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)', marginTop: '0.25rem' }}>
          {report.ending_title || 'SİMÜLASYON SONLANDI'}
        </h1>
        {report.ending_description && (
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem', lineHeight: 1.6, fontSize: '0.95rem' }}>
            {report.ending_description}
          </p>
        )}
        {report.status === 'GAME_OVER' && (
          <div style={{ color: '#fb7185', fontWeight: 700, marginTop: '0.7rem', fontSize: '0.85rem' }} className="font-mono">
            KRİTİK SİMÜLASYON HATASI // OYUN BAŞARISIZ
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.85rem' }}>
        <MetricCard label="TOPLAM KARAR" value={report.total_decisions} accent="#f8fafc" />
        <MetricCard label="KDS UYUM ORANI" value={`%${report.dss_adherence_percentage}`} note={`${report.recommendations_followed} Takip / ${report.recommendations_rejected} Red`} />
        <MetricCard label="ORTALAMA PİŞMANLIK" value={report.average_regret.toFixed(2)} accent={report.average_regret > 0.1 ? '#fbbf24' : '#34d399'} />
        <MetricCard
          label="HAYATTA OLAN YAN KARAKTERLER"
          value={`${report.surviving_characters_count} / ${report.total_characters_count}`}
          note="Simülasyondaki alive durumudur; fiziksel tahliye sayısı değildir."
          accent="#c4b5fd"
        />
      </div>

      {report.final_outcome ? (
        <EndingOutcomeSection outcome={report.final_outcome} />
      ) : (
        <div style={{ ...panelStyle, color: 'var(--text-secondary)', fontSize: '0.82rem', lineHeight: 1.5 }}>
          Ayrıntılı final sonuçları bu oturumda henüz üretilmedi. Backend tarafındaki
          <code style={{ margin: '0 0.3rem', color: '#67e8f9' }}>final_outcome</code>
          alanı kontrol edilmeli.
        </div>
      )}

      <section style={panelStyle}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem' }} className="font-mono">
          KULLANILAN KARAR DESTEK METOTLARI
        </h3>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          {Object.entries(report.method_usage_counts).map(([method, count]) => (
            <div key={method} style={{ background: 'rgba(0,0,0,0.4)', padding: '0.5rem 1rem', borderRadius: '4px', border: '1px solid var(--border-subtle)' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }} className="font-mono">{method}: </span>
              <span className="font-mono" style={{ fontWeight: 700, color: '#38bdf8' }}>{count} Sahne</span>
            </div>
          ))}
        </div>
      </section>

      <section style={panelStyle}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '0.75rem' }} className="font-mono">
          NİHAİ BAYES TEHDİT POSTERIORI
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {Object.entries(report.bayes_final_posterior).map(([hypothesis, probability]) => (
            <div key={hypothesis}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                <span style={{ color: 'var(--text-secondary)' }}>{hypothesis}</span>
                <span className="font-mono" style={{ fontWeight: 700, color: '#38bdf8' }}>%{Math.round(probability * 100)}</span>
              </div>
              <div className="gauge-track">
                <div className="gauge-fill" style={{ width: `${Math.round(probability * 100)}%`, background: '#38bdf8' }} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={panelStyle}>
        <RouteSimulationPanel key={report.session_id} sessionId={report.session_id} />
      </section>

      {report.highest_regret_decision && (
        <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', padding: '1rem', borderRadius: '6px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24', fontWeight: 700, fontSize: '0.85rem' }} className="font-mono">
            <AlertCircle size={16} /> EN YÜKSEK PİŞMANLIK SKORLU KARAR (#Sahne: {report.highest_regret_decision.scene_id})
          </div>
          <div style={{ fontSize: '0.85rem', color: '#fef08a', marginTop: '0.4rem' }}>
            Seçilen alternatifin model puanı ({report.highest_regret_decision.selected_score?.toFixed(2)}),
            EDEN'ın önerdiği puandan ({report.highest_regret_decision.recommended_score?.toFixed(2)}) düşüktü.
            (Pişmanlık Sapması: {report.highest_regret_decision.regret?.toFixed(2)})
          </div>
        </div>
      )}

      <div style={{ background: 'rgba(255,255,255,0.03)', borderLeft: '4px solid #0ea5e9', padding: '1rem', borderRadius: '4px', fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
        {report.academic_disclaimer}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <button
          onClick={onRestart}
          style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.65rem 1.5rem', background: '#0284c7', color: '#ffffff', borderRadius: '6px', fontSize: '0.9rem', fontWeight: 700, cursor: 'pointer' }}
        >
          <RotateCcw size={16} />
          YENİ SİMÜLASYON BAŞLAT
        </button>
      </div>
    </div>
  );
};
