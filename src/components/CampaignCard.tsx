import React, { useState, useEffect } from 'react';
import { Heart, Users, Clock, MapPin, CheckCircle2, AlertCircle, Share2 } from 'lucide-react';
import { Campaign } from '../types';
import { SocialShareModal } from './SocialShareModal';

interface CampaignCardProps {
  campaign: Campaign;
  onSelect: (campaign: Campaign) => void;
  onDonate: (campaign: Campaign) => void;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({
  campaign,
  onSelect,
  onDonate
}) => {
  const [animated, setAnimated] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);

  const rawPercentage = campaign.targetAmount > 0 
    ? (campaign.collectedAmount / campaign.targetAmount) * 100 
    : 0;
  const percentage = Math.round(rawPercentage);
  const clampedFillWidth = Math.min(100, Math.max(campaign.collectedAmount > 0 ? 3 : 0, rawPercentage));
  const remainingAmount = Math.max(0, campaign.targetAmount - campaign.collectedAmount);
  const isCompleted = campaign.collectedAmount >= campaign.targetAmount;
  const isUrgent = campaign.status === 'urgent';

  useEffect(() => {
    setAnimated(false);
    const timer = setTimeout(() => {
      setAnimated(true);
    }, 60);
    return () => clearTimeout(timer);
  }, [campaign.id, campaign.collectedAmount, campaign.targetAmount]);

  const getCategoryLabel = (cat: string) => {
    switch (cat) {
      case 'wakaf': return 'Wakaf Produktif';
      case 'sedekah-subuh': return 'Sedekah Subuh';
      case 'masjid': return 'Masjid & Mushola';
      case 'yatim-dhuafa': return 'Yatim & Dhuafa';
      case 'quran': return 'Wakaf Quran';
      case 'bencana-alam': return 'Tanggap Bencana';
      case 'kesehatan': return 'Bantuan Medis';
      case 'pendidikan': return 'Pendidikan';
      default: return 'Kebaikan Umum';
    }
  };

  // Dynamic progress gradient based on campaign status and percentage reached
  const getProgressBarGradient = () => {
    if (isCompleted) {
      return 'bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-400 shadow-emerald-200';
    }
    if (isUrgent) {
      return 'bg-gradient-to-r from-rose-500 via-amber-500 to-emerald-600 shadow-amber-200';
    }
    if (percentage >= 75) {
      return 'bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400 shadow-emerald-200';
    }
    if (percentage >= 40) {
      return 'bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-500 shadow-emerald-100';
    }
    return 'bg-gradient-to-r from-emerald-800 to-emerald-600 shadow-emerald-100';
  };

