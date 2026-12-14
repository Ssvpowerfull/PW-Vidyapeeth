import { useEffect, useState } from 'react';
import { api, ApiError } from '../api';
import { useI18n } from '../language';

type Usage = {
  enabled: boolean; days: number; startedAt: string | null; expiresAt: string | null;
  audioSeconds: number; audioLimitSeconds: number; analyses: number; analysisLimit: number;
  maxRecordingSeconds: number; expired: boolean; audioLimitReached: boolean; analysisLimitReached: boolean;
};

export function PilotUsageCard() {
  const { lang } = useI18n();
  const [usage, setUsage] = useState<Usage | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const te = lang === 'te';
  async function load() {
    setBusy(true);
    setError('');
    try {
      const { data } = await api<{ data: Usage }>('/pilot-usage');
      setUsage(data);
    } catch (err) {
      // A frontend preview may be deployed before the matching backend.
      if (!(err instanceof ApiError && err.status === 404)) setError(te ? 'వినియోగ సమాచారం అందుబాటులో లేదు.' : 'Usage information is currently unavailable.');
    } finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);
  if (!usage?.enabled && !error) return null;
  const minutes = (seconds: number) => (seconds / 60).toFixed(1);
  return (
    <section className="card stack">
      <div className="row-between">
        <h2>{te ? 'పైలట్ AI వినియోగం' : 'Pilot AI usage'}</h2>
        <button type="button" className="secondary" disabled={busy} onClick={() => void load()}>{te ? 'రిఫ్రెష్' : 'Refresh'}</button>
      </div>
      {error && <div className="banner danger" role="alert">{error}</div>}
      {usage?.enabled && <>
        {(usage.expired || usage.analysisLimitReached || usage.audioLimitReached) && <div className="banner danger" role="status">
          {te ? 'పైలట్ AI వినియోగ పరిమితి ముగిసింది. అడ్మిన్‌ను సంప్రదించండి.' : 'Pilot AI usage limit reached. Existing reports remain available.'}
        </div>}
        <div className="row-between"><span>{te ? 'ఆడియో నిమిషాలు' : 'Audio minutes reserved'}</span><strong>{minutes(usage.audioSeconds)} / {minutes(usage.audioLimitSeconds)}</strong></div>
        <progress aria-label="Audio usage" style={{width:'100%'}} value={Math.min(usage.audioSeconds,usage.audioLimitSeconds)} max={Math.max(1,usage.audioLimitSeconds)}/>
        <div className="row-between"><span>{te ? 'విశ్లేషణ అభ్యర్థనలు' : 'Analysis requests reserved'}</span><strong>{usage.analyses} / {usage.analysisLimit}</strong></div>
        <progress aria-label="Analysis usage" style={{width:'100%'}} value={Math.min(usage.analyses,usage.analysisLimit)} max={Math.max(1,usage.analysisLimit)}/>
        <p className="muted">{te ? 'ప్రతి రికార్డింగ్ గరిష్ట నిడివి:' : 'Maximum recording length:'} {minutes(usage.maxRecordingSeconds)} min · {usage.expiresAt ? (te ? 'ముగింపు: ' : 'Expires: ') + new Date(usage.expiresAt).toLocaleDateString(lang === 'te' ? 'te-IN' : 'en-IN') : (te ? 'మొదటి వినియోగంతో ప్రారంభం' : `${usage.days}-day period begins on first use`)}</p>
        <p className="muted">{te ? 'విఫలమైన API ప్రయత్నాలు కూడా పరిమితిలో లెక్కించబడవచ్చు.' : 'Attempts, including failed provider requests, reserve quota to avoid unexpected charges. Limits are shared across all counsellors.'}</p>
      </>}
    </section>
  );
}
