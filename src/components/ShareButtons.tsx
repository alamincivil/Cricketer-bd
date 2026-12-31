import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Copy,
  Facebook,
  FileText,
  Globe,
  ImageDown,
  MessageCircle,
  Send,
  Share2,
  Twitter,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';
import { Language } from '../i18n/translations';

interface ShareButtonsProps {
  title: string;
  url: string;
  playerName?: string;
  onOpenStatCard?: () => void;
}

type CopyMode = 'none' | 'link' | 'caption';

export default function ShareButtons({
  title,
  url,
  playerName,
  onOpenStatCard,
}: ShareButtonsProps) {
  const { lang, t } = useLanguage();
  const [shareLang, setShareLang] = useState<Language>(lang);
  const [copiedMode, setCopiedMode] = useState<CopyMode>('none');
  const [showPreview, setShowPreview] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setShareLang(lang);
  }, [lang]);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const displayName = playerName || title;
  const shareText =
    shareLang === 'bn'
      ? `Cricketer.bd-এ দেখুন ${displayName}`
      : `Check out ${displayName} on Cricketer.bd`;
  const fullMessage = `${shareText}\n${url}`;

  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(url);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const markCopied = (mode: Exclude<CopyMode, 'none'>) => {
    setCopiedMode(mode);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedMode('none');
      copyTimerRef.current = null;
    }, 2500);
  };

  const copyTextToClipboard = async (text: string, mode: Exclude<CopyMode, 'none'>) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        markCopied(mode);
        return;
      }
    } catch {
      // Fall through to legacy selection copy
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) markCopied(mode);
    } catch {
      // Ignore if clipboard access is blocked
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: displayName,
        text: shareText,
        url,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
    }
  };

  const shareLinks = [
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      href: `https://api.whatsapp.com/send?text=${encodedText}%20${encodedUrl}`,
      label: lang === 'bn' ? 'হোয়াটসঅ্যাপ' : 'WhatsApp',
      style:
        'bg-[#15803d] hover:bg-[#166534] text-white border border-transparent shadow-xs',
    },
    {
      name: 'Facebook',
      icon: Facebook,
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      label: lang === 'bn' ? 'ফেসবুক' : 'Facebook',
      style:
        'bg-[#1877F2] hover:bg-[#166FE5] text-white border border-transparent shadow-xs',
    },
    {
      name: 'Telegram',
      icon: Send,
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`,
      label: lang === 'bn' ? 'টেলিগ্রাম' : 'Telegram',
      style:
        'bg-[#0284c7] hover:bg-[#0369a1] text-white border border-transparent shadow-xs',
    },
    {
      name: 'Twitter',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      label: lang === 'bn' ? 'এক্স / টুইটার' : 'X / Twitter',
      style:
        'bg-gray-900 hover:bg-black text-white border border-transparent shadow-xs dark:border-slate-700',
    },
  ];

  return (
    <div className="mt-12 pt-8 border-t border-gray-100 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center space-x-2">
          <Share2 className="w-5 h-5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
          <h3 className="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-slate-100">
            {t.playerDetail.shareProfile}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/80 p-0.5"
            role="group"
            aria-label={lang === 'bn' ? 'শেয়ার ভাষা' : 'Share language'}
          >
            <span className="pl-2 pr-1 text-gray-400 dark:text-slate-500" aria-hidden="true">
              <Globe className="w-3.5 h-3.5" />
            </span>
            {(['en', 'bn'] as const).map((code) => {
              const active = shareLang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => setShareLang(code)}
                  aria-pressed={active}
                  className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-flag-500 text-white shadow-xs'
                      : 'text-gray-600 dark:text-slate-300 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {code === 'en' ? 'EN' : 'বাংলা'}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowPreview((prev) => !prev)}
            aria-expanded={showPreview}
            className="min-h-[36px] px-3 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-gray-600 dark:text-slate-300 hover:border-flag-500/50 dark:hover:border-emerald-500/60 inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>{lang === 'bn' ? 'বার্তা' : 'Preview'}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${showPreview ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="mb-4 rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800/60 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-slate-400 mb-1">
            {lang === 'bn' ? 'শেয়ার বার্তার প্রিভিউ' : 'Share message preview'}
          </p>
          <p className="text-xs text-gray-800 dark:text-slate-200 font-medium break-words">
            {shareText}
          </p>
          <p className="text-[11px] text-flag-600 dark:text-emerald-400 mt-1 break-all">
            {url}
          </p>
        </div>
      )}

      {onOpenStatCard && (
        <button
          type="button"
          onClick={onOpenStatCard}
          className="w-full mb-4 min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-flag-600 to-flag-500 hover:from-flag-700 hover:to-flag-600 text-white shadow-sm flex items-center justify-between gap-3 transition-all cursor-pointer group"
        >
          <span className="inline-flex items-center gap-2.5 min-w-0">
            <ImageDown className="w-5 h-5 text-flag-gold-400 shrink-0" aria-hidden="true" />
            <span className="text-left min-w-0">
              <span className="block text-xs sm:text-sm font-black uppercase tracking-wide truncate">
                {lang === 'bn'
                  ? 'কাস্টম স্ট্যাট কার্ড ডাউনলোড করুন'
                  : 'Customize & Download Stat Card'}
              </span>
              <span className="block text-[11px] font-medium text-white/80 truncate">
                {lang === 'bn'
                  ? 'থিম, ভাষা ও সাইজ নির্বাচন করুন (PNG / JPG / WebP)'
                  : 'Choose theme, language & size (PNG / JPG / WebP)'}
              </span>
            </span>
          </span>
          <ArrowUpRight
            className="w-4 h-4 shrink-0 opacity-85 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
            aria-hidden="true"
          />
        </button>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
        {shareLinks.map((link, index) => (
          <motion.a
            key={link.name}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.04 }}
            className={`min-h-[44px] flex items-center justify-between px-4 py-3 rounded-2xl transition-all group ${link.style}`}
          >
            <div className="flex items-center space-x-2 min-w-0">
              <link.icon
                className="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform"
                aria-hidden="true"
              />
              <span className="font-bold uppercase tracking-wider text-xs truncate">
                {link.label}
              </span>
            </div>
            <ArrowUpRight
              className="w-4 h-4 shrink-0 opacity-75 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
              aria-hidden="true"
            />
          </motion.a>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => void copyTextToClipboard(url, 'link')}
          aria-live="polite"
          className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
            copiedMode === 'link'
              ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-400 text-flag-600 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
          }`}
        >
          {copiedMode === 'link' ? (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span className="font-bold uppercase tracking-wider text-xs truncate">
            {copiedMode === 'link' ? t.playerDetail.linkCopied : t.playerDetail.copyLink}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void copyTextToClipboard(fullMessage, 'caption')}
          aria-live="polite"
          className={`min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
            copiedMode === 'caption'
              ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-400 text-flag-600 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-600 dark:hover:text-emerald-400'
          }`}
        >
          {copiedMode === 'caption' ? (
            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span className="font-bold uppercase tracking-wider text-xs truncate">
            {copiedMode === 'caption'
              ? lang === 'bn'
                ? 'ক্যাপশন কপি হয়েছে'
                : 'Caption copied'
              : lang === 'bn'
                ? 'ক্যাপশন + লিংক কপি'
                : 'Copy caption + link'}
          </span>
        </button>

        {canNativeShare && (
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            className="sm:col-span-2 lg:col-span-1 min-h-[44px] flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-flag-500 hover:bg-flag-600 text-white font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.playerDetail.nativeShare}</span>
          </button>
        )}
      </div>
    </div>
  );
}
