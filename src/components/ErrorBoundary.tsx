import React from 'react';
import { AlertTriangle, Home, RefreshCw, RotateCcw, ShieldAlert, Trash2, WifiOff } from 'lucide-react';
import { translations } from '../i18n/translations';
import { ClassifiedError, classifyAppError, clearRecoverableCaches } from '../services/healthCheck';

interface ErrorBoundaryState {
  hasError: boolean;
  classified: ClassifiedError | null;
  clearing: boolean;
}

function getSafeCopy() {
  try {
    const saved = localStorage.getItem('preferred_lang');
    return saved === 'bn' ? translations.bn.errorRecovery : translations.en.errorRecovery;
  } catch {
    return translations.en.errorRecovery;
  }
}

export default class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, classified: null, clearing: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      classified: classifyAppError(error),
      clearing: false,
    };
  }

  handleClearAndReload = async () => {
    this.setState({ clearing: true });
    await clearRecoverableCaches({ clearServiceWorkerCaches: true });
    window.location.reload();
  };

  handleReload = () => {
    try {
      sessionStorage.removeItem('cricketer_bd_lazy_reload');
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError && this.state.classified) {
      const copy = getSafeCopy();
      const { kind, detail, operationPath } = this.state.classified;

      const titleMap = {
        chunk_load: copy.titleChunk,
        network_offline: copy.titleOffline,
        firestore_permission: copy.titlePermission,
        unexpected: copy.titleUnexpected,
      } as const;

      const descMap = {
        chunk_load: copy.descChunk,
        network_offline: copy.descOffline,
        firestore_permission: copy.descPermission,
        unexpected: copy.descUnexpected,
      } as const;

      const Icon =
        kind === 'network_offline'
          ? WifiOff
          : kind === 'firestore_permission'
            ? ShieldAlert
            : AlertTriangle;

      return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-xl p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-5">
              <Icon className="w-7 h-7" aria-hidden="true" />
            </div>

            <h1 className="text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight mb-2">
              {titleMap[kind]}
            </h1>
            <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mb-6">{descMap[kind]}</p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-flag-500 text-white text-sm font-bold rounded-xl hover:bg-flag-600 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                {copy.reloadApp}
              </button>

              <button
                type="button"
                onClick={() => this.setState({ hasError: false, classified: null })}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 text-sm font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {copy.tryAgain}
              </button>

              <button
                type="button"
                disabled={this.state.clearing}
                onClick={() => void this.handleClearAndReload()}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-sm font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
                {copy.clearCacheReload}
              </button>

              <button
                type="button"
                onClick={() => window.location.assign('/')}
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-sm font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                {copy.goHome}
              </button>
            </div>

            <details className="mt-6 text-left bg-gray-50 dark:bg-slate-800/70 border border-gray-200 dark:border-slate-700 rounded-xl p-3 text-xs text-gray-500 dark:text-slate-400">
              <summary className="font-semibold text-gray-700 dark:text-slate-200 cursor-pointer">
                {copy.technicalDetails}
              </summary>
              <p className="mt-2 font-mono break-words text-[11px] text-gray-600 dark:text-slate-300">
                {operationPath ? `${operationPath}: ` : ''}
                {detail}
              </p>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
