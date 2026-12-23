import React, { useEffect, useRef, useState } from 'react';
import { Check, Link2, MessageCircle, Swords } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import {
  FriendChallengePayload,
  buildChallengeUrl,
  buildWhatsAppChallengeUrl,
} from '../utils/challengeLinks';

interface FriendChallengeActionsProps {
  payload: FriendChallengePayload;
  compact?: boolean;
  onShare?: () => void;
  variant?: 'default' | 'on-dark';
}

export default function FriendChallengeActions({
  payload,
  compact = false,
  onShare,
  variant = 'default',
}: FriendChallengeActionsProps) {
  const { lang } = useLanguage();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCopyChallengeLink = async () => {
    const url = buildChallengeUrl(payload);
    const markCopied = () => {
      setCopied(true);
      onShare?.();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2400);
    };

    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        markCopied();
        return;
      }
    } catch {
      // Fallback below
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      if (document.execCommand('copy')) markCopied();
      document.body.removeChild(ta);
    } catch {
      // Ignore copy failure
    }
  };

  const whatsappUrl = buildWhatsAppChallengeUrl(payload, lang);

  const linkBtnClass =
    variant === 'on-dark'
      ? copied
        ? 'bg-emerald-400 border-emerald-300 text-gray-950'
        : 'bg-white/15 hover:bg-white/25 border-white/25 text-white'
      : copied
        ? 'bg-emerald-600 border-emerald-600 text-white'
        : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400';

  const waBtnClass =
    variant === 'on-dark'
      ? 'bg-flag-gold-400 hover:bg-amber-300 text-gray-950'
      : 'bg-[#15803d] hover:bg-[#166534] text-white';

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onShare?.()}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${waBtnClass}`}
      >
        <Swords className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>
          {lang === 'bn'
            ? compact
              ? 'বন্ধুকে চ্যালেঞ্জ'
              : 'বন্ধুকে চ্যালেঞ্জ করুন'
            : compact
              ? 'Challenge Friend'
              : 'Challenge a Friend'}
        </span>
        <MessageCircle className="w-3.5 h-3.5 shrink-0 opacity-85" aria-hidden="true" />
      </a>

      <button
        type="button"
        onClick={() => void handleCopyChallengeLink()}
        className={`inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${linkBtnClass}`}
      >
        {copied ? (
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Link2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>
          {copied
            ? lang === 'bn'
              ? 'লিঙ্ক কপি হয়েছে'
              : 'Link Copied'
            : lang === 'bn'
              ? 'চ্যালেঞ্জ লিঙ্ক'
              : 'Copy Challenge Link'}
        </span>
      </button>
    </div>
  );
}
