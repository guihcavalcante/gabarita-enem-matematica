import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Erro inesperado ao carregar esta seção.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary capturou erro:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F5] dark:bg-[#0E1117] text-[#17191F] dark:text-[#ECEFF4]">
          <div className="max-w-lg w-full bg-white dark:bg-[#161B24] border border-[#E4E2DA] dark:border-[#262D3B] rounded-xl p-8 space-y-4">
            <h1 className="text-2xl font-display font-semibold">
              Algo interrompeu sua sessão de estudo
            </h1>
            <p className="text-sm text-[#5B606E] dark:text-[#94A0B4] leading-relaxed">
              Seus dados locais continuam protegidos. Recarregue a página para retomar normalmente.
            </p>
            <p className="text-xs font-mono text-[#DC2626] dark:text-[#F87171] break-words bg-[#FAF9F5] dark:bg-[#0E1117] p-3 rounded-lg border border-[#E4E2DA] dark:border-[#262D3B]">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] rounded-lg transition-colors whitespace-nowrap"
            >
              Recarregar plataforma
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
