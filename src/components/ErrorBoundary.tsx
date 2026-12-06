import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error.message };
  }

  override componentDidCatch(error: Error) {
    console.error('ErrorBoundary caught:', error);
  }

  override render() {
    if (this.state.hasError) {
      let friendly = 'حدث خطأ غير متوقع أثناء تشغيل التطبيق.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendly = `تعذر إتمام العملية (${parsed.operationType || 'data'}): يرجى التحقق من الصلاحيات أو المحاولة مجدداً.`;
        }
      } catch {
        // non-json error
      }

      return (
        <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6" dir="rtl">
          <div className="max-w-lg w-full bg-white border border-neutral-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-[#050505] border border-[#C9982D]/50 text-[#EDD5A4] flex items-center justify-center mx-auto mb-4 text-lg font-bold">
              !
            </div>
            <h2 className="text-xl font-bold text-[#050505] mb-2">تنبيه النظام</h2>
            <p className="text-sm text-neutral-600 leading-relaxed mb-6">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#050505] border border-[#C9982D] text-[#EDD5A4] hover:text-white text-sm font-medium rounded-lg hover:bg-[#141414] hover:border-[#E0B85A] transition-colors"
            >
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
