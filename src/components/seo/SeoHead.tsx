import React from 'react';
import { Helmet } from 'react-helmet-async';

const CANONICAL_ORIGIN = 'https://unotodo.in';

interface SeoHeadProps {
  title: string;
  description: string;
  path?: string;
}

export const SeoHead: React.FC<SeoHeadProps> = ({ title, description, path = '/' }) => {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${CANONICAL_ORIGIN}${normalizedPath === '/' ? '/' : normalizedPath}`;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
    </Helmet>
  );
};
