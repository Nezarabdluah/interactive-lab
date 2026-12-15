import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      const isAr =
        typeof document !== 'undefined' &&
        document.documentElement.lang === 'ar';

      return (
        <div className="min-h-screen bg-[#050507] text-[#FAFAFA] flex items-center justify-center p-6">
          <div className="surface-card max-w-md w-full rounded-2xl p-8 text-center space-y-5">
            <div className="font-mono-tabular text-xs text-zinc-400 tracking-[0.12em]">
              QOR
            </div>
            <h1 className="font-display text-xl font-semibold text-white">
              {isAr
                ? 'حدث خطأ غير متوقع في عرض المحاكاة'
                : 'Something went wrong in the simulation'}
            </h1>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {isAr
                ? 'يمكنك إعادة تحميل الصفحة للعودة مباشرة إلى المعرض.'
                : 'Reload the page to restore the exhibition safely.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-[#FAFAFA] text-[#050507] text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
            >
              {isAr ? 'إعادة التحميل' : 'Reload Lab'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
