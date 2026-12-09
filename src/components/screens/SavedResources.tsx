'use client';

import React, { useMemo, useState } from 'react';
import { useData } from '../../context/DataContext';
import GlassCard from '../ui/GlassCard';
import {
  Heart,
  Calendar,
  User,
  ShoppingBag,
  Plus,
  Trash2,
  ListChecks,
  Package,
} from 'lucide-react';

interface SavedResourcesProps {
  onSelectResource: (id: string) => void;
}

export default function SavedResources({ onSelectResource }: SavedResourcesProps) {
  const {
    donations,
    savedDonationIds,
    toggleSaveDonation,
    wishlists,
    createWishlist,
    toggleWishlistDonation,
    deleteWishlist,
  } = useData();

  const [tab, setTab] = useState<'saved' | 'wishlists'>('saved');
  const [wlName, setWlName] = useState('');
  const [wlCategory, setWlCategory] = useState('Food');
  const [wlNotes, setWlNotes] = useState('');
  const [creating, setCreating] = useState(false);

  const savedDonations = useMemo(() => {
    return donations.filter((d) => savedDonationIds.includes(d.id));
  }, [donations, savedDonationIds]);

  const handleCreateWishlist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wlName.trim()) return;
    setCreating(true);
    try {
      await createWishlist(wlName.trim(), wlCategory, wlNotes.trim());
      setWlName('');
      setWlNotes('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center space-x-2">
            <Heart className="w-6 h-6 text-rose-500 fill-rose-500" />
            <span>Favorites &amp; Wishlists</span>
          </h1>
          <p className="text-xs text-neutral-500 font-semibold mt-1">
            Save resources for quick access and organize community wishlists
          </p>
        </div>

        <div className="flex bg-neutral-100 dark:bg-neutral-900 p-1 rounded-xl border border-neutral-200/40 dark:border-neutral-800 self-start">
          <button
            onClick={() => setTab('saved')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === 'saved'
                ? 'bg-emerald-500 text-white shadow'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Saved ({savedDonations.length})
          </button>
          <button
            onClick={() => setTab('wishlists')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === 'wishlists'
                ? 'bg-emerald-500 text-white shadow'
                : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Wishlists ({wishlists.length})
          </button>
        </div>
      </div>

      {tab === 'saved' && (
        <>
          {savedDonations.length === 0 ? (
            <GlassCard className="p-8 text-center text-neutral-500">
              <ShoppingBag className="w-8 h-8 mx-auto mb-2 text-neutral-400" />
              <p className="text-xs font-bold font-sans">No saved items yet</p>
              <p className="text-[10px] text-gray-500 mt-1 max-w-[240px] mx-auto">
                Explore active listings on the dashboard and tap the heart icon to bookmark them.
              </p>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {savedDonations.map((resource) => {
                const img = resource.imageUrl || resource.images?.[0] || '';
                return (
                  <GlassCard
                    key={resource.id}
                    hoverable
                    className="flex flex-col overflow-hidden cursor-pointer"
                    onClick={() => onSelectResource(resource.id)}
                  >
                    <div className="relative h-40 w-full bg-emerald-500/5 flex items-center justify-center">
                      {img ? (
                        <img
                          src={img}
                          alt={resource.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Package className="w-10 h-10 text-emerald-500/60" />
                      )}
                      <div className="absolute top-3 left-3 bg-black/75 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        {resource.category}
                      </div>
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await toggleSaveDonation(resource.id);
                        }}
                        className="absolute top-3 right-3 p-2 bg-black/75 hover:bg-black/95 text-rose-500 rounded-full transition-colors"
                      >
                        <Heart className="w-3.5 h-3.5 fill-rose-500" />
                      </button>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-extrabold text-neutral-900 dark:text-white">
                          {resource.title}
                        </h3>
                        <p className="text-xs text-neutral-500 mt-1.5 line-clamp-2">
                          {resource.description}
                        </p>
                      </div>

                      <div className="border-t border-neutral-200/50 dark:border-neutral-850 mt-4 pt-3 flex justify-between items-center text-[10px] text-gray-400 font-medium">
                        <span className="flex items-center space-x-1">
                          <User className="w-3 h-3 text-emerald-500" />
                          <span className="truncate max-w-[80px]">{resource.donorName}</span>
                        </span>
                        <span className="flex items-center space-x-1">
                          <Calendar className="w-3 h-3 text-emerald-500" />
                          <span>{resource.quantity || resource.condition}</span>
                        </span>
                      </div>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === 'wishlists' && (
        <div className="space-y-6">
          <GlassCard className="p-5">
            <h3 className="text-xs font-black uppercase tracking-wider text-gray-400 mb-3 flex items-center space-x-1.5">
              <Plus className="w-4 h-4 text-emerald-500" />
              <span>Create New Wishlist</span>
            </h3>
            <form onSubmit={handleCreateWishlist} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={wlName}
                onChange={(e) => setWlName(e.target.value)}
                placeholder="Wishlist name (e.g. Winter Shelter Drive)"
                className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none"
              />
              <select
                value={wlCategory}
                onChange={(e) => setWlCategory(e.target.value)}
                className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2.5 text-xs focus:outline-none"
              >
                <option value="Food">Food</option>
                <option value="Clothes">Clothes</option>
                <option value="Books">Books</option>
                <option value="Medicines">Medicines</option>
                <option value="Electronics">Electronics</option>
                <option value="Furniture">Furniture</option>
                <option value="Other">Other</option>
              </select>
              <button
                type="submit"
                disabled={creating || !wlName.trim()}
                className="bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-bold rounded-xl px-4 py-2.5 text-xs"
              >
                {creating ? 'Creating...' : 'Create Wishlist'}
              </button>
              <input
                type="text"
                value={wlNotes}
                onChange={(e) => setWlNotes(e.target.value)}
                placeholder="Notes on needed items or quantities (optional)"
                className="sm:col-span-3 bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 text-xs focus:outline-none"
              />
            </form>
          </GlassCard>

          {wishlists.length === 0 ? (
            <GlassCard className="p-8 text-center text-xs text-neutral-500">
              <ListChecks className="w-8 h-8 mx-auto mb-2 text-neutral-400" />
              No wishlists created yet. Create one above to organize needed resources.
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {wishlists.map((wl) => (
                <GlassCard key={wl.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500">
                        {wl.category}
                      </span>
                      <h4 className="text-sm font-black mt-1">{wl.name}</h4>
                      {wl.notes && <p className="text-xs text-gray-500 mt-0.5">{wl.notes}</p>}
                    </div>
                    <button
                      onClick={() => deleteWishlist(wl.id)}
                      className="p-2 text-neutral-400 hover:text-rose-500 rounded-xl hover:bg-rose-500/10"
                      title="Delete wishlist"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {savedDonations.length > 0 && (
                    <div className="pt-2 border-t border-neutral-200/40 dark:border-neutral-800/40">
                      <span className="text-[10px] font-bold uppercase text-gray-400">
                        Attach Saved Resources:
                      </span>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {savedDonations.map((d) => {
                          const linked = wl.donationIds.includes(d.id);
                          return (
                            <button
                              key={d.id}
                              onClick={() => toggleWishlistDonation(wl.id, d.id)}
                              className={`text-[11px] px-2.5 py-1 rounded-xl border font-semibold transition-all ${
                                linked
                                  ? 'bg-emerald-500 text-white border-emerald-500'
                                  : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200/40 dark:border-neutral-800 text-neutral-500'
                              }`}
                            >
                              {linked ? '✓ ' : '+ '}
                              {d.title}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </GlassCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
