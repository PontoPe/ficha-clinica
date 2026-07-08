import { Component, ReactNode } from 'react';

interface Props { children: ReactNode }
interface State { hasError: boolean }

/**
 * Captura erros de renderização para evitar tela branca no meio do
 * preenchimento. O rascunho fica salvo no localStorage (TTL 12h), então
 * recarregar a página oferece "Retomar onde parei" — nada se perde.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    if (import.meta.env.DEV) console.error('[ErrorBoundary]', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="max-w-sm w-full bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center">
          <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6 text-amber-500">
              <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
            </svg>
          </div>
          <h1 className="text-base font-semibold text-slate-800 mb-1">Algo deu errado</h1>
          <p className="text-sm text-slate-500 leading-relaxed mb-4">
            Ocorreu um erro inesperado, mas <strong>suas respostas estão salvas neste
            dispositivo</strong>. Recarregue a página e escolha “Retomar onde parei”.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full bg-blue-700 text-white py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-800 transition-colors"
          >
            Recarregar página
          </button>
        </div>
      </div>
    );
  }
}
