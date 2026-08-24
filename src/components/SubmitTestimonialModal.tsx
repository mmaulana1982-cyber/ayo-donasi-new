import React, { useState } from 'react';
import { X, Star, Heart, CheckCircle2, ShieldCheck, Sparkles, MessageSquare } from 'lucide-react';
import { Campaign, Testimonial } from '../types';

interface SubmitTestimonialModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaigns: Campaign[];
  onSubmit: (testimonial: Testimonial) => void;
}

export const SubmitTestimonialModal: React.FC<SubmitTestimonialModalProps> = ({
  isOpen,
  onClose,
  campaigns,
  onSubmit,
}) => {
  const [donorName, setDonorName] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('');
  const [campaignId, setCampaignId] = useState(campaigns[0]?.id || '');
  const [donationAmount, setDonationAmount] = useState('');
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [quote, setQuote] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quote.trim()) return;

    const selectedCamp = campaigns.find((c) => c.id === campaignId);

    const newTestimonial: Testimonial = {
      id: 'tst-' + Date.now(),
      donorName: isAnonymous ? 'Hamba Allah' : donorName.trim() || 'Sahabat Dermawan',
      role: role.trim() || 'Sahabat Donatur',
      location: location.trim() || 'Indonesia',
      quote: quote.trim(),
      rating,
      campaignId: selectedCamp?.id,
      campaignTitle: selectedCamp?.title || 'Program Sahabat Jariyah',
      donationAmount: donationAmount ? Number(donationAmount.replace(/[^0-9]/g, '')) : undefined,
      createdAt: new Date().toISOString().split('T')[0],
      isFeatured: false, // Pending admin approval to feature on home
      isVerified: true,
      status: 'published',
    };

    onSubmit(newTestimonial);
    setIsSubmitted(true);
    setTimeout(() => {
      setIsSubmitted(false);
      onClose();
      // Reset form
      setDonorName('');
      setRole('');
      setLocation('');
      setQuote('');
      setDonationAmount('');
    }, 2000);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-stone-900 rounded-3xl shadow-2xl overflow-hidden border border-stone-200 dark:border-stone-800">
        
        {/* Header */}
        <div className="bg-emerald-950 text-white p-5 sm:px-6 flex items-center justify-between border-b border-emerald-900">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold block">
                Suara Sahabat Jariyah
              </span>
              <h3 className="font-bold text-sm sm:text-base text-white">
                Tulis Ulasan &amp; Pengalaman Berdonasi
              </h3>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-white hover:bg-emerald-900 rounded-lg transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        {isSubmitted ? (
          <div className="p-8 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-black text-emerald-950 dark:text-emerald-200">
              Jazakumullah Khairan Katsiran!
            </h4>
            <p className="text-xs text-stone-600 dark:text-stone-300 max-w-sm mx-auto leading-relaxed">
              Ulasan dan cerita kebaikan Anda telah berhasil tersimpan. Testimoni Anda sangat berharga untuk menumbuhkan rasa percaya dan menginspirasi lebih banyak orang untuk beramal jariyah.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            
            {/* Rating Picker */}
            <div className="space-y-1 text-center bg-stone-50 dark:bg-stone-850 dark:bg-stone-800/80 p-3.5 rounded-2xl border border-stone-200 dark:border-stone-700">
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                Tingkat Kepuasan &amp; Kemudahan Layanan
              </label>
              <div className="flex items-center justify-center gap-1.5 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    type="button"
                    key={star}
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-1 transition-transform hover:scale-110 cursor-pointer"
                  >
                    <Star
                      className={`w-7 h-7 transition-colors ${
                        (hoverRating || rating) >= star
                          ? 'fill-amber-400 text-amber-400'
                          : 'fill-stone-200 dark:fill-stone-700 text-stone-300 dark:text-stone-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-400 block">
                {rating === 5 ? '⭐⭐⭐⭐⭐ Sangat Memuaskan & Amanah' : `${rating} dari 5 Bintang`}
              </span>
            </div>

            {/* Donor Name & Anonymous Toggle */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300">
                  Nama Anda <span className="text-stone-400 dark:text-stone-500 font-normal">({isAnonymous ? 'Disamarkan' : 'Akan ditampilkan'})</span>
                </label>
                <label className="flex items-center gap-1.5 text-xs text-stone-600 dark:text-stone-400 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded text-emerald-700 focus:ring-emerald-600 cursor-pointer"
                  />
                  <span>Anonim (Hamba Allah)</span>
                </label>
              </div>

              {!isAnonymous && (
                <input
                  type="text"
                  required={!isAnonymous}
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="Contoh: dr. Hendra Kurniawan / Ahmad Fauzi"
                  className="w-full px-3.5 py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs sm:text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900"
                />
              )}
            </div>

            {/* Role & Location Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Profesi / Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="Contoh: Pewakaf Rutin / Wiraswasta"
                  className="w-full px-3.5 py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                  Kota / Wilayah
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Surabaya / Jakarta Selatan"
                  className="w-full px-3.5 py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900"
                />
              </div>
            </div>

            {/* Campaign Selector */}
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                Program Donasi Terkait
              </label>
              <select
                value={campaignId}
                onChange={(e) => setCampaignId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900"
              >
                {campaigns.map((camp) => (
                  <option key={camp.id} value={camp.id} className="dark:bg-stone-900">
                    {camp.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Testimonial Quote Text */}
            <div>
              <label className="block text-xs font-bold text-stone-700 dark:text-stone-300 mb-1">
                Cerita / Ulasan Pengalaman Anda <span className="text-rose-600">*</span>
              </label>
              <textarea
                required
                rows={3}
                value={quote}
                onChange={(e) => setQuote(e.target.value)}
                placeholder="Ceritakan kemudahan proses donasi, kejelasan laporan transparansi, kepuasan atas diterbitkannya sertifikat, atau doa terbaik Anda..."
                className="w-full px-3.5 py-2.5 bg-stone-50 dark:bg-stone-800 border border-stone-300 dark:border-stone-700 rounded-xl text-xs sm:text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 focus:bg-white dark:focus:bg-stone-900 leading-relaxed"
              />
            </div>

            {/* Actions */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-4 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 text-stone-700 dark:text-stone-300 font-bold text-xs rounded-xl border border-stone-300 dark:border-stone-700 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="py-2 px-5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Heart className="w-3.5 h-3.5 fill-white" />
                <span>Kirim Ulasan</span>
              </button>
            </div>

          </form>
        )}

      </div>
    </div>
  );
};
