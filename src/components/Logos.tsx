import React from 'react';

type LogoProps = { className?: string; size?: number };
const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;
const png = (src: string, alt: string, size: number, className = '') => <img src={src} alt={alt} width={size} height={size} className={`object-contain select-none shrink-0 ${className}`} style={{ width: `${size}px`, height: `${size}px` }} />;

export const MinistryLogo: React.FC<LogoProps> = ({ className = '', size = 52 }) => png(asset('motca_logo.png'), 'Ministry of Transport and Civil Aviation', size, className);
export const EmblemLogo: React.FC<LogoProps> = ({ className = '', size = 52 }) => png(asset('afghanistan_emblem.png'), 'Emblem of the Islamic Emirate of Afghanistan', size, className);
export const AfghanPanahLogo: React.FC<{ className?: string; subtitle?: string; height?: number }> = ({ className = '', height = 82 }) => <img src={asset('afghan_panah_logo.png')} alt="Afghan Panah GPS" width={Math.round(height * 4.787)} height={height} className={`object-contain select-none shrink-0 ${className}`} style={{ display: 'block', width: `${height * 4.787}px`, height: `${height}px`, maxWidth: 'none' }} />;