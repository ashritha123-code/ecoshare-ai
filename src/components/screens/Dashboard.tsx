'use client';

import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { getRecommendations, getResourceMatches } from '../../services/ai';
import { calculateDistance, formatDistance } from '../../services/maps';
import GlassCard from '../ui/GlassCard';
import MapView from '../MapView';
import {
  Search,
  MapPin,
  Sparkles,
  Plus,
  Calendar,
  User,
  Heart,
  ShieldCheck,
  Zap,
  Package,
} from 'lucide-react';

interface DashboardProps {
  onSelectResource: (id: string) => void;
  onAddListingClick: () => void;
  setActiveTab: (tab: string) => void;
}

const CATEGORIES = [
  'All',
  'Food',
  'Clothes',
  'Books',
  'Medicines',
  'Electronics',
  'Furniture',
  'Other',
];

export default function Dashboard({
  onSelectResource,
  onAddListingClick,
  setActiveTab,
}: DashboardProps) {
  const { currentUser } = useAuth();
  const {
    donations,
    requests,
    savedDonationIds,
    toggleSaveDonation,
    userCoordinates,
    searchHistory,
    recordSearchQuery,
  } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [maxDistanceKm, setMaxDistanceKm] = useState<number>(0);
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'expiring' | 'verified'>('all');

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    if (val.trim().length >= 3) {
      recordSearchQuery(val);
    }
  };

  // Real-time filtered donations from Firestore "donations" collection
  const filteredDonations = useMemo(() => {
    const now = Date.now();
    return donations.filter((d) => {
      const matchSearch =
        d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.location.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = selectedCategory === 'All' || d.category === selectedCategory;

      const dist = d.coordinates ? calculateDistance(userCoordinates, d.coordinates) : 0;
      const matchDistance = maxDistanceKm === 0 || !d.coordinates || dist <= maxDistanceKm;

      const hoursToExpiry = d.expiryDate
        ? (new Date(d.expiryDate).getTime() - now) / 3600000
        : Infinity;
      const matchAvailability =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'expiring' && hoursToExpiry > 0 && hoursToExpiry <= 72) ||
        (availabilityFilter === 'verified' && !!d.verified);

      return matchSearch && matchCategory && matchDistance && matchAvailability && d.status === 'available';
    });
  }, [
    donations,
    searchQuery,
    selectedCategory,
    maxDistanceKm,
    availabilityFilter,
    userCoordinates,
  ]);

  const aiRecommendations = useMemo(() => {
    if (!currentUser) return [];
    return getRecommendations(
      currentUser.uid,
      donations,
      requests,
      savedDonationIds,
      searchHistory
    );
  }, [currentUser, donations, requests, savedDonationIds, searchHistory]);

  const resourceMatches = useMemo(() => {
    if (!currentUser) return [];
    return getResourceMatches(currentUser.uid, donations, requests);
  }, [currentUser, donations, requests]);

  const mapPins = useMemo(() => {
    return filteredDonations
      .filter((d) => d.status === 'available' && d.coordinates)
      .map((d) => ({
        id: d.id,
        label: d.title,
        lat: d.coordinates!.lat,
        lng: d.coordinates!.lng,
        category: d.category,
      }));
  }, [filteredDonations]);

  const myListingStats = useMemo(() => {
    if (!currentUser) return null;
    const myListings = donations.filter((d) => d.donorId === currentUser.uid);
    const activeListings = myListings.filter((d) => d.status === 'available').length;
    const incomingRequests = requests.filter(
      (r) => r.donorId === currentUser.uid && r.status === 'pending'
    ).length;
    const totalRedistributed = myListings.filter((d) => d.status === 'completed').length;
    if (myListings.length === 0 && incomingRequests === 0) return null;
    return { activeListings, incomingRequests, totalRedistributed };
  }, [currentUser, donations, requests]);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h1 className="text-2xl font-black tracking-tight flex items-center space-x-2">
            <span>Welcome, {currentUser?.name || 'Friend'}!</span>
            <Sparkles className="w-5 h-5 text-emerald-500 animate-pulse" />
          </h1>
          <p className="text-xs text-neutral-500 font-semibold mt-1">
            Browse real-time shared items or post surplus resources for your community
          </p>
        </div>

        <button
          onClick={onAddListingClick}
          className="flex items-center justify-center space-x-2 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/15"
        >
          <Plus className="w-4 h-4" />
          <span>+ Post / Donate Item</span>
        </button>
      </div>

      {/* User Donation Activity Summary (shown when user has listings or incoming requests) */}
      {myListingStats && (
        <div className="grid grid-cols-3 gap-4">
          <GlassCard className="p-4 flex flex-col justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
              Your Active Items
            </span>
            <span className="text-2xl font-black mt-2 text-emerald-500">
              {myListingStats.activeListings}
            </span>
          </GlassCard>
          <GlassCard
            className="p-4 flex flex-col justify-between cursor-pointer hover:border-amber-500/30"
            onClick={() => setActiveTab('requests')}
          >
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
              Incoming Requests
            </span>
            <span className="text-2xl font-black mt-2 text-amber-500">
              {myListingStats.incomingRequests}
            </span>
          </GlassCard>
          <GlassCard className="p-4 flex flex-col justify-between">
            <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">
              Completed
            </span>
            <span className="text-2xl font-black mt-2 text-blue-500">
              {myListingStats.totalRedistributed}
            </span>
          </GlassCard>
        </div>
      )}

      {/* Search + Distance + Availability Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search food, clothes, books, electronics, location..."
            className="w-full bg-white dark:bg-darkCard border border-neutral-200/50 dark:border-emerald-500/10 focus:border-emerald-500 rounded-2xl pl-11 pr-4 py-3.5 text-xs shadow-sm focus:outline-none"
          />
        </div>

        <select
          value={maxDistanceKm}
          onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
          className="bg-white dark:bg-darkCard border border-neutral-200/50 dark:border-emerald-500/10 rounded-2xl px-4 py-3 text-xs font-bold focus:outline-none"
        >
          <option value={0}>Any Distance</option>
          <option value={2}>Within 2 km</option>
          <option value={5}>Within 5 km</option>
          <option value={15}>Within 15 km</option>
        </select>

        <select
          value={availabilityFilter}
          onChange={(e) =>
            setAvailabilityFilter(e.target.value as 'all' | 'expiring' | 'verified')
          }
          className="bg-white dark:bg-darkCard border border-neutral-200/50 dark:border-emerald-500/10 rounded-2xl px-4 py-3 text-xs font-bold focus:outline-none"
        >
          <option value="all">All Available</option>
          <option value="expiring">Expiring Within 72h</option>
          <option value="verified">NGO Verified Only</option>
        </select>
      </div>

      {/* Category Filter Pills */}
      <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-none">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`
              px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border
              ${
                selectedCategory === cat
                  ? 'bg-emerald-500 text-white border-emerald-500 shadow-md shadow-emerald-500/15'
                  : 'bg-white dark:bg-darkCard border-neutral-200/30 dark:border-emerald-950/10 text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900/50'
              }
            `}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Nearby Resources Map (only when real pinned items exist) */}
      {mapPins.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 flex items-center space-x-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-500" />
              <span>Nearby Resources Map</span>
            </span>
          </div>
          <MapView pins={mapPins} onPinClick={onSelectResource} />
        </div>
      )}

      {/* Smart Resource Matches */}
      {resourceMatches.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 flex items-center space-x-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-500" />
              <span>Smart Resource Matches</span>
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {resourceMatches.map(({ donation, matchPercentage, reason }) => (
              <GlassCard
                key={donation.id}
                hoverable
                onClick={() => onSelectResource(donation.id)}
                className="p-4 cursor-pointer border-emerald-500/20"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    {matchPercentage}% Match
                  </span>
                  {donation.coordinates && (
                    <span className="text-[10px] text-gray-400 font-semibold">
                      {formatDistance(calculateDistance(userCoordinates, donation.coordinates))}
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-extrabold truncate">{donation.title}</h4>
                <p className="text-[10px] text-gray-500 mt-1 line-clamp-1">{reason}</p>
              </GlassCard>
            ))}
          </div>
        </div>
      )}

      {/* AI Recommended For You */}
      {aiRecommendations.length > 0 && (
        <div className="space-y-3">
          <div className="flex justify-between items-center px-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500 flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-yellow-500" />
              <span>Recommended For You</span>
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {aiRecommendations.map((resource) => {
              const thumb = resource.imageUrl || resource.images?.[0] || '';
              return (
                <GlassCard
                  key={resource.id}
                  hoverable
                  onClick={() => onSelectResource(resource.id)}
                  className="p-4 flex cursor-pointer"
                >
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={resource.title}
                      className="w-20 h-20 rounded-xl object-cover border border-emerald-500/10 mr-4 shrink-0"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl bg-emerald-500/10 border border-emerald-500/10 mr-4 flex items-center justify-center text-emerald-500 shrink-0">
                      <Package className="w-7 h-7" />
                    </div>
                  )}
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-center space-x-1.5 mb-1">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                          {resource.category}
                        </span>
                        {resource.verified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                      </div>
                      <h3 className="text-xs font-extrabold truncate text-neutral-900 dark:text-white">
                        {resource.title}
                      </h3>
                      <p className="text-[10px] text-gray-500 mt-1 line-clamp-1">
                        {resource.description}
                      </p>
                    </div>
                    <div className="flex justify-between items-center text-[9px] text-gray-400 pt-2 font-medium">
                      <span className="truncate max-w-[110px]">By {resource.donorName}</span>
                      <span>
                        {resource.coordinates
                          ? formatDistance(calculateDistance(userCoordinates, resource.coordinates))
                          : resource.location}
                      </span>
                    </div>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Live Listings Feed */}
      <div className="space-y-4">
        <div className="flex justify-between items-center px-1">
          <span className="text-xs font-extrabold uppercase tracking-wider text-neutral-500">
            Live Community Listings
          </span>
          <span className="text-[10px] text-gray-400 font-bold">
            {filteredDonations.length} item(s)
          </span>
        </div>

        {filteredDonations.length === 0 ? (
          <GlassCard className="p-10 text-center space-y-3">
            <Package className="w-10 h-10 mx-auto text-emerald-500/60" />
            <div className="text-sm font-black text-neutral-900 dark:text-white">
              No items yet
            </div>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">
              There are currently no matching items in Firestore. Be the first to share a resource
              with your community!
            </p>
            <button
              onClick={onAddListingClick}
              className="inline-flex items-center space-x-2 bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>+ Post / Donate Item</span>
            </button>
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredDonations.map((resource) => {
              const cardImg = resource.imageUrl || resource.images?.[0] || '';
              const isMine = resource.donorId === currentUser?.uid;
              return (
                <GlassCard
                  key={resource.id}
                  hoverable
                  className="flex flex-col overflow-hidden cursor-pointer"
                  onClick={() => onSelectResource(resource.id)}
                >
                  <div className="relative h-40 w-full bg-emerald-500/5 flex items-center justify-center">
                    {cardImg ? (
                      <img
                        src={cardImg}
                        alt={resource.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center text-emerald-500/60">
                        <Package className="w-10 h-10 mb-1" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">
                          {resource.category}
                        </span>
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex items-center space-x-1.5">
                      <span className="bg-black/75 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                        {resource.category}
                      </span>
                      {resource.condition && (
                        <span className="bg-white/90 dark:bg-darkCard/90 text-neutral-800 dark:text-neutral-200 text-[9px] font-bold px-2 py-0.5 rounded-full">
                          {resource.condition}
                        </span>
                      )}
                      {isMine && (
                        <span className="bg-emerald-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                          Your Item
                        </span>
                      )}
                      {resource.verified && (
                        <span className="bg-blue-500 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center space-x-1">
                          <ShieldCheck className="w-3 h-3" />
                          <span>Verified</span>
                        </span>
                      )}
                    </div>
                    {!isMine && (
                      <button
                        onClick={async (e) => {
                          e.stopPropagation();
                          await toggleSaveDonation(resource.id);
                        }}
                        className="absolute top-3 right-3 p-2 bg-black/75 hover:bg-black/90 text-white rounded-full transition-colors"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            savedDonationIds.includes(resource.id)
                              ? 'fill-rose-500 stroke-rose-500'
                              : ''
                          }`}
                        />
                      </button>
                    )}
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

                    <div className="border-t border-neutral-200/50 dark:border-neutral-800/50 mt-4 pt-3 flex justify-between items-center text-[10px] text-gray-400 font-medium">
                      <span className="flex items-center space-x-1">
                        <User className="w-3 h-3 text-emerald-500" />
                        <span className="truncate max-w-[90px]">{resource.donorName}</span>
                      </span>
                      <span className="flex items-center space-x-1">
                        <MapPin className="w-3 h-3 text-emerald-500" />
                        <span className="truncate max-w-[100px]">
                          {resource.coordinates
                            ? formatDistance(calculateDistance(userCoordinates, resource.coordinates))
                            : resource.location}
                        </span>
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
      </div>
    </div>
  );
}