  return (
    <div className="bg-white dark:bg-stone-900 rounded-2xl overflow-hidden border border-stone-200/80 dark:border-stone-800 shadow-sm hover:shadow-md hover:border-emerald-300 dark:hover:border-emerald-700 transition-all flex flex-col group">
      {/* Thumbnail Container */}
      <div 
        onClick={() => onSelect(campaign)} 
        className="relative h-48 sm:h-52 w-full overflow-hidden bg-stone-100 dark:bg-stone-800 cursor-pointer"
      >
        <img 
          src={campaign.imageUrl} 
          alt={campaign.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
        />
        
        {/* Badges overlay */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="bg-emerald-900/85 backdrop-blur-sm text-emerald-100 text-[11px] font-semibold px-2.5 py-1 rounded-full shadow-sm">
            {getCategoryLabel(campaign.category)}
          </span>
          {campaign.status === 'urgent' && (
            <span className="bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full shadow-sm flex items-center gap-1">
              <AlertCircle className="w-3 h-3" />
              Mendesak
            </span>
          )}
        </div>

        {/* Location pill */}
        <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[11px] px-2.5 py-0.5 rounded-full flex items-center gap-1">
          <MapPin className="w-3 h-3 text-emerald-300" />
          <span className="truncate max-w-[180px]">{campaign.location}</span>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Organizer */}
          <div className="flex items-center gap-1.5 mb-2">
            <span className="text-xs font-medium text-stone-600 dark:text-stone-400 truncate">{campaign.organizer.name}</span>
            {campaign.organizer.isVerified && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            )}
          </div>

          {/* Title */}
          <h3 
            onClick={() => onSelect(campaign)}
            className="font-bold text-stone-900 dark:text-stone-100 text-base leading-snug line-clamp-2 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer mb-2"
          >
            {campaign.title}
          </h3>

          {/* Short Desc */}
          <p className="text-stone-500 dark:text-stone-400 text-xs line-clamp-2 mb-4 leading-relaxed">
            {campaign.shortDesc}
          </p>
        </div>

        {/* DYNAMIC PROGRESS BAR & STATS COMPONENT */}
        <div className="space-y-3 pt-3 border-t border-stone-100 dark:border-stone-800">
          {/* Progress & Target Comparison Section */}
          <div className="space-y-2 bg-stone-50/80 dark:bg-stone-800/60 p-3 rounded-xl border border-stone-100 dark:border-stone-700/60">
            {/* Top comparison numbers */}
            <div className="flex justify-between items-baseline text-xs">
              <div>
                <span className="text-[10px] uppercase font-semibold text-stone-400 dark:text-stone-500 block tracking-wider">Terkumpul</span>
                <span className="text-emerald-800 dark:text-emerald-400 font-extrabold text-xs sm:text-sm font-mono">
                  Rp {campaign.collectedAmount.toLocaleString('id-ID')}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-semibold text-stone-400 dark:text-stone-500 block tracking-wider">Target Goal</span>
                <span className="text-stone-700 dark:text-stone-300 font-bold text-xs sm:text-sm font-mono">
                  Rp {campaign.targetAmount.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Dynamic Progress Bar with Milestone Markers */}
            <div className="relative w-full bg-stone-200/80 dark:bg-stone-700 h-2.5 rounded-full overflow-hidden shadow-inner border border-stone-300/40 dark:border-stone-600/40">
              {/* Milestone divider lines at 25%, 50%, 75% */}
              <div className="absolute inset-0 flex justify-between pointer-events-none px-1">
                <div className="w-[1px] h-full bg-white/60 dark:bg-stone-500/40" style={{ left: '25%', position: 'absolute' }} />
                <div className="w-[1px] h-full bg-white/60 dark:bg-stone-500/40" style={{ left: '50%', position: 'absolute' }} />
                <div className="w-[1px] h-full bg-white/60 dark:bg-stone-500/40" style={{ left: '75%', position: 'absolute' }} />
              </div>

              {/* Animated Progress Fill */}
              <div 
                className={`h-full rounded-full transition-all duration-1000 ease-out relative overflow-hidden ${getProgressBarGradient()}`}
                style={{ width: `${animated ? clampedFillWidth : 0}%` }}
                role="progressbar"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                {/* Shimmer Light Wave Animation */}
                <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent animate-shimmer" />
              </div>
            </div>

            {/* Bottom percentage badge & remaining target indicator */}
            <div className="flex justify-between items-center text-[11px]">
              <span className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md font-mono ${
                isCompleted 
                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300' 
                  : isUrgent 
                  ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300' 
                  : 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/50 dark:border-emerald-800/50'
              }`}>
                {percentage}% Tercapai
              </span>

              {isCompleted ? (
                <span className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                  Target Terpenuhi
                </span>
              ) : (
                <span className="text-stone-500 dark:text-stone-400 text-[11px] font-mono">
                  Sisa: <strong className="text-stone-700 dark:text-stone-200">Rp {remainingAmount.toLocaleString('id-ID')}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Donors & Days Left info */}
          <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400 px-1">
            <div className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500" />
              <span><strong>{campaign.donorCount}</strong> donatur</span>
            </div>
            <div className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-stone-400 dark:text-stone-500" />
              <span><strong>{campaign.daysLeft}</strong> hari lagi</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={() => onSelect(campaign)}
              className="flex-1 py-2 px-3 border border-stone-300 dark:border-stone-700 hover:border-emerald-600 dark:hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 text-stone-700 dark:text-stone-300 text-xs font-semibold rounded-xl transition-colors text-center cursor-pointer"
            >
              Lihat Rincian
            </button>
            <button
              onClick={() => setIsShareOpen(true)}
              className="p-2 border border-stone-200 dark:border-stone-700 hover:bg-emerald-50 dark:hover:bg-stone-800 hover:text-emerald-700 dark:hover:text-emerald-300 text-stone-500 dark:text-stone-400 rounded-xl transition-colors cursor-pointer"
              title="Bagikan Program"
              aria-label="Bagikan Program"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => onDonate(campaign)}
              className="flex-1 py-2 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
            >
              <Heart className="w-3.5 h-3.5 fill-white" />
              <span>Donasi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Share Modal for this card */}
      <SocialShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        campaign={campaign}
      />
    </div>
  );
};


