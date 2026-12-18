import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, Home, RefreshCw, RotateCcw, ShieldAlert, Trash2, WifiOff } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { Translations } from '../i18n/translations';
import { ClassifiedError, classifyAppError, clearRecoverableCaches } from '../services/healthCheck';

interface RouteErrorBoundaryInnerProps {
  children: React.ReactNode;
  pathname: string;
  homePath: string;
  copy: Record<keyof Translations['errorRecovery'], string>;
}

interface RouteErrorBoundaryState {
  hasError: boolean;
  classified: ClassifiedError | null;
  clearing: boolean;
}

class RouteErrorBoundaryInner extends React.Component<
  RouteErrorBoundaryInnerProps,
  RouteErrorBoundaryState
> {
  constructor(props: RouteErrorBoundaryInnerProps) {
    super(props);
    this.state = { hasError: false, classified: null, clearing: false };
  }

  static getDerivedStateFromError(error: Error): RouteErrorBoundaryState {
    return {
      hasError: true,
      classified: classifyAppError(error),
      clearing: false,
    };
  }

  componentDidUpdate(prevProps: RouteErrorBoundaryInnerProps) {
    if (this.state.hasError && prevProps.pathname !== this.props.pathname) {
      this.setState({ hasError: false, classified: null, clearing: false });
    }
  }

  handleClearAndReload = async () => {
    this.setState({ clearing: true });
    await clearRecoverableCaches({ clearServiceWorkerCaches: true });
    window.location.reload();
  };

  render() {
    if (this.state.hasError && this.state.classified) {
      const { copy, homePath } = this.props;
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
        <div className="max-w-xl mx-auto px-4 py-16">
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl shadow-lg p-8 text-center">
            <div className="w-12 h-12 rounded-2xl bg-flag-50 dark:bg-emerald-950/60 text-flag-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-4">
              <Icon className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-black text-gray-900 dark:text-slate-100 tracking-tight mb-2">
              {titleMap[kind]}
            </h2>
            <p className="text-sm text-gray-600 dark:text-slate-300 leading-relaxed mb-6">{descMap[kind]}</p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => this.setState({ hasError: false, classified: null })}
                className="inline-flex items-center gap-2 px-4 py-2 bg-flag-500 text-white text-sm font-bold rounded-xl hover:bg-flag-600 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {copy.tryAgain}
              </button>

              {kind === 'chunk_load' ? (
                <button
                  type="button"
                  disabled={this.state.clearing}
                  onClick={() => void this.handleClearAndReload()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 text-sm font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                  {copy.clearCacheReload}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-200 text-sm font-bold rounded-xl hover:bg-gray-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  {copy.reloadApp}
                </button>
              )}

              <Link
                to={homePath}
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 text-sm font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Home className="w-4 h-4" aria-hidden="true" />
                {copy.goHome}
              </Link>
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

export default function RouteErrorBoundary({
  children,
  homePath = '/',
}: {
  children: React.ReactNode;
  homePath?: string;
}) {
  const location = useLocation();
  const { t } = useLanguage();

  return (
    <RouteErrorBoundaryInner
      pathname={location.pathname}
      homePath={homePath}
      copy={t.errorRecovery}
    >
      {children}
    </RouteErrorBoundaryInner>
  );
}
