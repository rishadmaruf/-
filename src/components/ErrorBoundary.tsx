import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'অপ্রত্যাশিত সমস্যা হয়েছে' };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Kamla UI ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#15122B] text-white flex items-center justify-center p-5">
          <div className="w-full max-w-[360px] game-card bg-[#FAF6EC] text-[#1E1B3A] p-5 text-center space-y-3">
            <p className="text-4xl">🛺</p>
            <h2 className="font-display font-extrabold text-xl">একটু থেমে গেছে!</h2>
            <p className="text-xs text-slate-600 leading-snug">
              চিন্তা নেই, আপনার সেভ করা গেম নিরাপদ আছে। রিলোড করলেই আবার চালু হবে।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="game-btn-press w-full py-2.5 rounded-xl bg-[#FFD43B] border-2 border-[#1E1B3A] font-display font-extrabold text-sm cursor-pointer shadow-[0_2px_0_#1E1B3A]"
            >
              আবার চালু করুন
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
