import React from 'react';
import type { RandomEventChoice, RandomEventDef } from '../game/types';

interface RandomEventModalProps {
  event: RandomEventDef;
  onChoose: (choice: RandomEventChoice) => void;
}

export const RandomEventModal: React.FC<RandomEventModalProps> = ({ event, onChoose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] game-card bg-[#FAF6EC] overflow-hidden animate-pop-in">
        <div className="bg-[#EC1D7B] border-b-[3px] border-[#1E1B3A] px-4 py-3 text-white flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white border-2 border-[#1E1B3A] flex items-center justify-center text-3xl shadow-[0_2px_0_#1E1B3A] shrink-0">
            {event.icon}
          </div>
          <div>
            <p className="text-[10.5px] font-bold text-[#FFE066]">ঢাকার রাস্তার ঘটনা</p>
            <h3 className="font-display font-extrabold text-xl leading-tight">{event.title}</h3>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <p className="text-sm font-semibold text-[#1E1B3A] leading-relaxed bg-white border-2 border-[#1E1B3A]/15 rounded-xl p-3">
            {event.description}
          </p>

          <div className="space-y-2">
            {event.choices.map((c, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onChoose(c)}
                className={`game-btn-press w-full text-left px-3.5 py-2.5 rounded-xl border-[2.5px] border-[#1E1B3A] shadow-[0_3px_0_#1E1B3A] cursor-pointer transition-colors ${
                  idx === 0
                    ? 'bg-[#FFD43B] hover:bg-amber-300 text-[#1E1B3A]'
                    : 'bg-white hover:bg-indigo-50 text-[#1E1B3A]'
                }`}
              >
                <span className="block font-display font-extrabold text-[15px] leading-tight">
                  {c.label}
                </span>
                <span className="block text-[11px] font-bold text-slate-700 mt-0.5 tabular-nums">
                  {c.sublabel}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
