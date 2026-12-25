'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiRequest } from '@/shared/lib/apiClient';
import { cn } from '@/shared/lib/cn';
import { propertiesAdminApi } from '../api/properties.api';
import type {
  AdminProperty,
  FurnishingType,
  ListingType,
  NearbyFacility,
  PossessionStatus,
  PropertyStatus,
} from '../types/property.types';

interface PropertyFormModalProps {
  isOpen: boolean;
  editing: AdminProperty | null;
  agents: { id: number; name: string }[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface ManagedLocation {
  id: number;
  name: string;
  level: string;
}

const STEPS = [
  { id: 1, title: 'Basic Info' },
  { id: 2, title: 'Location' },
  { id: 3, title: 'Pricing & Specs' },
  { id: 4, title: 'Images & Docs' },
  { id: 5, title: 'Amenities' },
  { id: 6, title: 'SEO & Publish' },
] as const;

const AMENITY_PRESETS = [
  'Sea View',
  '24/7 Security',
  'Swimming Pool',
  'Clubhouse',
  'Fitness Center',
  'Private Elevator',
  'Covered Parking',
  'Power Backup',
  'EV Charging',
  'Landscaped Gardens',
  'Concierge Desk',
  'Children Play Area',
];

const PROPERTY_TYPES = [
  'Apartment',
  'Penthouse',
  'Villa',
  'Commercial',
  'Plot',
  'Townhouse',
  'Retail Space',
  'Office Suite',
];

const CATEGORIES = ['Residential', 'Commercial', 'Luxury', 'Plot', 'New Project'];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
}

export function PropertyFormModal({
  isOpen,
  editing,
  agents,
  onClose,
  onSaved,
}: PropertyFormModalProps) {
  const [step, setStep] = useState(1);
  const [locations, setLocations] = useState<ManagedLocation[]>([]);

  // Step 1: Basic Info
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [projectName, setProjectName] = useState('');
  const [developerName, setDeveloperName] = useState('');
  const [reraNumber, setReraNumber] = useState('');
  const [listingType, setListingType] = useState<ListingType>('buy');
  const [propertyType, setPropertyType] = useState('Apartment');
  const [category, setCategory] = useState('Residential');
  const [description, setDescription] = useState('');
  const [agentId, setAgentId] = useState<string>('');

  // Step 2: Location
  const [country, setCountry] = useState('India');
  const [stateName, setStateName] = useState('Maharashtra');
  const [city, setCity] = useState('Mumbai');
  const [location, setLocation] = useState('Bandra');
  const [sector, setSector] = useState('');
  const [address, setAddress] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');

  // Step 3: Pricing & Specs
  const [price, setPrice] = useState('45000000');
  const [priceOnRequest, setPriceOnRequest] = useState(false);
  const [maintenanceCharges, setMaintenanceCharges] = useState('');
  const [bookingAmount, setBookingAmount] = useState('');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [balconies, setBalconies] = useState('2');
  const [carpetArea, setCarpetArea] = useState('1800');
  const [builtupArea, setBuiltupArea] = useState('');
  const [superBuiltupArea, setSuperBuiltupArea] = useState('');
  const [areaUnit, setAreaUnit] = useState('sq.ft.');
  const [floorNumber, setFloorNumber] = useState('');
  const [totalFloors, setTotalFloors] = useState('');
  const [furnishing, setFurnishing] = useState<FurnishingType>('Semi-Furnished');
  const [parking, setParking] = useState('2');
  const [facing, setFacing] = useState('East');
  const [possessionStatus, setPossessionStatus] = useState<PossessionStatus>('Ready to Move');
  const [possessionDate, setPossessionDate] = useState('');

  // Step 4: Media & Documents
  const [currentProp, setCurrentProp] = useState<AdminProperty | null>(null);
  const [initialImages, setInitialImages] = useState<string[]>([
    '/images/properties/penthouse.jpg',
  ]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newFloorPlanUrl, setNewFloorPlanUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [brochureUrl, setBrochureUrl] = useState('');
  const [virtualTourUrl, setVirtualTourUrl] = useState('');

  // Step 5: Amenities, Highlights & Nearby
  const [amenities, setAmenities] = useState<string[]>(['24/7 Security', 'Covered Parking']);
  const [customAmenity, setCustomAmenity] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [nearby, setNearby] = useState<NearbyFacility[]>([]);
  const [nearName, setNearName] = useState('');
  const [nearDist, setNearDist] = useState('');
  const [nearCat, setNearCat] = useState('Transit');

  // Step 6: SEO & Publish
  const [status, setStatus] = useState<PropertyStatus>('active');
  const [isFeatured, setIsFeatured] = useState(false);
  const [featuredOrder, setFeaturedOrder] = useState('0');
  const [isLuxury, setIsLuxury] = useState(false);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [ogImage, setOgImage] = useState('');

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    apiRequest<ManagedLocation[]>('/locations/public', { method: 'GET' })
      .then(setLocations)
      .catch(() => undefined);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setStep(1);
    setCurrentProp(editing);

    if (editing) {
      setTitle(editing.title);
      setSlug(editing.slug);
      setProjectName(editing.projectName ?? '');
      setDeveloperName(editing.developerName ?? '');
      setReraNumber(editing.reraNumber ?? '');
      setListingType(editing.listingType);
      setPropertyType(editing.propertyType);
      setCategory(editing.category);
      setDescription(editing.description);
      setAgentId(editing.agentId ? String(editing.agentId) : '');

      setCountry(editing.country || 'India');
      setStateName(editing.state || 'Maharashtra');
      setCity(editing.city);
      setLocation(editing.location);
      setSector(editing.sector ?? '');
      setAddress(editing.address);
      setPostalCode(editing.postalCode ?? '');
      setLatitude(editing.latitude !== null ? String(editing.latitude) : '');
      setLongitude(editing.longitude !== null ? String(editing.longitude) : '');

      setPrice(String(editing.price));
      setPriceOnRequest(editing.priceOnRequest);
      setMaintenanceCharges(
        editing.maintenanceCharges !== null ? String(editing.maintenanceCharges) : '',
      );
      setBookingAmount(editing.bookingAmount !== null ? String(editing.bookingAmount) : '');
      setIsNegotiable(editing.isNegotiable);
      setBedrooms(String(editing.bedrooms));
      setBathrooms(String(editing.bathrooms));
      setBalconies(String(editing.balconies ?? 1));
      setCarpetArea(String(editing.carpetArea));
      setBuiltupArea(editing.builtupArea ? String(editing.builtupArea) : '');
      setSuperBuiltupArea(editing.superBuiltupArea ? String(editing.superBuiltupArea) : '');
      setAreaUnit(editing.areaUnit || 'sq.ft.');
      setFloorNumber(editing.floorNumber ?? '');
      setTotalFloors(editing.totalFloors !== null ? String(editing.totalFloors) : '');
      setFurnishing(editing.furnishing);
      setParking(String(editing.parking));
      setFacing(editing.facing ?? '');
      setPossessionStatus(editing.possessionStatus);
      setPossessionDate(editing.possessionDate ?? '');

      setVideoUrl(editing.videoUrl ?? '');
      setBrochureUrl(editing.brochureUrl ?? '');
      setVirtualTourUrl(editing.virtualTourUrl ?? '');

      setAmenities(editing.amenities ?? []);
      setHighlightsText((editing.highlights ?? []).join('\n'));
      setNearby(editing.nearbyFacilities ?? []);

      setStatus(editing.status);
      setIsFeatured(editing.isFeatured);
      setFeaturedOrder(String(editing.featuredOrder ?? 0));
      setIsLuxury(editing.isLuxury);
      setSeoTitle(editing.seoTitle ?? '');
      setSeoDescription(editing.seoDescription ?? '');
      setCanonicalUrl(editing.canonicalUrl ?? '');
      setOgImage(editing.ogImage ?? '');
    } else {
      setTitle('');
      setSlug('');
      setProjectName('');
      setDeveloperName('');
      setReraNumber('');
      setListingType('buy');
      setPropertyType('Apartment');
      setCategory('Residential');
      setDescription('');
      setAgentId('');
      setCountry('India');
      setStateName('Maharashtra');
      setCity('Mumbai');
      setLocation('Bandra');
      setSector('');
      setAddress('');
      setPostalCode('');
      setLatitude('');
      setLongitude('');
      setPrice('45000000');
      setPriceOnRequest(false);
      setMaintenanceCharges('');
      setBookingAmount('');
      setIsNegotiable(true);
      setBedrooms('3');
      setBathrooms('3');
      setBalconies('2');
      setCarpetArea('1800');
      setBuiltupArea('');
      setSuperBuiltupArea('');
      setAreaUnit('sq.ft.');
      setFloorNumber('');
      setTotalFloors('');
      setFurnishing('Semi-Furnished');
      setParking('2');
      setFacing('East');
      setPossessionStatus('Ready to Move');
      setPossessionDate('');
      setInitialImages(['/images/properties/penthouse.jpg']);
      setVideoUrl('');
      setBrochureUrl('');
      setVirtualTourUrl('');
      setAmenities(['24/7 Security', 'Covered Parking', 'Clubhouse']);
      setHighlightsText('');
      setNearby([]);
      setStatus('active');
      setIsFeatured(false);
      setFeaturedOrder('0');
      setIsLuxury(false);
      setSeoTitle('');
      setSeoDescription('');
      setCanonicalUrl('');
      setOgImage('');
    }
  }, [editing, isOpen]);

