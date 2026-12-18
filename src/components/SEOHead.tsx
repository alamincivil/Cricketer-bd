import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { Player } from '../types/player';
import { useLanguage } from '../contexts/LanguageContext';
import {
  formatNumber,
  getLocalizedPlayerName,
  translateBirthPlace,
  translateDistrict,
  translateEraTag,
  translateRole,
} from '../i18n/translations';

interface SEOHeadProps {
  title?: string;
  description?: string;
  image?: string;
  article?: boolean;
  player?: Player;
  noIndex?: boolean;
}

const CANONICAL_BASE_URL = (
  (import.meta.env.VITE_SITE_URL as string | undefined) || 'https://cricketer.bd'
).replace(/\/+$/, '');

export default function SEOHead({
  title,
  description,
  image,
  article,
  player,
  noIndex = false,
}: SEOHeadProps) {
  const { pathname } = useLocation();
  const { lang } = useLanguage();
  const siteName = 'Cricketer.bd';
  const defaultDescription =
    lang === 'bn'
      ? 'বাংলাদেশের ক্রিকেটারদের জীবনী, ক্যারিয়ার পরিসংখ্যান ও ঐতিহাসিক অর্জনের পূর্ণাঙ্গ তথ্যভাণ্ডার।'
      : 'A comprehensive biography portal for Bangladesh cricketers, featuring career statistics, achievements, and personal stories.';
  const defaultImage = `${CANONICAL_BASE_URL}/og-stadium.jpg`;

  let finalDescription = description || defaultDescription;

  const localizedRole = player ? translateRole(player.role, lang) : '';
  const localizedDistrict = player?.district ? translateDistrict(player.district, lang) : '';
  const localizedEras = player
    ? player.eraTags.map((tag) => translateEraTag(tag, lang)).join(', ')
    : '';

  if (player) {
    const totalRuns = Object.values(player.statsSummary).reduce(
      (acc, curr) => acc + (curr?.runs || 0),
      0
    );
    const totalWickets = Object.values(player.statsSummary).reduce(
      (acc, curr) => acc + (curr?.wickets || 0),
      0
    );

    if (lang === 'bn') {
      const statsParts = [];
      if (totalRuns > 0) statsParts.push(`${formatNumber(totalRuns, 'bn')} রান`);
      if (totalWickets > 0) statsParts.push(`${formatNumber(totalWickets, 'bn')} উইকেট`);
      const statsString =
        statsParts.length > 0 ? `ক্যারিয়ার পরিসংখ্যান: ${statsParts.join(' ও ')}।` : '';
      const eraString = localizedEras ? ` সক্রিয় সময়কাল: ${localizedEras}।` : '';

      const localizedPlayerName = getLocalizedPlayerName(player, 'bn', 'full');
      finalDescription = `বাংলাদেশের ${localizedRole} ${localizedPlayerName}-এর ক্যারিয়ার জানুন। ${statsString}${eraString}`;
    } else {
      const statsParts = [];
      if (totalRuns > 0) statsParts.push(`${totalRuns.toLocaleString()} runs`);
      if (totalWickets > 0) statsParts.push(`${totalWickets.toLocaleString()} wickets`);
      const statsString = statsParts.length > 0 ? `Career stats: ${statsParts.join(' & ')}.` : '';

      finalDescription = `Discover the career of ${player.fullName}, a ${player.role} from Bangladesh. ${statsString} Active during the ${player.eraTags.join(', ')} era(s).`;
    }
  }

  const normalizedTitle = title?.includes(siteName)
    ? title
    : title
      ? `${title} | ${siteName}`
      : lang === 'bn'
        ? `${siteName} | বাংলাদেশ ক্রিকেটার্স বায়োগ্রাফি পোর্টাল`
        : `${siteName} | Bangladesh Cricketers Biography Portal`;

  const resolvedImage = image
    ? image.startsWith('/')
      ? `${CANONICAL_BASE_URL}${image}`
      : image
    : defaultImage;

  const canonicalUrl = `${CANONICAL_BASE_URL}${pathname}`;

  const seo = {
    title: normalizedTitle,
    description: finalDescription,
    image: resolvedImage,
    url: canonicalUrl,
  };

  const jsonLd = player
    ? {
        '@context': 'https://schema.org',
        '@type': 'Person',
        inLanguage: lang,
        name: getLocalizedPlayerName(player, lang, 'full'),
        alternateName: getLocalizedPlayerName(player, lang, 'short'),
        birthDate: player.dob || undefined,
        birthPlace:
          lang === 'bn'
            ? translateBirthPlace(player.birthPlace, 'bn', player.birthPlaceBn) ||
              localizedDistrict ||
              'বাংলাদেশ'
            : player.birthPlace || player.district || 'Bangladesh',
        nationality: lang === 'bn' ? 'বাংলাদেশ' : 'Bangladesh',
        jobTitle:
          lang === 'bn'
            ? `বাংলাদেশি ক্রিকেটার (${localizedRole})`
            : `Bangladesh Cricketer (${player.role})`,
        description: seo.description,
        url: seo.url,
        ...(player.imageUrl ? { image: player.imageUrl } : {}),
        ...(player.sourceUrls && player.sourceUrls.length > 0 ? { sameAs: player.sourceUrls } : {}),
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        inLanguage: lang,
        name: seo.title,
        description: seo.description,
        url: seo.url,
        isPartOf: {
          '@type': 'WebSite',
          name: siteName,
          url: CANONICAL_BASE_URL,
        },
      };

  return (
    <Helmet>
      <html lang={lang} />
      <title>{seo.title}</title>
      <meta name="description" content={seo.description} />
      <meta name="image" content={seo.image} />
      <link rel="canonical" href={seo.url} />
      {noIndex && <meta name="robots" content="noindex,nofollow" />}

      {/* Open Graph */}
      <meta property="og:locale" content={lang === 'bn' ? 'bn_BD' : 'en_US'} />
      <meta property="og:url" content={seo.url} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:title" content={seo.title} />
      <meta property="og:description" content={seo.description} />
      <meta property="og:image" content={seo.image} />
      <meta property="og:site_name" content={siteName} />

      {/* Twitter */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={seo.title} />
      <meta name="twitter:description" content={seo.description} />
      <meta name="twitter:image" content={seo.image} />

      {/* Schema.org JSON-LD */}
      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Helmet>
  );
}
