import { SimulationSnapshot } from '../types/simulation';
import { formatSeconds, formatSimTime } from './calculations';
import { STATE_LABELS_AZ } from './i18nAz';

/**
 * Generates a clean, printable Azerbaijani Engineering Production Report (Save as PDF via browser print).
 */
export function openEngineeringPdfReport(snapshot: SimulationSnapshot): void {
  const { stats, metrics, config, logs, state } = snapshot;
  const nowStr = new Date().toLocaleString('az-AZ');

  const historyRows =
    stats.history.length === 0
      ? `<tr><td colspan="7" style="text-align:center;color:#64748b;">Hələ tamamlanmış istehsal dövrü yoxdur.</td></tr>`
      : stats.history
          .map(
            (c) => `
        <tr>
          <td>#${c.cycleNumber}</td>
          <td>${c.partSerial}</td>
          <td style="color:${c.status === 'SUCCESS' ? '#059669' : '#dc2626'};font-weight:bold;">
            ${c.status === 'SUCCESS' ? 'UĞURLU' : `XƏTALI (${c.faultReason ?? ''})`}
          </td>
          <td>${c.washTime.toFixed(1)} s</td>
          <td>${c.rinseTime.toFixed(1)} s</td>
          <td>${c.dryTime.toFixed(1)} s</td>
          <td>${c.totalDuration.toFixed(1)} s</td>
        </tr>`
          )
          .join('');

  const recentLogs = logs
    .slice(0, 15)
    .map(
      (l) => `
      <tr>
        <td>${formatSimTime(l.simTime)}</td>
        <td>${l.category}</td>
        <td>${l.source}</td>
        <td>${l.message}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="az">
<head>
  <meta charset="UTF-8" />
  <title>SmartClean 3D — Mühəndislik İstehsal Hesabatı</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; margin: 28px; font-size: 13px; }
    header { border-bottom: 2px solid #0284c7; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
    h1 { margin: 0; font-size: 22px; color: #0f172a; }
    h2 { margin: 18px 0 8px; font-size: 15px; color: #0369a1; border-left: 4px solid #0284c7; padding-left: 8px; }
    .meta { font-size: 11px; color: #475569; text-align: right; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 14px; }
    .card { border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px; background: #f8fafc; }
    .card .label { font-size: 11px; color: #64748b; }
    .card .val { font-size: 17px; font-weight: 700; margin-top: 3px; color: #0f172a; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background: #f1f5f9; font-weight: 600; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <header>
    <div>
      <h1>SmartClean 3D — Mühəndislik Hesabatı</h1>
      <div style="color:#475569;margin-top:4px;">Avtomatlaşdırılmış Sənaye Yuma, Yaxalama və Qurutma Rəqəmsal Əkizi</div>
    </div>
    <div class="meta">
      <div>Tarix: ${nowStr}</div>
      <div>Status: <strong>${STATE_LABELS_AZ[state]}</strong></div>
      <div>Rejim: ${config.operationMode === 'PARALLEL' ? 'Paralel Axın (3x)' : 'Ardıcıl (1x)'}</div>
    </div>
  </header>

  <div class="no-print" style="margin-bottom:14px;">
    <button onclick="window.print()" style="background:#0284c7;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;font-weight:600;">
      PDF kimi Yadda Saxla / Çap Et
    </button>
  </div>

  <h2>1. OEE və İstehsal Göstəriciləri</h2>
  <div class="grid">
    <div class="card"><div class="label">Ümumi OEE</div><div class="val">${stats.oee.oeePct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">Əlçatanlıq (Availability)</div><div class="val">${stats.oee.availabilityPct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">Məhsuldarlıq (Performance)</div><div class="val">${stats.oee.performancePct.toFixed(1)}%</div></div>
    <div class="card"><div class="label">Keyfiyyət (QC Quality)</div><div class="val">${stats.oee.qualityPct.toFixed(1)}%</div></div>
  </div>

  <div class="grid">
    <div class="card"><div class="label">Emal Edilən Detal</div><div class="val">${stats.processedParts} ədəd</div></div>
    <div class="card"><div class="label">Uğurlu / Xətalı</div><div class="val">${stats.successfulCycles} / ${stats.failedCycles}</div></div>
    <div class="card"><div class="label">Orta Dövr Müddəti</div><div class="val">${formatSeconds(stats.averageCycleDuration)}</div></div>
    <div class="card"><div class="label">QC Keçən / Rədd</div><div class="val">${stats.qcPassedCount} / ${stats.qcRejectedCount}</div></div>
  </div>

  <h2>2. Enerji, Su və Ekoloji Hesabat</h2>
  <div class="grid">
    <div class="card"><div class="label">Elektrik Sərfi</div><div class="val">${metrics.energy.totalEnergyKwh.toFixed(4)} kWh</div></div>
    <div class="card"><div class="label">Su Sərfi</div><div class="val">${metrics.energy.totalWaterLiters.toFixed(2)} L</div></div>
    <div class="card"><div class="label">Təxmini Xərc</div><div class="val">${metrics.energy.estimatedCostAzn.toFixed(4)} AZN</div></div>
    <div class="card"><div class="label">CO₂ Emissiyası</div><div class="val">${metrics.energy.co2Kg.toFixed(4)} kq</div></div>
  </div>

  <h2>3. İstehsal Dövrü Tarixçəsi</h2>
  <table>
    <thead>
      <tr>
        <th>Dövr</th>
        <th>Detal Seriyası</th>
        <th>Nəticə</th>
        <th>Yuma</th>
        <th>Yaxalama</th>
        <th>Qurutma</th>
        <th>Cəmi Müddət</th>
      </tr>
    </thead>
    <tbody>${historyRows}</tbody>
  </table>

  <h2>4. Son Sistem Hadisələri (15 qeyd)</h2>
  <table>
    <thead>
      <tr><th>Vaxt</th><th>Kateqoriya</th><th>Mənbə</th><th>Mesaj</th></tr>
    </thead>
    <tbody>${recentLogs}</tbody>
  </table>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=920,height=720');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}