  if (!isOpen) return null;

  const isPlotOrCommercial =
    propertyType === 'Plot' || propertyType === 'Commercial' || propertyType === 'Office Suite';

  const cities = locations.filter((l) => l.level === 'city');
  const localities = locations.filter((l) => l.level === 'locality' || l.level === 'sector');

  const toggleAmenity = (name: string) => {
    setAmenities((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name],
    );
  };

  const handleSave = async (overrideStatus?: PropertyStatus) => {
    setError(null);
    if (title.trim().length < 4) {
      setStep(1);
      setError('Property title must be at least 4 characters.');
      return;
    }
    if (description.trim().length < 10) {
      setStep(1);
      setError('Property description must be at least 10 characters.');
      return;
    }
    if (address.trim().length < 4) {
      setStep(2);
      setError('Please enter a valid street address in Step 2.');
      return;
    }

    setIsSaving(true);
    try {
      const targetStatus = overrideStatus ?? status;
      const highlights = highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        slug: slug.trim() || slugify(`${title}-${location}`),
        projectName: projectName.trim() || null,
        developerName: developerName.trim() || null,
        reraNumber: reraNumber.trim() || null,
        listingType,
        propertyType,
        category,
        price: priceOnRequest ? 0 : Math.max(0, Number(price) || 0),
        priceOnRequest,
        maintenanceCharges: maintenanceCharges ? Number(maintenanceCharges) : null,
        bookingAmount: bookingAmount ? Number(bookingAmount) : null,
        isNegotiable,
        country: country.trim() || 'India',
        state: stateName.trim() || 'Maharashtra',
        city: city.trim() || 'Mumbai',
        location: location.trim(),
        sector: sector.trim() || null,
        address: address.trim(),
        postalCode: postalCode.trim() || null,
        latitude: latitude ? Number(latitude) : null,
        longitude: longitude ? Number(longitude) : null,
        bedrooms: isPlotOrCommercial ? 0 : Math.max(0, Number(bedrooms) || 0),
        bathrooms: propertyType === 'Plot' ? 0 : Math.max(0, Number(bathrooms) || 0),
        balconies: isPlotOrCommercial ? 0 : Math.max(0, Number(balconies) || 0),
        carpetArea: Math.max(10, Number(carpetArea) || 500),
        builtupArea: builtupArea ? Number(builtupArea) : null,
        superBuiltupArea: superBuiltupArea ? Number(superBuiltupArea) : null,
        areaUnit: areaUnit.trim() || 'sq.ft.',
        floorNumber: floorNumber.trim() || null,
        totalFloors: totalFloors ? Number(totalFloors) : null,
        furnishing,
        parking: Math.max(0, Number(parking) || 0),
        facing: facing.trim() || null,
        possessionStatus,
        possessionDate: possessionDate.trim() || null,
        description: description.trim(),
        amenities,
        highlights,
        nearbyFacilities: nearby,
        videoUrl: videoUrl.trim() || null,
        brochureUrl: brochureUrl.trim() || null,
        virtualTourUrl: virtualTourUrl.trim() || null,
        status: targetStatus,
        isFeatured,
        featuredOrder: Number(featuredOrder) || 0,
        isLuxury,
        agentId: agentId ? Number(agentId) : null,
        seoTitle: seoTitle.trim() || null,
        seoDescription: seoDescription.trim() || null,
        canonicalUrl: canonicalUrl.trim() || null,
        ogImage: ogImage.trim() || null,
        ...(currentProp ? {} : { initialImages }),
      };

      if (currentProp) {
        await propertiesAdminApi.update(currentProp.id, payload);
      } else {
        await propertiesAdminApi.create(payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save property');
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadFiles = async (files: FileList | null, mediaType: 'image' | 'floor_plan') => {
    if (!files || files.length === 0 || !currentProp) return;
    try {
      const updated = await propertiesAdminApi.uploadMediaFiles(currentProp.id, files, mediaType);
      setCurrentProp(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    }
  };

  const handleReorderImage = async (index: number, direction: -1 | 1) => {
    if (!currentProp) return;
    const list = [...currentProp.images];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const temp = list[index];
    const swap = list[targetIdx];
    if (!temp || !swap) return;
    list[index] = swap;
    list[targetIdx] = temp;
    try {
      const updated = await propertiesAdminApi.reorderMedia(
        currentProp.id,
        list.map((m) => m.id),
      );
      setCurrentProp(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reorder images');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
      <button
        type="button"
        aria-label="Close backdrop"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
      />
      <div className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {currentProp ? `Edit Property #${currentProp.id}` : 'Add New Property'}
            </h2>
            <p className="text-xs text-slate-500">
              Step {step} of {STEPS.length}: {STEPS[step - 1]?.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 6-Step Progress Bar */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-slate-200 bg-slate-50 px-6 py-3 sm:grid-cols-6">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={cn(
                'flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-left text-[11px] font-semibold transition',
                step === s.id
                  ? 'bg-[#142B45] text-white'
                  : step > s.id
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-white text-slate-500 hover:bg-slate-100',
              )}
            >
              <span
                className={cn(
                  'flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px]',
                  step === s.id
                    ? 'bg-[#C5A46D] text-[#142B45]'
                    : step > s.id
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 text-slate-600',
                )}
              >
                {step > s.id ? <Check className="h-2.5 w-2.5" /> : s.id}
              </span>
              <span className="truncate">{s.title}</span>
            </button>
          ))}
        </div>

        {error && (
          <div className="mx-6 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 text-xs">
          {step === 1 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Property Title *</label>
                <input
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!currentProp) setSlug(slugify(`${e.target.value}-${location}`));
                  }}
                  placeholder="e.g. Imperial Sea-View Sky Penthouse in Worli"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#142B45]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">URL Slug</label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(slugify(e.target.value))}
                  placeholder="auto-generated-from-title"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 font-mono text-xs outline-none focus:border-[#142B45]"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Listing Purpose *</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value as ListingType)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value="buy">For Sale (Buy)</option>
                  <option value="rent">For Rent</option>
                  <option value="lease">For Lease</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Property Type *</label>
                <select
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  {PROPERTY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Project Name</label>
                <input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Optional (e.g. Lodha World Towers)"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Developer Name</label>
                <input
                  value={developerName}
                  onChange={(e) => setDeveloperName(e.target.value)}
                  placeholder="Optional (e.g. Oberoi Realty)"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">RERA Registration</label>
                <input
                  value={reraNumber}
                  onChange={(e) => setReraNumber(e.target.value)}
                  placeholder="e.g. P51900012345"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Assigned Advisor</label>
                <select
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                >
                  <option value="">Unassigned</option>
                  {agents.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Property Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe architecture, finishes, views, connectivity, and investment appeal..."
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm outline-none focus:border-[#142B45]"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Country</label>
                <input
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">State</label>
                <input
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">City *</label>
                <input
                  list="mtm-cities"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <datalist id="mtm-cities">
                  {cities.map((c) => (
                    <option key={c.id} value={c.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Locality / Area *</label>
                <input
                  list="mtm-localities"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bandra West, Worli, Powai"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
                <datalist id="mtm-localities">
                  {localities.map((l) => (
                    <option key={l.id} value={l.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Sector / Micro-Market</label>
                <input
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  placeholder="Optional (e.g. Pali Hill, Hiranandani Gardens)"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Postal Code</label>
                <input
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="e.g. 400050"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">Full Street Address *</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Building name, road, landmark, locality"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Latitude (Map)</label>
                <input
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="19.0596"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Longitude (Map)</label>
                <input
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="72.8295"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Price (INR) {priceOnRequest ? '(Hidden)' : '*'}
                  </label>
                  <input
                    type="number"
                    disabled={priceOnRequest}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Maintenance (INR / mo)
                  </label>
                  <input
                    type="number"
                    value={maintenanceCharges}
                    onChange={(e) => setMaintenanceCharges(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Booking Amount (INR)
                  </label>
                  <input
                    type="number"
                    value={bookingAmount}
                    onChange={(e) => setBookingAmount(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 rounded-xl bg-slate-50 px-4 py-3">
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={priceOnRequest}
                    onChange={(e) => setPriceOnRequest(e.target.checked)}
                  />
                  Price on Request
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isNegotiable}
                    onChange={(e) => setIsNegotiable(e.target.checked)}
                  />
                  Price Negotiable
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {!isPlotOrCommercial && (
                  <>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Bedrooms (BHK)</label>
                      <input
                        type="number"
                        min={0}
                        value={bedrooms}
                        onChange={(e) => setBedrooms(e.target.value)}
                        className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Bathrooms</label>
                      <input
                        type="number"
                        min={0}
                        value={bathrooms}
                        onChange={(e) => setBathrooms(e.target.value)}
                        className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-semibold text-slate-700">Balconies</label>
                      <input
                        type="number"
                        min={0}
                        value={balconies}
                        onChange={(e) => setBalconies(e.target.value)}
                        className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Carpet Area *</label>
                  <input
                    type="number"
                    min={10}
                    value={carpetArea}
                    onChange={(e) => setCarpetArea(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Built-up Area</label>
                  <input
                    type="number"
                    value={builtupArea}
                    onChange={(e) => setBuiltupArea(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Super Built-up Area</label>
                  <input
                    type="number"
                    value={superBuiltupArea}
                    onChange={(e) => setSuperBuiltupArea(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Area Unit</label>
                  <select
                    value={areaUnit}
                    onChange={(e) => setAreaUnit(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    <option value="sq.ft.">sq.ft.</option>
                    <option value="sq.m.">sq.m.</option>
                    <option value="sq.yd.">sq.yd.</option>
                    <option value="acres">acres</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Floor Number</label>
                  <input
                    value={floorNumber}
                    onChange={(e) => setFloorNumber(e.target.value)}
                    placeholder="e.g. 24th / Ground"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Total Floors</label>
                  <input
                    type="number"
                    value={totalFloors}
                    onChange={(e) => setTotalFloors(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Furnishing</label>
                  <select
                    value={furnishing}
                    onChange={(e) => setFurnishing(e.target.value as FurnishingType)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    <option value="Unfurnished">Unfurnished</option>
                    <option value="Semi-Furnished">Semi-Furnished</option>
                    <option value="Fully Furnished">Fully Furnished</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Parking Slots</label>
                  <input
                    type="number"
                    min={0}
                    value={parking}
                    onChange={(e) => setParking(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Facing</label>
                  <input
                    value={facing}
                    onChange={(e) => setFacing(e.target.value)}
                    placeholder="e.g. Sea / East / North-East"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Possession Status</label>
                  <select
                    value={possessionStatus}
                    onChange={(e) => setPossessionStatus(e.target.value as PossessionStatus)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    <option value="Ready to Move">Ready to Move</option>
                    <option value="Under Construction">Under Construction</option>
                    <option value="New Launch">New Launch</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Possession Date</label>
                  <input
                    value={possessionDate}
                    onChange={(e) => setPossessionDate(e.target.value)}
                    placeholder="Optional (e.g. Dec 2027 or Immediate)"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              {currentProp ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Property Gallery ({currentProp.images.length})
                    </h3>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#142B45] px-3.5 py-2 text-xs font-semibold text-white">
                      <Upload className="h-3.5 w-3.5 text-[#C5A46D]" />
                      Upload Photos
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handleUploadFiles(e.target.files, 'image')}
                      />
                    </label>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    {currentProp.images.map((img, idx) => (
                      <div
                        key={img.id}
                        className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
                      >
                        <img
                          src={img.url}
                          alt={img.altText || title}
                          className="h-28 w-full object-cover"
                        />
                        <div className="flex items-center justify-between p-2">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => void handleReorderImage(idx, -1)}
                              className="rounded border border-slate-200 bg-white p-1 disabled:opacity-30"
                              title="Move Left"
                            >
                              <ChevronLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === currentProp.images.length - 1}
                              onClick={() => void handleReorderImage(idx, 1)}
                              className="rounded border border-slate-200 bg-white p-1 disabled:opacity-30"
                              title="Move Right"
                            >
                              <ChevronRight className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const updated = await propertiesAdminApi.setFeaturedMedia(
                                  currentProp.id,
                                  img.id,
                                );
                                setCurrentProp(updated);
                              }}
                              className={cn(
                                'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                                img.isFeatured
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-white text-slate-600',
                              )}
                            >
                              <Star className="inline h-3 w-3" /> {img.isFeatured ? 'Primary' : 'Set'}
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await propertiesAdminApi.deleteMedia(currentProp.id, img.id);
                              setCurrentProp({
                                ...currentProp,
                                images: currentProp.images.filter((m) => m.id !== img.id),
                              });
                            }}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="Paste image URL from Media Library or external CDN"
                      className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newImageUrl.trim()) return;
                        const updated = await propertiesAdminApi.addMediaUrl(
                          currentProp.id,
                          newImageUrl.trim(),
                          'image',
                        );
                        setCurrentProp(updated);
                        setNewImageUrl('');
                      }}
                      className="rounded-xl border border-slate-300 px-3 text-xs font-semibold"
                    >
                      Add URL
                    </button>
                  </div>

                  <div className="flex gap-2">
                    <input
                      value={newFloorPlanUrl}
                      onChange={(e) => setNewFloorPlanUrl(e.target.value)}
                      placeholder="Add Floor Plan image URL"
                      className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (!newFloorPlanUrl.trim()) return;
                        const updated = await propertiesAdminApi.addMediaUrl(
                          currentProp.id,
                          newFloorPlanUrl.trim(),
                          'floor_plan',
                        );
                        setCurrentProp(updated);
                        setNewFloorPlanUrl('');
                      }}
                      className="rounded-xl border border-slate-300 px-3 text-xs font-semibold"
                    >
                      Add Floor Plan
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="font-semibold text-slate-800">Initial Gallery Image URLs</p>
                  <p className="text-[11px] text-slate-500">
                    Add initial image URLs now (first image becomes Primary). Once created, you can also upload files directly and reorder images.
                  </p>
                  <div className="flex gap-2">
                    <input
                      value={newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="/images/properties/penthouse.jpg or https://..."
                      className="h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newImageUrl.trim()) return;
                        setInitialImages((prev) => [...prev, newImageUrl.trim()]);
                        setNewImageUrl('');
                      }}
                      className="rounded-xl bg-[#142B45] px-3 text-xs font-semibold text-white"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {initialImages.map((url, idx) => (
                      <div
                        key={`${url}-${idx}`}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"
                      >
                        <span className="max-w-[200px] truncate">{url}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setInitialImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Video Walkthrough URL</label>
                  <input
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/..."
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Brochure PDF URL</label>
                  <input
                    value={brochureUrl}
                    onChange={(e) => setBrochureUrl(e.target.value)}
                    placeholder="https://.../brochure.pdf"
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">360° Virtual Tour URL</label>
                  <input
                    value={virtualTourUrl}
                    onChange={(e) => setVirtualTourUrl(e.target.value)}
                    placeholder="https://my.matterport.com/..."
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-xs"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div>
                <p className="mb-2 font-semibold text-slate-800">Select Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITY_PRESETS.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={cn(
                        'rounded-full border px-3 py-1.5 text-xs font-medium transition',
                        amenities.includes(a)
                          ? 'border-[#142B45] bg-[#142B45] text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
                      )}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    value={customAmenity}
                    onChange={(e) => setCustomAmenity(e.target.value)}
                    placeholder="Add custom amenity..."
                    className="h-9 flex-1 rounded-xl border border-slate-300 px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = customAmenity.trim();
                      if (clean && !amenities.includes(clean)) {
                        setAmenities((prev) => [...prev, clean]);
                      }
                      setCustomAmenity('');
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-800">
                  Key Property Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Uninterrupted Arabian Sea Views&#10;Private Elevator Lobby&#10;5 mins from Bandra-Worli Sea Link"
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs"
                />
              </div>

              <div>
                <p className="mb-2 font-semibold text-slate-800">Nearby Landmarks &amp; Facilities</p>
                <div className="grid gap-2 sm:grid-cols-4">
                  <input
                    value={nearName}
                    onChange={(e) => setNearName(e.target.value)}
                    placeholder="Place name"
                    className="h-9 rounded-xl border border-slate-300 px-3 sm:col-span-2"
                  />
                  <input
                    value={nearDist}
                    onChange={(e) => setNearDist(e.target.value)}
                    placeholder="e.g. 1.2 km"
                    className="h-9 rounded-xl border border-slate-300 px-3"
                  />
                  <div className="flex gap-1.5">
                    <input
                      value={nearCat}
                      onChange={(e) => setNearCat(e.target.value)}
                      placeholder="Category"
                      className="h-9 w-full rounded-xl border border-slate-300 px-2.5"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!nearName.trim() || !nearDist.trim()) return;
                        setNearby((prev) => [
                          ...prev,
                          { name: nearName.trim(), distance: nearDist.trim(), category: nearCat.trim() || 'Landmark' },
                        ]);
                        setNearName('');
                        setNearDist('');
                      }}
                      className="rounded-xl bg-[#142B45] px-3 text-white"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                {nearby.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {nearby.map((n, idx) => (
                      <span
                        key={`${n.name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {n.name} ({n.distance})
                        <button
                          type="button"
                          onClick={() => setNearby((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 6 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Publish Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  >
                    <option value="active">Published (Active)</option>
                    <option value="draft">Draft</option>
                    <option value="sold">Sold</option>
                    <option value="rented">Rented</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Featured Order</label>
                  <input
                    type="number"
                    min={0}
                    value={featuredOrder}
                    onChange={(e) => setFeaturedOrder(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2 pb-1">
                  <label className="flex items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                    />
                    Featured on Homepage
                  </label>
                  <label className="flex items-center gap-2 font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={isLuxury}
                      onChange={(e) => setIsLuxury(e.target.checked)}
                    />
                    Private Luxury Collection
                  </label>
                </div>
              </div>

              <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <p className="font-bold text-slate-900">SEO &amp; Social Sharing Metadata</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">SEO Meta Title</label>
                  <input
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={title || 'Property Title | MyTownMap'}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Meta Description</label>
                  <textarea
                    rows={2}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Concise 150-character search engine summary..."
                    className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Canonical URL</label>
                  <input
                    value={canonicalUrl}
                    onChange={(e) => setCanonicalUrl(e.target.value)}
                    placeholder="Optional canonical URL"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Social Share Image (OG)</label>
                  <input
                    value={ogImage}
                    onChange={(e) => setOgImage(e.target.value)}
                    placeholder="Defaults to primary property image"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs"
                  />
                </div>
              </div>

              {/* Live Summary Preview */}
              <div className="rounded-xl border border-slate-200 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Publishing Preview
                </p>
                <p className="mt-1 text-base font-bold text-[#142B45]">
                  {title || 'Untitled Property'}
                </p>
                <p className="text-xs text-slate-600">
                  {location}, {city} • {propertyType} ({listingType.toUpperCase()}) •{' '}
                  {priceOnRequest ? 'Price on Request' : `₹${Number(price || 0).toLocaleString('en-IN')}`}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Previous
            </button>
            {step < STEPS.length && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length, s + 1))}
                className="inline-flex items-center gap-1 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30]"
              >
                Next <ArrowRight className="h-3.5 w-3.5 text-[#C5A46D]" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave('draft')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              Save Draft
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#142B45] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D1D30] disabled:opacity-50"
            >
              {isSaving
                ? 'Saving...'
                : currentProp
                  ? 'Save Changes'
                  : status === 'draft'
                    ? 'Save Draft'
                    : 'Publish Property'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
