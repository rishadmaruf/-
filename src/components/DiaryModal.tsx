import React from 'react';
import { X, BookOpen } from 'lucide-react';
import type { GameLogEntry } from '../game/types';
import { formatTaka, toBn } from '../game/bn';

interface DiaryModalProps {
  logs: GameLogEntry[];
  onClose: () => void;
}

export const DiaryModal: React.FC<DiaryModalProps> = ({ logs, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#15122B]/80 backdrop-blur-sm flex items-center justify-center p-3">
      <div className="w-full max-w-[390px] max-h-[84dvh] rounded-[24px] border-[3px] border-[#1E1B3A] bg-[#FAF6EC] shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden animate-pop-in">
        <div className="bg-[#1E1B3A] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#FFD43B]" />
            <h2 className="font-display font-extrabold text-xl">আমার ডায়েরি</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto kamla-scroll flex-1">
          {logs.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-500">
              এখনো কোনো ঘটনা লেখা হয়নি।
            </div>
          ) : (
            <div className="border-l-[3px] border-[#2563EB] pl-3.5 space-y-3">
              {logs.map((entry) => {
                const isExpense = typeof entry.amountDelta === 'number' && entry.amountDelta < 0;
                const isGain = typeof entry.amountDelta === 'number' && entry.amountDelta > 0;

                return (
                  <div
                    key={entry.id}
                    className="relative bg-white border-2 border-[#1E1B3A]/15 rounded-2xl p-3 shadow-sm"
                  >
                    <span className="w-3 h-3 rounded-full bg-[#2563EB] border-2 border-[#FAF6EC] absolute -left-[22px] top-4" />
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                        দিন {toBn(entry.day)} · {entry.timeText}
                      </span>
                      {typeof entry.amountDelta === 'number' && entry.amountDelta !== 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold tabular-nums border ${
                            isExpense
                              ? 'bg-rose-50 border-rose-300 text-rose-700'
                              : isGain
                                ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                                : 'bg-slate-100 border-slate-300 text-slate-700'
                          }`}
                        >
                          {entry.amountDelta > 0 ? '+' : '-'}
                          {formatTaka(Math.abs(entry.amountDelta))}
                        </span>
                      )}
                    </div>
                    {entry.title && (
                      <h3 className="font-display font-extrabold text-sm text-[#1E1B3A] mt-1 leading-tight">
                        {entry.title}
                      </h3>
                    )}
                    <p className="text-xs text-slate-700 mt-0.5 leading-snug">{entry.text}</p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
