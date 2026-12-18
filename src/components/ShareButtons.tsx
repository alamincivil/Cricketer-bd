import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Copy,
  Facebook,
  MessageCircle,
  Share2,
  Twitter,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useLanguage } from '../contexts/LanguageContext';

interface ShareButtonsProps {
  title: string;
  url: string;
  playerName?: string;
}

export default function ShareButtons({ title, url, playerName }: ShareButtonsProps) {
  const { lang, t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const shareText =
    lang === 'bn'
      ? `Cricketer.bd-এ দেখুন ${playerName || title}`
      : `Check out ${playerName || title} on Cricketer.bd`;

  const encodedText = encodeURIComponent(shareText);
  const encodedUrl = encodeURIComponent(url);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const markCopied = () => {
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2500);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(url);
        markCopied();
        return;
      }
    } catch {
      // Fall through to legacy selection copy
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      if (ok) markCopied();
    } catch {
      // Ignore if clipboard access is blocked
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: playerName || title,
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
      name: 'Twitter',
      icon: Twitter,
      href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`,
      label: lang === 'bn' ? 'এক্স / টুইটার' : 'X / Twitter',
      style:
        'bg-gray-900 hover:bg-black text-white border border-transparent shadow-xs',
    },
  ];

  return (
    <div className="mt-12 pt-8 border-t border-gray-100 dark:border-slate-800">
      <div className="flex items-center space-x-2 mb-5">
        <Share2 className="w-5 h-5 text-flag-500 dark:text-emerald-400" aria-hidden="true" />
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-900 dark:text-slate-100">
          {t.playerDetail.shareProfile}
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shareLinks.map((link, index) => (
          <motion.a
            key={link.name}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`flex items-center justify-between px-4 py-3.5 rounded-2xl transition-all group ${link.style}`}
          >
            <div className="flex items-center space-x-2.5 min-w-0">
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

        <motion.button
          type="button"
          onClick={handleCopyLink}
          aria-live="polite"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className={`flex items-center justify-between px-4 py-3.5 rounded-2xl border transition-all cursor-pointer ${
            copied
              ? 'bg-flag-50 dark:bg-emerald-950/60 border-flag-500 dark:border-emerald-400 text-flag-500 dark:text-emerald-300'
              : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-200 hover:border-flag-500 dark:hover:border-emerald-400 hover:text-flag-500 dark:hover:text-emerald-400'
          }`}
        >
          <div className="flex items-center space-x-2.5 min-w-0">
            {copied ? (
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-bold uppercase tracking-wider text-xs truncate">
              {copied ? t.playerDetail.linkCopied : t.playerDetail.copyLink}
            </span>
          </div>
        </motion.button>

        {canNativeShare && (
          <motion.button
            type="button"
            onClick={handleNativeShare}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="sm:col-span-2 lg:col-span-4 flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-flag-500 hover:bg-flag-600 text-white font-bold uppercase tracking-wider text-xs transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.playerDetail.nativeShare}</span>
          </motion.button>
        )}
      </div>
    </div>
  );
}
