import React from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Flame,
  Play,
  Sparkles,
  Waves,
  X,
} from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartDemo: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose, onStartDemo }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#111824] border border-cyan-500/40 rounded-xl shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#0d131d] border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">
              SmartClean 3D — Qısa İstifadə Bələdçisi
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Metal detalların avtomatik 3 mərhələli təmizləmə xəttinin 3D simulyasiyası
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Bağla"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* 3 Stages Visual Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="bg-sky-950/40 border border-sky-500/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-sky-300 font-bold mb-1">
                <Waves className="w-4 h-4" />
                1. Yuma (10 san)
              </div>
              <p className="text-slate-300 leading-relaxed">
                Detal 1-ci kameraya daxil olur, nasos işə düşür və 40°C təzyiqli su ilə yuyulur.
              </p>
            </div>
            <div className="bg-cyan-950/40 border border-cyan-500/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-cyan-300 font-bold mb-1">
                <Sparkles className="w-4 h-4" />
                2. Yaxalama (6 san)
              </div>
              <p className="text-slate-300 leading-relaxed">
                Təmiz su klapanı açılır, detal 25°C təmiz su dumanı ilə durulanır.
              </p>
            </div>
            <div className="bg-orange-950/40 border border-orange-500/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-orange-300 font-bold mb-1">
                <Flame className="w-4 h-4" />
                3. Qurutma (8 san)
              </div>
              <p className="text-slate-300 leading-relaxed">
                Ventilyatorlar və qızdırıcı işə düşür, detal 60°C isti hava ilə qurudulur.
              </p>
            </div>
          </div>

          {/* 3 Simple Steps */}
          <div className="space-y-2.5 bg-slate-900/70 border border-slate-800 rounded-lg p-3.5">
            <div className="text-[11px] uppercase tracking-wider text-cyan-400 font-semibold">
              Sistemdən necə istifadə etməli?
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 font-bold flex items-center justify-center shrink-0">
                1
              </span>
              <p className="text-slate-200 leading-relaxed">
                <strong className="text-white">Sol panel — İdarəetmə:</strong> Yaşıl{' '}
                <span className="text-emerald-300 font-semibold">BAŞLAT</span> düyməsinə basın.
                Prosesi daha tez izləmək üçün sürəti <span className="font-mono text-cyan-300">2x</span>{' '}
                və ya <span className="font-mono text-cyan-300">5x</span> seçə bilərsiniz. Qırmızı{' '}
                <span className="text-red-300 font-semibold">TƏCİLİ DAYANMA</span> təhlükə anında hər şeyi dərhal dayandırır.
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 border border-cyan-500/50 text-cyan-300 font-bold flex items-center justify-center shrink-0">
                2
              </span>
              <p className="text-slate-200 leading-relaxed">
                <strong className="text-white flex-inline items-center gap-1">
                  Mərkəz — 3D Zavod:
                </strong>{' '}
                Siçanla səhnəni fırlada, yaxınlaşdıra və ya yuxarıdakı kamera düymələri ilə{' '}
                <span className="text-cyan-300 font-semibold">Yuma / Yaxalama / Qurutma</span>{' '}
                kameralarına fokuslana bilərsiniz. İstənilən avadanlığa klikləsəniz, texniki pasportu açılır.
              </p>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/50 text-amber-300 font-bold flex items-center justify-center shrink-0">
                3
              </span>
              <p className="text-slate-200 leading-relaxed">
                <strong className="text-white">Aşağı və Sağ panellər:</strong> Sağda canlı su səviyyəsi,
                temperaturlar, mexanizmlər və sensorlar görünür. Aşağıda isə{' '}
                <span className="text-cyan-300">Proses İzləmə</span>,{' '}
                <span className="text-cyan-300">Statistika</span>,{' '}
                <span className="text-amber-300">Xəta Testi</span> (qəza ssenariləri) və{' '}
                <span className="text-emerald-300">Test Nəticələri</span> bölmələri yerləşir.
              </p>
            </div>
          </div>

          {/* Quick Tips */}
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              Kamera: Sol düymə fırladır, təkər yaxınlaşdırır
            </span>
            <span className="flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              Xəta yaradıb təhlükəsizlik kilidlərini sınaya bilərsiniz
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Sağ/Aşağı panelləri gizlədib 3D ekranı böyüdə bilərsiniz
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-[#0d131d] border-t border-slate-800 flex items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
          >
            Anladım, Özüm Baxım
          </button>
          <button
            onClick={onStartDemo}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/25 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Demo-nu İndi Başlat (2x Sürət)
          </button>
        </div>
      </div>
    </div>
  );
};
