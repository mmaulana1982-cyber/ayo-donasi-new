import React, { useState } from 'react';
import {
  Star,
  Quote,
  ShieldCheck,
  CheckCircle2,
  Heart,
  MessageSquare,
  Sparkles,
  MapPin,
  Award,
  ChevronRight,
  TrendingUp,
  SlidersHorizontal
} from 'lucide-react';
import { Campaign, Testimonial } from '../types';
import { SubmitTestimonialModal } from './SubmitTestimonialModal';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
  campaigns: Campaign[];
  onSelectCampaign?: (campaign: Campaign) => void;
  onAddTestimonial: (testimonial: Testimonial) => void;
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({
  testimonials,
  campaigns,
  onSelectCampaign,
  onAddTestimonial,
}) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);

  // Filter only published testimonials, sort featured first
  const publishedTestimonials = testimonials.filter((t) => t.status !== 'archived');

  // Categorize or filter
  const filteredList = publishedTestimonials.filter((item) => {
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'featured') return item.isFeatured;
    if (selectedFilter === 'wakaf') return item.campaignTitle?.toLowerCase().includes('wakaf') || item.role?.toLowerCase().includes('wakaf');
    if (selectedFilter === 'subuh') return item.campaignTitle?.toLowerCase().includes('subuh') || item.role?.toLowerCase().includes('subuh');
    if (selectedFilter === 'medis') return item.campaignTitle?.toLowerCase().includes('operasi') || item.campaignTitle?.toLowerCase().includes('jantung') || item.campaignTitle?.toLowerCase().includes('medis');
    return true;
  });

  // Calculate statistics
  const totalCount = publishedTestimonials.length;
  const avgRating = publishedTestimonials.length > 0
    ? (publishedTestimonials.reduce((acc, t) => acc + (t.rating || 5), 0) / publishedTestimonials.length).toFixed(1)
    : '5.0';

  const filterTabs = [
    { id: 'all', label: 'Semua Ulasan', count: publishedTestimonials.length },
    { id: 'featured', label: '⭐ Ulasan Pilihan', count: publishedTestimonials.filter(t => t.isFeatured).length },
    { id: 'wakaf', label: 'Wakaf Produktif' },
    { id: 'subuh', label: 'Sedekah Subuh' },
    { id: 'medis', label: 'Bantuan Medis' }
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <Quote className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Bukti Sosial &amp; Pengalaman Donatur</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 dark:text-stone-100 tracking-tight">
            Kepercayaan &amp; Pengalaman Sahabat Jariyah
          </h2>
          <p className="text-xs sm:text-sm text-stone-600 dark:text-stone-400 max-w-2xl">
            Cerita tulus dari para pewakaf dan donatur yang telah menyalurkan sedekah melalui sistem donasi digital transparan Sahabat Jariyah.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsSubmitModalOpen(true)}
          className="py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-2 self-start md:self-auto cursor-pointer shadow-xs transition-colors"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Tulis Pengalaman Berdonasi</span>
        </button>
      </div>

      {/* Trust & Social Proof Metric Bar */}
      <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white p-5 sm:p-6 rounded-3xl shadow-sm border border-emerald-800 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 items-center">
        
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-amber-300" />
          </div>
          <div>
            <div className="flex items-center gap-1 font-mono font-black text-lg sm:text-xl text-amber-300">
              <span>{avgRating}</span>
              <span className="text-xs text-emerald-200 font-normal">/ 5.0</span>
            </div>
            <span className="text-[11px] text-emerald-100 font-medium block">Kepuasan &amp; Kepercayaan</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-emerald-200 border border-emerald-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="font-mono font-black text-lg sm:text-xl text-white block">100%</span>
            <span className="text-[11px] text-emerald-100 font-medium block">Kwitansi &amp; Nota Terbuka</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-teal-800 text-teal-200 border border-teal-700 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="font-mono font-black text-lg sm:text-xl text-white block">E-Sertifikat</span>
            <span className="text-[11px] text-emerald-100 font-medium block">Resmi Terbit Otomatis</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-800 text-amber-300 border border-emerald-700 flex items-center justify-center shrink-0">
            <Heart className="w-5 h-5 fill-amber-300" />
          </div>
          <div>
            <span className="font-mono font-black text-lg sm:text-xl text-white block">10.000+</span>
            <span className="text-[11px] text-emerald-100 font-medium block">Amanah Tertunaikan</span>
          </div>
        </div>

      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        {filterTabs.map((tab) => {
          const isActive = selectedFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSelectedFilter(tab.id)}
              className={`py-2 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                isActive
                  ? 'bg-emerald-800 text-white shadow-xs'
                  : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
                    isActive ? 'bg-emerald-950 text-amber-300' : 'bg-stone-200 dark:bg-stone-700 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Testimonials Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredList.map((item) => {
          const matchedCampaign = item.campaignId
            ? campaigns.find((c) => c.id === item.campaignId)
            : null;

          return (
            <div
              key={item.id}
              className={`bg-white dark:bg-stone-900 rounded-3xl p-6 border transition-all duration-200 flex flex-col justify-between hover:shadow-md space-y-5 relative overflow-hidden ${
                item.isFeatured
                  ? 'border-emerald-300 dark:border-emerald-700 shadow-xs ring-1 ring-emerald-400/30'
                  : 'border-stone-200 dark:border-stone-800 shadow-xs hover:border-stone-300 dark:hover:border-stone-700'
              }`}
            >
              {/* Featured Ribbon Badge */}
              {item.isFeatured && (
                <div className="absolute top-0 right-0 bg-amber-500 text-stone-950 font-bold text-[10px] uppercase font-mono px-3 py-1 rounded-bl-xl shadow-2xs flex items-center gap-1">
                  <Star className="w-3 h-3 fill-stone-950" />
                  <span>Pilihan Pengelola</span>
                </div>
              )}

              {/* Top: Stars & Program Info */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  {/* Rating Stars */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= item.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-stone-200 dark:fill-stone-700 text-stone-200 dark:text-stone-700'
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-stone-700 dark:text-stone-300 ml-1 font-mono">
                      {item.rating}.0
                    </span>
                  </div>

                  {/* Date */}
                  <span className="text-[11px] text-stone-400 dark:text-stone-500">
                    {new Date(item.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                {/* Quote Text */}
                <div className="relative">
                  <Quote className="w-6 h-6 text-emerald-600/20 dark:text-emerald-400/20 absolute -top-1 -left-1" />
                  <p className="text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed italic pl-5">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                {/* Linked Campaign Badge */}
                {item.campaignTitle && (
                  <div className="bg-stone-50 dark:bg-stone-800/70 p-2.5 rounded-xl border border-stone-200/80 dark:border-stone-700/60 text-[11px] space-y-1">
                    <span className="text-stone-400 dark:text-stone-500 block text-[10px] font-semibold uppercase tracking-wider">
                      Program Terkait:
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-emerald-950 dark:text-emerald-300 line-clamp-1">
                        {item.campaignTitle}
                      </span>
                      {matchedCampaign && onSelectCampaign && (
                        <button
                          type="button"
                          onClick={() => onSelectCampaign(matchedCampaign)}
                          className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 font-bold shrink-0 flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>Lihat</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    {item.donationAmount && (
                      <span className="text-amber-700 dark:text-amber-400 font-bold font-mono text-[10px] block">
                        Donasi: Rp {item.donationAmount.toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom: Donor Bio & Verified Tag */}
              <div className="pt-3 border-t border-stone-100 dark:border-stone-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {item.avatarUrl ? (
                    <img
                      src={item.avatarUrl}
                      alt={item.donorName}
                      className="w-10 h-10 rounded-full object-cover border border-emerald-300 dark:border-emerald-600 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center font-black text-xs shrink-0">
                      {item.donorName.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs sm:text-sm text-stone-900 dark:text-stone-100 truncate block">
                        {item.donorName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-stone-400">
                      {item.role && <span className="truncate">{item.role}</span>}
                      {item.role && item.location && <span>&bull;</span>}
                      {item.location && (
                        <span className="flex items-center gap-0.5 truncate text-stone-400 dark:text-stone-500">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          <span>{item.location}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.isVerified && (
                  <div
                    className="flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800 shrink-0"
                    title="Donatur Terverifikasi"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <span className="hidden sm:inline">Terverifikasi</span>
                  </div>
                )}
              </div>

            </div>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredList.length === 0 && (
        <div className="bg-stone-50 dark:bg-stone-900 p-8 rounded-3xl border border-stone-200 dark:border-stone-800 text-center space-y-3">
          <Quote className="w-8 h-8 text-stone-300 dark:text-stone-600 mx-auto" />
          <p className="text-xs sm:text-sm font-semibold text-stone-600 dark:text-stone-400">
            Belum ada ulasan untuk kategori ini.
          </p>
          <button
            type="button"
            onClick={() => setSelectedFilter('all')}
            className="text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
          >
            Tampilkan Semua Ulasan
          </button>
        </div>
      )}

      {/* Submit Testimonial Modal */}
      <SubmitTestimonialModal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        campaigns={campaigns}
        onSubmit={onAddTestimonial}
      />

    </section>
  );
};
