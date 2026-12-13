import React from 'react';
import { Play, X } from 'lucide-react';

interface GuideModalProps {
  open: boolean;
  onClose: () => void;
  onStartDemo: () => void;
}

export const GuideModal: React.FC<GuideModalProps> = ({ open, onClose, onStartDemo }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[#222A32] border border-[#394550] text-[#E0E6EB] text-xs">
        {/* Title Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-[#1C232A] border-b border-[#394550]">
          <h2 className="text-[13px] font-semibold tracking-tight text-[#E0E6EB]">
            SmartClean 3D — Operator Information
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-[#9AA7B2] hover:text-[#E0E6EB] hover:bg-[#262F38] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Technical Summary Body */}
        <div className="p-4 space-y-3.5">
          <p className="text-[#9AA7B2] leading-relaxed">
            Automated three-stage industrial parts cleaning line digital twin. Parts are transported
            via conveyor <span className="font-mono text-[#E0E6EB]">M-001</span> through sequential
            or parallel processing stations under PLC interlock control.
          </p>

          {/* 3 Production Stages Technical Table */}
          <div className="border border-[#394550] bg-[#171C22]">
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-[#262F38] text-[#9AA7B2] border-b border-[#394550]">
                  <th className="py-1.5 px-2.5 font-semibold">Stage</th>
                  <th className="py-1.5 px-2 font-semibold">Equipment</th>
                  <th className="py-1.5 px-2.5 font-semibold text-right">Nominal Setpoint</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#394550] font-mono">
                <tr>
                  <td className="py-1.5 px-2.5 font-sans font-medium text-[#E0E6EB]">
                    1. Yuma / Washing
                  </td>
                  <td className="py-1.5 px-2 text-[#9AA7B2]">P-101, TK-101</td>
                  <td className="py-1.5 px-2.5 text-right text-[#E0E6EB]">10 s / 40 °C</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 font-sans font-medium text-[#E0E6EB]">
                    2. Durulama / Rinsing
                  </td>
                  <td className="py-1.5 px-2 text-[#9AA7B2]">SV-201, TK-201</td>
                  <td className="py-1.5 px-2.5 text-right text-[#E0E6EB]">6 s / 25 °C</td>
                </tr>
                <tr>
                  <td className="py-1.5 px-2.5 font-sans font-medium text-[#E0E6EB]">
                    3. Qurutma / Drying
                  </td>
                  <td className="py-1.5 px-2 text-[#9AA7B2]">FN-301, HT-301</td>
                  <td className="py-1.5 px-2.5 text-right text-[#E0E6EB]">8 s / 60 °C</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Basic Operator Controls Reference */}
          <div className="border border-[#394550] bg-[#262F38] p-2.5 space-y-1 text-[11px]">
            <div className="text-[10px] uppercase tracking-wider font-semibold text-[#9AA7B2] mb-1">
              İdarəetmə / Operator Controls
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[#9AA7B2]">
              <div>
                <span className="font-mono text-[#E0E6EB]">START</span> — Begin production batch
              </div>
              <div>
                <span className="font-mono text-[#E0E6EB]">PAUSE / RESUME</span> — Hold & continue
              </div>
              <div>
                <span className="font-mono text-[#E0E6EB]">STOP / RESET</span> — Safe halt & clear
              </div>
              <div>
                <span className="font-mono text-[#E87A7A]">E-STOP</span> — Hard safety cutoff
              </div>
            </div>
            <div className="pt-1.5 mt-1 border-t border-[#394550] text-[10px] text-[#9AA7B2]">
              3D View: Drag to orbit, scroll to zoom, click any equipment for technical telemetry.
              Reopen this dialog anytime from the <span className="text-[#E0E6EB]">Help</span> button.
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-2.5 bg-[#1C232A] border-t border-[#394550] flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-[#262F38] hover:bg-[#2E3843] border border-[#394550] text-[#E0E6EB] text-xs font-medium transition-colors"
          >
            Close
          </button>
          <button
            onClick={onStartDemo}
            className="px-3.5 py-1.5 bg-[#245A3E] hover:bg-[#2C6D4B] border border-[#389E68] text-[#E0E6EB] text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Start Simulation</span>
          </button>
        </div>
      </div>
    </div>
  );
};
