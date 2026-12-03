import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  ImagePlus,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  BRAND_NAME,
  PRICING_TIERS,
  TRAINING_PROGRAMS,
  type LaptopModel,
} from '../data/workstationData';
import { cleanMobileInput, safeFetchJson, useNetworkReachable } from '../utils/network';
import { BrandLogo } from './BrandLogo';
import { EASE_SETTLE } from './MotionPrimitives';

interface AdminInquiryRecord {
  id: string;
  contactName: string;
  contactEmail: string;
  selectionName: string;
  priceDisplay: string;
  notes: string;
  createdAt: string;
}

interface AdminTrainingRecord {
  id: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  childName: string;
  childAge: number;
  program: string;
  schedule: string;
  notes: string;
  createdAt: string;
}

interface AdminDeliveryRecord {
  id: string;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
  itemName: string;
  quantity: number;
  deliveryZone: string;
  deliveryFee: string;
  deliveryAddress: string;
  preferredWindow: string;
  notes: string;
  createdAt: string;
}

interface AdminRecordsData {
  totalUsers: number;
  inquiries: AdminInquiryRecord[];
  trainingRegistrations: AdminTrainingRecord[];
  deliveryRequests: AdminDeliveryRecord[];
}

interface StoreManagerModalProps {
  isOpen: boolean;
  initialTab?: 'prices' | 'add-laptop' | 'orders';
  initialEditLaptopId?: string | null;
  adminToken: string | null;
  requireVisitorLogin: boolean;
  laptops: LaptopModel[];
  prices: Record<string, string>;
  onClose: () => void;
  onAdminAuthenticated: (token: string) => void;
  onAdminLogout: () => void;
  onVisitorGateUpdated: (enabled: boolean) => void;
  onPricesUpdated: (nextPrices: Record<string, string>) => void;
  onPricesReset: () => void;
  onLaptopAdded: (laptop: LaptopModel) => void;
  onLaptopUpdated: (laptop: LaptopModel) => void;
  onLaptopDeleted: (laptopId: string) => void;
}

export function StoreManagerModal({
  isOpen,
  initialTab = 'prices',
  initialEditLaptopId = null,
  adminToken,
  requireVisitorLogin,
  laptops,
  prices,
  onClose,
  onAdminAuthenticated,
  onAdminLogout,
  onVisitorGateUpdated,
  onPricesUpdated,
  onPricesReset,
  onLaptopAdded,
  onLaptopUpdated,
  onLaptopDeleted,
}: StoreManagerModalProps) {
  const [activeTab, setActiveTab] = useState<'prices' | 'add-laptop' | 'orders'>(initialTab);
  const modalContainerRef = useRef<HTMLDivElement | null>(null);
  const [adminConfigured, setAdminConfigured] = useState<boolean | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authCanRetry, setAuthCanRetry] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const isOnline = useNetworkReachable();

  // Live database records state
  const [adminRecords, setAdminRecords] = useState<AdminRecordsData | null>(null);
  const [loadingAdminRecords, setLoadingAdminRecords] = useState(false);
  const [adminRecordsError, setAdminRecordsError] = useState('');

  // Price editing draft state
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [savingPrices, setSavingPrices] = useState(false);
  const [priceNotice, setPriceNotice] = useState('');
  const [priceError, setPriceError] = useState('');
  const [priceCanRetry, setPriceCanRetry] = useState(false);

  // Add / edit laptop state
  const [editingLaptopId, setEditingLaptopId] = useState<string | null>(null);
  const [laptopName, setLaptopName] = useState('');
  const [laptopCategory, setLaptopCategory] = useState('');
  const [laptopPrice, setLaptopPrice] = useState('');
  const [laptopSummary, setLaptopSummary] = useState('');
  const [spec1, setSpec1] = useState('');
  const [spec2, setSpec2] = useState('');
  const [spec3, setSpec3] = useState('');
  const [laptopImages, setLaptopImages] = useState<string[]>(['', '', '', '']);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [addingLaptop, setAddingLaptop] = useState(false);
  const [laptopNotice, setLaptopNotice] = useState('');
  const [laptopError, setLaptopError] = useState('');
  const [laptopCanRetry, setLaptopCanRetry] = useState(false);
  const [togglingGate, setTogglingGate] = useState(false);
  const [gateError, setGateError] = useState('');

  // Change owner passcode state
  const [showPasscodeForm, setShowPasscodeForm] = useState(false);
  const [newOwnerPasscode, setNewOwnerPasscode] = useState('');
  const [confirmNewOwnerPasscode, setConfirmNewOwnerPasscode] = useState('');
  const [savingPasscode, setSavingPasscode] = useState(false);
  const [passcodeNotice, setPasscodeNotice] = useState('');
  const [passcodeError, setPasscodeError] = useState('');

  const fetchAdminRecords = useCallback(async (token: string) => {
    setLoadingAdminRecords(true);
    setAdminRecordsError('');
    const res = await safeFetchJson<AdminRecordsData & { error?: string }>(
      '/api/admin/records',
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setLoadingAdminRecords(false);

    if (!res.ok || !res.data) {
      if (res.status === 401) {
        onAdminLogout();
      }
      setAdminRecordsError(res.error || 'Could not load live store activity.');
      return;
    }

    setAdminRecords({
      totalUsers: typeof res.data.totalUsers === 'number' ? res.data.totalUsers : 0,
      inquiries: Array.isArray(res.data.inquiries) ? res.data.inquiries : [],
      trainingRegistrations: Array.isArray(res.data.trainingRegistrations)
        ? res.data.trainingRegistrations
        : [],
      deliveryRequests: Array.isArray(res.data.deliveryRequests)
        ? res.data.deliveryRequests
        : [],
    });
  }, [onAdminLogout]);

  const clearLaptopForm = useCallback(() => {
    setEditingLaptopId(null);
    setLaptopName('');
    setLaptopCategory('');
    setLaptopPrice('');
    setLaptopSummary('');
    setSpec1('');
    setSpec2('');
    setSpec3('');
    setLaptopImages(['', '', '', '']);
    setIsNewArrival(true);
  }, []);

  const loadLaptopIntoForm = useCallback(
    (target: LaptopModel, scrollTop = true) => {
      const existingImgs = Array.from(
        new Set(
          (Array.isArray(target.images) && target.images.length > 0
            ? target.images
            : [target.image]
          ).filter(Boolean)
        )
      ).slice(0, 4);
      setEditingLaptopId(target.id);
      setLaptopName(target.name);
      setLaptopCategory(target.category);
      setLaptopPrice(prices[target.id] ?? target.defaultPrice);
      setLaptopSummary(target.summary);
      setSpec1(target.specs[0] ?? '');
      setSpec2(target.specs[1] ?? '');
      setSpec3(target.specs[2] ?? '');
      setLaptopImages([
        existingImgs[0] ?? '',
        existingImgs[1] ?? '',
        existingImgs[2] ?? '',
        existingImgs[3] ?? '',
      ]);
      setIsNewArrival(Boolean(target.isNewArrival));
      setLaptopError('');
      setLaptopCanRetry(false);
      setLaptopNotice('');
      setActiveTab('add-laptop');
      if (scrollTop) {
        modalContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [prices]
  );

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialEditLaptopId ? 'add-laptop' : initialTab);
    setPriceNotice('');
    setPriceError('');
    setPriceCanRetry(false);
    setLaptopNotice('');
    setLaptopError('');
    setLaptopCanRetry(false);
    setAuthError('');
    setAuthCanRetry(false);
    setGateError('');

    if (initialEditLaptopId) {
      const target = laptops.find((item) => item.id === initialEditLaptopId);
      if (target) {
        loadLaptopIntoForm(target, false);
      } else {
        clearLaptopForm();
      }
    } else {
      clearLaptopForm();
    }
    // Only run when modal opens or the requested initial tab/edit target changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialTab, initialEditLaptopId]);

  useEffect(() => {
    if (!isOpen) return;
    setDraftPrices(prices);
  }, [isOpen, prices]);

  useEffect(() => {
    if (!isOpen) return;
    if (!adminToken) {
      setAdminRecords(null);
      void safeFetchJson<{ configured?: boolean; error?: string }>(
        '/api/admin/status'
      ).then((res) => {
        if (res.ok && res.data) {
          setAdminConfigured(Boolean(res.data.configured));
        } else {
          setAdminConfigured(true);
        }
      });
    } else {
      void fetchAdminRecords(adminToken);
    }
  }, [isOpen, adminToken, fetchAdminRecords]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const submitAdminAuth = async () => {
    setAuthError('');
    setAuthCanRetry(false);
    const clean = cleanMobileInput(passcode);

    if (adminConfigured === false) {
      if (clean.length < 6) {
        setAuthError('Please choose an owner passcode of at least 6 characters.');
        return;
      }
      if (clean !== cleanMobileInput(confirmPasscode)) {
        setAuthError('Passcodes do not match.');
        return;
      }
    } else if (!clean) {
      setAuthError('Please enter your owner passcode.');
      return;
    }

    setAuthBusy(true);
    const endpoint =
      adminConfigured === false ? '/api/admin/claim' : '/api/admin/login';
    const res = await safeFetchJson<{ token?: string; error?: string }>(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: clean }),
    });
    setAuthBusy(false);

    if (!res.ok || !res.data?.token) {
      setAuthError(res.error || 'Could not unlock store manager.');
      setAuthCanRetry(res.isNetworkError);
      return;
    }

    setPasscode('');
    setConfirmPasscode('');
    setAdminConfigured(true);
    onAdminAuthenticated(res.data.token);
  };

  const handleAuthSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitAdminAuth();
  };

  const saveAllPrices = async () => {
    if (!adminToken) return;

    setPriceError('');
    setPriceCanRetry(false);
    setPriceNotice('');
    setSavingPrices(true);
    const res = await safeFetchJson<{
      customPrices?: Record<string, string>;
      error?: string;
    }>('/api/admin/prices', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ prices: draftPrices }),
    });
    setSavingPrices(false);

    if (!res.ok) {
      if (res.status === 401) onAdminLogout();
      setPriceError(res.error || 'Could not save prices.');
      setPriceCanRetry(res.isNetworkError);
      return;
    }

    onPricesUpdated(draftPrices);
    setPriceNotice('All updated prices are now live on the website.');
  };

  const handleSaveAllPrices = (event: FormEvent) => {
    event.preventDefault();
    void saveAllPrices();
  };

  const handleResetAllPrices = async () => {
    if (!adminToken) return;
    setPriceError('');
    setPriceCanRetry(false);
    setPriceNotice('');
    setSavingPrices(true);
    const res = await safeFetchJson('/api/admin/prices/reset', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });
    setSavingPrices(false);

    if (!res.ok) {
      if (res.status === 401) onAdminLogout();
      setPriceError(res.error || 'Could not reset prices.');
      setPriceCanRetry(res.isNetworkError);
      return;
    }

    onPricesReset();
    setPriceNotice('Default prices restored.');
  };

  const preparePhotoForUpload = async (
    file: File
  ): Promise<{ mimeType: string; dataUrl: string; approxBytes: number }> => {
    const readOriginal = () =>
      new Promise<{ mimeType: string; dataUrl: string; approxBytes: number }>(
        (resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            resolve({
              mimeType: file.type,
              dataUrl: String(reader.result || ''),
              approxBytes: file.size,
            });
          reader.onerror = () => reject(new Error('Could not read file.'));
          reader.readAsDataURL(file);
        }
      );

    // Automatically downscale & compress large mobile camera photos (> 1.2 MB)
    if (file.size <= 1_200_000 || typeof document === 'undefined') {
      return readOriginal();
    }

    try {
      const objectUrl = URL.createObjectURL(file);
      const loadedImg = await new Promise<HTMLImageElement>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Image decode failed'));
        img.src = objectUrl;
      });
      URL.revokeObjectURL(objectUrl);

      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(loadedImg.width || 1, loadedImg.height || 1));
      const targetWidth = Math.max(1, Math.round(loadedImg.width * scale));
      const targetHeight = Math.max(1, Math.round(loadedImg.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return readOriginal();

      ctx.drawImage(loadedImg, 0, 0, targetWidth, targetHeight);
      const outputMime = file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
      const compressedDataUrl = canvas.toDataURL(outputMime, 0.84);
      const base64Part = compressedDataUrl.split(',')[1] || '';
      const compressedBytes = Math.ceil((base64Part.length * 3) / 4);

      if (compressedBytes > 0 && compressedBytes < file.size) {
        return {
          mimeType: outputMime,
          dataUrl: compressedDataUrl,
          approxBytes: compressedBytes,
        };
      }
      return readOriginal();
    } catch {
      return readOriginal();
    }
  };

  const uploadSinglePhotoFile = async (
    file: File
  ): Promise<{ imageUrl?: string; error?: string; unauthorized?: boolean }> => {
    if (!adminToken) return { error: 'Owner session expired.' };
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      return { error: 'Please choose PNG, JPEG, or WebP laptop images.' };
    }

    const prepared = await preparePhotoForUpload(file);
    if (prepared.approxBytes > 4 * 1024 * 1024) {
      return { error: 'Image is still larger than 4 MB. Please pick a smaller photo.' };
    }

    const res = await safeFetchJson<{ imageUrl?: string; error?: string }>(
      '/api/admin/uploads',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: prepared.mimeType,
          dataBase64: prepared.dataUrl,
        }),
      },
      30000
    );

    if (!res.ok || !res.data?.imageUrl) {
      return {
        error: res.error || 'Photo upload failed. Please try again.',
        unauthorized: res.status === 401,
      };
    }

    return { imageUrl: res.data.imageUrl };
  };

  const handleSlotPhotoFileChange = async (
    slotIndex: number,
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file || !adminToken) return;

    setLaptopError('');
    setLaptopCanRetry(false);
    setLaptopNotice('');
    setUploadingPhoto(true);
    try {
      const result = await uploadSinglePhotoFile(file);
      if (result.unauthorized) onAdminLogout();
      if (!result.imageUrl) {
        setLaptopError(result.error || 'Photo upload failed.');
        return;
      }
      setLaptopImages((prev) => {
        const next = [...prev];
        next[slotIndex] = result.imageUrl!;
        return next;
      });
      setLaptopNotice(`Photo ${slotIndex + 1} uploaded and ready.`);
    } catch {
      setLaptopError('Could not read the selected image file.');
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const handleBatchPhotoFilesChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, 4);
    if (files.length === 0 || !adminToken) return;

    setLaptopError('');
    setLaptopCanRetry(false);
    setLaptopNotice('');
    setUploadingPhoto(true);

    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const result = await uploadSinglePhotoFile(file);
        if (result.unauthorized) {
          onAdminLogout();
          setLaptopError(result.error || 'Owner session expired.');
          return;
        }
        if (!result.imageUrl) {
          setLaptopError(result.error || 'One of the photos failed to upload.');
          continue;
        }
        uploadedUrls.push(result.imageUrl);
      }

      if (uploadedUrls.length > 0) {
        setLaptopImages((prev) => {
          const next = [...prev];
          let uploadCursor = 0;
          for (let i = 0; i < 4 && uploadCursor < uploadedUrls.length; i += 1) {
            if (!next[i].trim()) {
              next[i] = uploadedUrls[uploadCursor];
              uploadCursor += 1;
            }
          }
          for (let i = 0; i < 4 && uploadCursor < uploadedUrls.length; i += 1) {
            next[i] = uploadedUrls[uploadCursor];
            uploadCursor += 1;
          }
          return next;
        });
        setLaptopNotice(
          `${uploadedUrls.length} laptop ${uploadedUrls.length === 1 ? 'photo' : 'photos'} uploaded and ready.`
        );
      }
    } catch {
      setLaptopError('Could not read one of the selected image files.');
    } finally {
      setUploadingPhoto(false);
      event.target.value = '';
    }
  };

  const submitNewLaptop = async () => {
    if (!adminToken) return;

    setLaptopError('');
    setLaptopCanRetry(false);
    setLaptopNotice('');

    const cleanName = laptopName.trim();
    const cleanCategory = laptopCategory.trim();
    const cleanPrice = laptopPrice.trim();
    const cleanSummary = laptopSummary.trim();
    const cleanImages = Array.from(
      new Set(laptopImages.map((url) => url.trim()).filter(Boolean))
    ).slice(0, 4);
    const specs = [spec1.trim(), spec2.trim(), spec3.trim()].filter(Boolean);

    if (cleanName.length < 2) {
      setLaptopError('Please enter the laptop model name.');
      return;
    }
    if (cleanCategory.length < 2) {
      setLaptopError('Please enter the laptop brand or category.');
      return;
    }
    if (!cleanPrice || cleanPrice === '₦') {
      setLaptopError('Please enter the laptop price.');
      return;
    }
    if (cleanImages.length === 0) {
      setLaptopError('Please upload at least 1 picture (up to 4 photos) or paste a photo link.');
      return;
    }
    if (cleanSummary.length < 5) {
      setLaptopError('Please add a short description of the laptop.');
      return;
    }
    if (specs.length === 0) {
      setLaptopError('Please enter at least one specification.');
      return;
    }

    setAddingLaptop(true);
    const isEditing = Boolean(editingLaptopId);
    const endpoint = isEditing
      ? `/api/admin/laptops/${encodeURIComponent(editingLaptopId!)}`
      : '/api/admin/laptops';
    const res = await safeFetchJson<{ laptop?: LaptopModel; error?: string }>(endpoint, {
      method: isEditing ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: cleanName,
        category: cleanCategory,
        defaultPrice: cleanPrice,
        summary: cleanSummary,
        image: cleanImages[0],
        images: cleanImages,
        specs,
        isNewArrival,
      }),
    });
    setAddingLaptop(false);

    if (!res.ok || !res.data?.laptop) {
      if (res.status === 401) onAdminLogout();
      setLaptopError(
        res.error || (isEditing ? 'Could not update laptop.' : 'Could not add laptop.')
      );
      setLaptopCanRetry(res.isNetworkError);
      return;
    }

    if (isEditing) {
      onLaptopUpdated(res.data.laptop);
      clearLaptopForm();
      setLaptopNotice(`${res.data.laptop.name} has been updated on the website!`);
    } else {
      onLaptopAdded(res.data.laptop);
      clearLaptopForm();
      setLaptopNotice(`${res.data.laptop.name} is now live on the website!`);
    }
  };

  const handleAddLaptop = (event: FormEvent) => {
    event.preventDefault();
    void submitNewLaptop();
  };

  const handleDeleteCustomLaptop = async (id: string) => {
    if (!adminToken) return;
    setLaptopError('');
    setLaptopCanRetry(false);
    const res = await safeFetchJson(`/api/admin/laptops/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      if (editingLaptopId === id) {
        clearLaptopForm();
      }
      onLaptopDeleted(id);
    } else {
      if (res.status === 401) onAdminLogout();
      setLaptopError(res.error || 'Could not remove laptop listing.');
    }
  };

  const handleToggleVisitorGate = async () => {
    if (!adminToken || togglingGate) return;
    setGateError('');
    setTogglingGate(true);
    const nextValue = !requireVisitorLogin;
    const res = await safeFetchJson<{
      requireVisitorLogin?: boolean;
      error?: string;
    }>('/api/admin/access-config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ requireVisitorLogin: nextValue }),
    });
    setTogglingGate(false);

    if (res.ok && res.data && typeof res.data.requireVisitorLogin === 'boolean') {
      onVisitorGateUpdated(res.data.requireVisitorLogin);
    } else {
      if (res.status === 401) onAdminLogout();
      setGateError(res.error || 'Could not update visitor login gate setting.');
    }
  };

  const handleChangeOwnerPasscode = async (event: FormEvent) => {
    event.preventDefault();
    if (!adminToken) return;
    setPasscodeError('');
    setPasscodeNotice('');

    const cleanNew = cleanMobileInput(newOwnerPasscode);
    if (cleanNew.length < 6) {
      setPasscodeError('New passcode must be at least 6 characters.');
      return;
    }
    if (cleanNew !== cleanMobileInput(confirmNewOwnerPasscode)) {
      setPasscodeError('New passcodes do not match.');
      return;
    }

    setSavingPasscode(true);
    const res = await safeFetchJson<{ token?: string; error?: string }>(
      '/api/admin/passcode',
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ newPasscode: cleanNew }),
      }
    );
    setSavingPasscode(false);

    if (!res.ok) {
      if (res.status === 401) onAdminLogout();
      setPasscodeError(res.error || 'Could not update passcode.');
      return;
    }
    if (res.data?.token) {
      onAdminAuthenticated(res.data.token);
    }
    setNewOwnerPasscode('');
    setConfirmNewOwnerPasscode('');
    setPasscodeNotice('Owner passcode updated successfully.');
  };

  const customLaptops = laptops.filter((item) => item.isCustom);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="store-manager-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_SETTLE }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#081226]/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="store-manager-title"
        >
          <motion.div
            ref={modalContainerRef}
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22, ease: EASE_SETTLE }}
            className="relative max-h-[94dvh] sm:max-h-[90dvh] w-full max-w-2xl overflow-y-auto overscroll-contain rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 bg-white p-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-[#0F172A] shadow-2xl sm:p-8"
          >
            <div
              aria-hidden="true"
              className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden"
            />

            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <BrandLogo
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-[#081226] object-cover"
                  alt={`${BRAND_NAME} logo`}
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold tracking-wide text-[#2563EB]">
                    {BRAND_NAME} Store Manager
                  </p>
                  <h2
                    id="store-manager-title"
                    className="truncate text-lg font-bold text-[#081226] sm:text-2xl sm:whitespace-normal"
                  >
                    {adminToken
                      ? 'Store Owner Dashboard'
                      : adminConfigured === false
                      ? 'Set Owner Passcode'
                      : 'Owner Unlock'}
                  </h2>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {adminToken && (
                  <button
                    type="button"
                    onClick={onAdminLogout}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#334155] transition-colors hover:border-[#E04F00] hover:text-[#E04F00] cursor-pointer"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Lock</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close store manager"
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-[#F8FAFC] text-[#334155] transition-colors hover:border-[#2563EB] hover:text-[#081226] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {!isOnline && (
              <div
                role="status"
                className="mt-4 flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-950"
              >
                <WifiOff className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                <span>
                  You are currently offline. Reconnect to mobile data or Wi-Fi to save changes.
                </span>
              </div>
            )}

            {!adminToken ? (
              <form onSubmit={handleAuthSubmit} noValidate className="mt-5 space-y-4 sm:mt-6">
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 sm:p-4 text-xs sm:text-sm text-[#475569]">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                  <p>
                    {adminConfigured === false
                      ? 'Create a private owner passcode (one-time setup) so only you can change live prices and upload brand new laptops anytime.'
                      : 'Enter your owner passcode to change prices or publish new laptop listings.'}
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="owner-passcode"
                    className="block text-xs font-semibold text-[#0F172A]"
                  >
                    {adminConfigured === false ? 'Create Owner Passcode' : 'Owner Passcode'}
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="owner-passcode"
                      type={showPasscode ? 'text' : 'password'}
                      required
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint={adminConfigured === false ? 'next' : 'go'}
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder="Enter owner passcode"
                      className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-12 pl-3.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                      className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-[#081226] cursor-pointer"
                    >
                      {showPasscode ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {adminConfigured === false && (
                  <div>
                    <label
                      htmlFor="owner-confirm-passcode"
                      className="block text-xs font-semibold text-[#0F172A]"
                    >
                      Confirm Passcode
                    </label>
                    <input
                      id="owner-confirm-passcode"
                      type={showPasscode ? 'text' : 'password'}
                      required
                      autoComplete="off"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      enterKeyHint="go"
                      value={confirmPasscode}
                      onChange={(e) => setConfirmPasscode(e.target.value)}
                      placeholder="Re-enter your owner passcode"
                      className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-1 focus:ring-[#2563EB]"
                    />
                  </div>
                )}

                {authError && (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                      <span className="break-words">{authError}</span>
                    </div>
                    {authCanRetry && (
                      <button
                        type="button"
                        onClick={() => void submitAdminAuth()}
                        className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 cursor-pointer"
                >
                  {authBusy
                    ? 'Please wait...'
                    : adminConfigured === false
                    ? 'Save Passcode & Unlock'
                    : 'Unlock Store Manager'}
                </button>
              </form>
            ) : (
              <div className="mt-6">
                {/* Visitor Access Gate Toggle & Passcode Update (Owner Only) */}
                <div className="mb-5 space-y-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold text-[#081226]">
                        Require Visitor Login on Desktop Before Entering Website
                      </p>
                      <p className="mt-0.5 text-xs text-[#475569]">
                        {requireVisitorLogin
                          ? 'Desktop gate enabled: desktop visitors log in first, while mobile phone users access the website directly.'
                          : 'Disabled: anyone on desktop or mobile can browse the website without logging in first.'}
                      </p>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center shrink-0">
                      <button
                        type="button"
                        disabled={togglingGate}
                        onClick={handleToggleVisitorGate}
                        className={`inline-flex min-h-[44px] items-center justify-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          requireVisitorLogin
                            ? 'bg-[#2563EB] text-white hover:bg-[#1D4ED8]'
                            : 'border border-slate-300 bg-white text-[#334155] hover:border-[#2563EB]'
                        }`}
                      >
                        {togglingGate
                          ? 'Saving...'
                          : requireVisitorLogin
                          ? 'Login Gate: ON'
                          : 'Login Gate: OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasscodeForm((prev) => !prev);
                          setPasscodeError('');
                          setPasscodeNotice('');
                        }}
                        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer whitespace-nowrap"
                      >
                        {showPasscodeForm ? 'Hide Passcode' : 'Change Passcode'}
                      </button>
                    </div>
                  </div>

                  {gateError && (
                    <p role="alert" className="text-xs font-medium text-[#E04F00]">
                      {gateError}
                    </p>
                  )}

                  {showPasscodeForm && (
                    <form
                      onSubmit={handleChangeOwnerPasscode}
                      className="border-t border-slate-200 pt-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <input
                          type="password"
                          required
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={newOwnerPasscode}
                          onChange={(e) => setNewOwnerPasscode(e.target.value)}
                          placeholder="New passcode (6+ characters)"
                          aria-label="New owner passcode"
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                        />
                        <input
                          type="password"
                          required
                          autoComplete="off"
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          value={confirmNewOwnerPasscode}
                          onChange={(e) => setConfirmNewOwnerPasscode(e.target.value)}
                          placeholder="Confirm new passcode"
                          aria-label="Confirm new owner passcode"
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base sm:text-xs text-[#0F172A] focus:border-[#2563EB] focus:outline-none"
                        />
                      </div>
                      {passcodeError && (
                        <p className="text-xs font-medium text-[#E04F00]">{passcodeError}</p>
                      )}
                      {passcodeNotice && (
                        <p className="text-xs font-semibold text-[#2563EB]">{passcodeNotice}</p>
                      )}
                      <button
                        type="submit"
                        disabled={savingPasscode}
                        className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center rounded-lg bg-[#081226] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E3A6E] disabled:opacity-60 cursor-pointer"
                      >
                        {savingPasscode ? 'Updating...' : 'Save New Owner Passcode'}
                      </button>
                    </form>
                  )}
                </div>

                {/* Tabs */}
                <div className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('prices')}
                    className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
                      activeTab === 'prices'
                        ? 'bg-[#081226] text-white'
                        : 'text-[#475569] hover:text-[#081226]'
                    }`}
                  >
                    Edit Prices
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('add-laptop')}
                    className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
                      activeTab === 'add-laptop'
                        ? 'bg-[#081226] text-white'
                        : 'text-[#475569] hover:text-[#081226]'
                    }`}
                  >
                    Add / Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('orders');
                      if (adminToken) {
                        void fetchAdminRecords(adminToken);
                      }
                    }}
                    className={`min-h-[44px] rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer truncate ${
                      activeTab === 'orders'
                        ? 'bg-[#081226] text-white'
                        : 'text-[#475569] hover:text-[#081226]'
                    }`}
                  >
                    Orders &amp; Activity
                  </button>
                </div>

                {activeTab === 'prices' ? (
                  <form onSubmit={handleSaveAllPrices} className="mt-5 space-y-6">
                    <div>
                      <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Laptops ({laptops.length})
                      </h3>
                      {laptops.length === 0 ? (
                        <p className="mt-2.5 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:text-sm text-[#475569]">
                          No laptops published yet. Add a laptop in the Add Laptop tab to manage its live price here.
                        </p>
                      ) : (
                        <div className="mt-2.5 space-y-2.5">
                          {laptops.map((laptop) => (
                            <div
                              key={laptop.id}
                              className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#081226]">
                                  {laptop.name}
                                </p>
                                <p className="text-xs text-[#64748B]">{laptop.category}</p>
                              </div>
                              <input
                                type="text"
                                aria-label={`Price for ${laptop.name}`}
                                value={draftPrices[laptop.id] ?? laptop.defaultPrice}
                                onChange={(e) =>
                                  setDraftPrices((prev) => ({
                                    ...prev,
                                    [laptop.id]: e.target.value,
                                  }))
                                }
                                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base sm:text-sm font-bold text-[#081226] tabular-nums focus:border-[#2563EB] focus:outline-none sm:w-44"
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Workstations
                      </h3>
                      <div className="mt-2.5 space-y-2.5">
                        {PRICING_TIERS.map((tier) => (
                          <div
                            key={tier.id}
                            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#081226]">
                                {tier.name}
                              </p>
                              <p className="text-xs text-[#64748B]">{tier.billingNote}</p>
                            </div>
                            <input
                              type="text"
                              aria-label={`Price for ${tier.name}`}
                              value={draftPrices[tier.id] ?? tier.defaultPrice}
                              onChange={(e) =>
                                setDraftPrices((prev) => ({
                                  ...prev,
                                  [tier.id]: e.target.value,
                                }))
                              }
                              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base sm:text-sm font-bold text-[#081226] tabular-nums focus:border-[#2563EB] focus:outline-none sm:w-44"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Youth Computer Training
                      </h3>
                      <div className="mt-2.5 space-y-2.5">
                        {TRAINING_PROGRAMS.map((program) => (
                          <div
                            key={program.id}
                            className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#081226]">
                                {program.title}
                              </p>
                              <p className="text-xs text-[#64748B]">{program.ageRange}</p>
                            </div>
                            <input
                              type="text"
                              aria-label={`Price for ${program.title}`}
                              value={draftPrices[program.id] ?? program.defaultPrice}
                              onChange={(e) =>
                                setDraftPrices((prev) => ({
                                  ...prev,
                                  [program.id]: e.target.value,
                                }))
                              }
                              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-base sm:text-sm font-bold text-[#081226] tabular-nums focus:border-[#2563EB] focus:outline-none sm:w-44"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {priceError && (
                      <div
                        role="alert"
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                          <span>{priceError}</span>
                        </div>
                        {priceCanRetry && (
                          <button
                            type="button"
                            onClick={() => void saveAllPrices()}
                            className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" aria-hidden="true" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    )}

                    {priceNotice && (
                      <div className="flex items-center gap-2 rounded-lg border border-[#2563EB]/30 bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#081226]">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                        <span>{priceNotice}</span>
                      </div>
                    )}

                    <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-2.5 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-1 backdrop-blur-sm sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:border-0 sm:bg-transparent sm:px-0 sm:pt-0 sm:pb-0">
                      <button
                        type="button"
                        onClick={handleResetAllPrices}
                        disabled={savingPrices}
                        className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#334155] hover:border-[#2563EB] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Reset Defaults</span>
                      </button>

                      <button
                        type="submit"
                        disabled={savingPrices}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#E04F00] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span>{savingPrices ? 'Saving...' : 'Save All Prices'}</span>
                      </button>
                    </div>
                  </form>
                ) : activeTab === 'add-laptop' ? (
                  <div className="mt-5 space-y-6">
                    {editingLaptopId && (
                      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[#2563EB]/35 bg-[#EFF6FF] px-3.5 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#081226] truncate">
                            Editing: {laptopName || 'Selected Laptop'}
                          </p>
                          <p className="text-[11px] text-[#475569]">
                            Update any picture, name, price, description, or specs below, then save.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={clearLaptopForm}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-semibold text-[#334155] hover:border-[#E04F00] hover:text-[#E04F00] cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Cancel Edit</span>
                        </button>
                      </div>
                    )}

                    <form onSubmit={handleAddLaptop} noValidate className="space-y-4">
                      {/* Up to 4 Photo Uploads or URLs */}
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#0F172A]">
                              Laptop Pictures ({laptopImages.filter((u) => u.trim()).length}/4)
                            </p>
                            <p className="text-[11px] text-[#64748B]">
                              Upload up to 4 angles (front, keyboard, sides, ports) so buyers can inspect clearly.
                            </p>
                          </div>
                          <label className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-[#EFF6FF] cursor-pointer">
                            <ImagePlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>
                              {uploadingPhoto ? 'Uploading...' : 'Select up to 4 Photos'}
                            </span>
                            <input
                              type="file"
                              multiple
                              accept="image/png,image/jpeg,image/webp"
                              onChange={handleBatchPhotoFilesChange}
                              disabled={uploadingPhoto}
                              className="sr-only"
                            />
                          </label>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {laptopImages.map((slotUrl, slotIdx) => {
                            const hasPreview = /^(\/uploads\/|\/src\/assets\/|https?:\/\/)/i.test(
                              slotUrl.trim()
                            );
                            return (
                              <div
                                key={`laptop-photo-slot-${slotIdx}`}
                                className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11px] font-semibold text-[#081226]">
                                    {slotIdx === 0 ? 'Photo 1 (Main Cover)' : `Photo ${slotIdx + 1}`}
                                  </span>
                                  {slotUrl.trim() && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLaptopImages((prev) => {
                                          const next = [...prev];
                                          next[slotIdx] = '';
                                          return next;
                                        })
                                      }
                                      aria-label={`Clear photo ${slotIdx + 1}`}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-[#E04F00] cursor-pointer"
                                    >
                                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                                    </button>
                                  )}
                                </div>

                                <div className="flex items-center gap-2.5">
                                  {hasPreview ? (
                                    <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-[#081226]">
                                      <img
                                        src={slotUrl.trim()}
                                        alt={`Laptop photo ${slotIdx + 1}`}
                                        referrerPolicy="no-referrer"
                                        className="h-full w-full object-cover"
                                      />
                                    </div>
                                  ) : (
                                    <label className="flex h-14 w-20 shrink-0 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] text-[#2563EB] hover:border-[#2563EB] cursor-pointer">
                                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                                      <span className="mt-0.5 text-[10px] font-semibold">Upload</span>
                                      <input
                                        type="file"
                                        accept="image/png,image/jpeg,image/webp"
                                        onChange={(e) => void handleSlotPhotoFileChange(slotIdx, e)}
                                        disabled={uploadingPhoto}
                                        className="sr-only"
                                      />
                                    </label>
                                  )}

                                  <input
                                    type="url"
                                    aria-label={`Photo ${slotIdx + 1} URL`}
                                    value={slotUrl}
                                    onChange={(e) =>
                                      setLaptopImages((prev) => {
                                        const next = [...prev];
                                        next[slotIdx] = e.target.value;
                                        return next;
                                      })
                                    }
                                    placeholder={
                                      hasPreview ? 'Photo ready' : 'Or paste https:// link'
                                    }
                                    className="min-h-[40px] min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="new-laptop-name"
                            className="block text-xs font-semibold text-[#0F172A]"
                          >
                            Laptop Model Name
                          </label>
                          <input
                            id="new-laptop-name"
                            type="text"
                            required
                            value={laptopName}
                            onChange={(e) => setLaptopName(e.target.value)}
                            placeholder="Enter laptop model name"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="new-laptop-price"
                            className="block text-xs font-semibold text-[#0F172A]"
                          >
                            Price (₦)
                          </label>
                          <input
                            id="new-laptop-price"
                            type="text"
                            required
                            value={laptopPrice}
                            onChange={(e) => setLaptopPrice(e.target.value)}
                            placeholder="Enter price (₦)"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base sm:text-sm font-bold text-[#0F172A] tabular-nums placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="new-laptop-category"
                            className="block text-xs font-semibold text-[#0F172A]"
                          >
                            Brand / Category
                          </label>
                          <input
                            id="new-laptop-category"
                            type="text"
                            required
                            value={laptopCategory}
                            onChange={(e) => setLaptopCategory(e.target.value)}
                            placeholder="Enter brand or category"
                            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                          />
                        </div>

                        <label className="flex items-center gap-2.5 sm:pt-6 text-xs font-semibold text-[#081226] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isNewArrival}
                            onChange={(e) => setIsNewArrival(e.target.checked)}
                            className="h-4 w-4 rounded border-slate-300 text-[#2563EB]"
                          />
                          <span>Label as Brand New Arrival</span>
                        </label>
                      </div>

                      <div>
                        <label
                          htmlFor="new-laptop-summary"
                          className="block text-xs font-semibold text-[#0F172A]"
                        >
                          Short Description
                        </label>
                        <textarea
                          id="new-laptop-summary"
                          rows={2}
                          required
                          value={laptopSummary}
                          onChange={(e) => setLaptopSummary(e.target.value)}
                          placeholder="Describe the laptop condition, use case, and key features"
                          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                        />
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-[#0F172A]">
                          Key Specifications (up to 3)
                        </p>
                        <input
                          type="text"
                          value={spec1}
                          onChange={(e) => setSpec1(e.target.value)}
                          placeholder="Specification 1 (display & processor)"
                          className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={spec2}
                          onChange={(e) => setSpec2(e.target.value)}
                          placeholder="Specification 2 (RAM & storage)"
                          className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={spec3}
                          onChange={(e) => setSpec3(e.target.value)}
                          placeholder="Specification 3 (condition & warranty)"
                          className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base sm:text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
                        />
                      </div>

                      {laptopError && (
                        <div
                          role="alert"
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-2">
                            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                            <span>{laptopError}</span>
                          </div>
                          {laptopCanRetry && (
                            <button
                              type="button"
                              onClick={() => void submitNewLaptop()}
                              className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-md border border-orange-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#081226] hover:border-[#2563EB] cursor-pointer"
                            >
                              <RefreshCw className="h-3 w-3" aria-hidden="true" />
                              <span>Retry</span>
                            </button>
                          )}
                        </div>
                      )}

                      {laptopNotice && (
                        <div className="flex items-center gap-2 rounded-lg border border-[#2563EB]/30 bg-[#EFF6FF] px-3 py-2 text-xs font-semibold text-[#081226]">
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                          <span>{laptopNotice}</span>
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5 sm:flex-row">
                        <button
                          type="submit"
                          disabled={addingLaptop || uploadingPhoto}
                          className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#E04F00] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#F25C05] disabled:opacity-60 cursor-pointer"
                        >
                          {editingLaptopId ? (
                            <Save className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <Plus className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>
                            {editingLaptopId
                              ? addingLaptop
                                ? 'Saving Changes...'
                                : 'Save Laptop Changes'
                              : addingLaptop
                              ? 'Publishing...'
                              : 'Add Laptop to Website'}
                          </span>
                        </button>

                        {editingLaptopId && (
                          <button
                            type="button"
                            onClick={clearLaptopForm}
                            className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-[#334155] hover:border-[#2563EB] cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </form>

                    <div className="border-t border-slate-200 pt-5">
                      <h3 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Published Laptops ({customLaptops.length})
                      </h3>
                      {customLaptops.length === 0 ? (
                        <p className="mt-3 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:text-sm text-[#475569]">
                          No laptops published yet. Added laptops will appear here for live management.
                        </p>
                      ) : (
                        <ul className="mt-3 space-y-2.5">
                          {customLaptops.map((item) => {
                            const isCurrentlyEditing = editingLaptopId === item.id;
                            return (
                              <li
                                key={item.id}
                                className={`flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                                  isCurrentlyEditing
                                    ? 'border-[#2563EB] bg-[#EFF6FF]'
                                    : 'border-slate-200 bg-[#F8FAFC]'
                                }`}
                              >
                                <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <img
                                    src={item.image}
                                    alt={item.name}
                                    referrerPolicy="no-referrer"
                                    className="h-11 w-14 shrink-0 rounded-lg border border-slate-200 object-cover"
                                  />
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-semibold text-[#081226]">
                                      {item.name}
                                    </p>
                                    <p className="font-mono text-xs text-[#2563EB] tabular-nums">
                                      {prices[item.id] ?? item.defaultPrice}
                                      {(item.images?.length ?? 1) > 1 && (
                                        <span className="ml-2 font-sans text-[11px] font-medium text-[#64748B]">
                                          · {item.images?.length} photos
                                        </span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => loadLaptopIntoForm(item)}
                                    aria-label={`Edit ${item.name}`}
                                    className="inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#081226] hover:border-[#2563EB] hover:text-[#2563EB] cursor-pointer"
                                  >
                                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>{isCurrentlyEditing ? 'Editing' : 'Edit'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteCustomLaptop(item.id)}
                                    aria-label={`Remove ${item.name}`}
                                    className="inline-flex min-h-[40px] flex-1 sm:flex-none items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#334155] hover:border-[#E04F00] hover:text-[#E04F00] cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Remove</span>
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <ClipboardList className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
                        <h3 className="text-xs font-semibold tracking-wide text-[#081226] uppercase">
                          Live Database Records
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (adminToken) {
                            void fetchAdminRecords(adminToken);
                          }
                        }}
                        disabled={loadingAdminRecords}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#081226] transition-colors hover:border-[#2563EB] disabled:opacity-60 cursor-pointer"
                      >
                        <RefreshCw
                          className={`h-3.5 w-3.5 text-[#2563EB] ${loadingAdminRecords ? 'animate-spin' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{loadingAdminRecords ? 'Loading...' : 'Refresh'}</span>
                      </button>
                    </div>

                    {adminRecordsError && (
                      <div
                        role="alert"
                        className="flex items-center gap-2 rounded-lg border border-orange-300 bg-orange-50 px-3 py-2.5 text-xs font-medium text-orange-900"
                      >
                        <AlertCircle className="h-4 w-4 shrink-0 text-[#E04F00]" aria-hidden="true" />
                        <span>{adminRecordsError}</span>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                        <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                          {adminRecords ? adminRecords.totalUsers : loadingAdminRecords ? '—' : 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#64748B]">Registered Buyers</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                        <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                          {adminRecords ? adminRecords.inquiries.length : loadingAdminRecords ? '—' : 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#64748B]">Hardware Inquiries</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                        <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                          {adminRecords
                            ? adminRecords.trainingRegistrations.length
                            : loadingAdminRecords
                            ? '—'
                            : 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#64748B]">Child Training</p>
                      </div>
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                        <p className="font-mono text-lg font-bold text-[#081226] tabular-nums">
                          {adminRecords
                            ? adminRecords.deliveryRequests.length
                            : loadingAdminRecords
                            ? '—'
                            : 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#64748B]">Delivery Requests</p>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Hardware &amp; Laptop Inquiries
                      </h4>
                      {loadingAdminRecords && !adminRecords ? (
                        <p className="mt-2 text-xs text-[#64748B]">Loading inquiries...</p>
                      ) : !adminRecords || adminRecords.inquiries.length === 0 ? (
                        <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:text-sm text-[#475569]">
                          No hardware inquiries submitted yet.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2.5">
                          {adminRecords.inquiries.map((inq) => (
                            <li
                              key={inq.id}
                              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-semibold text-[#081226]">
                                  {inq.selectionName}
                                </p>
                                <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                                  {inq.priceDisplay}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-[#334155]">
                                {inq.contactName} · {inq.contactEmail}
                              </p>
                              {inq.notes && (
                                <p className="mt-1 text-xs text-[#475569]">{inq.notes}</p>
                              )}
                              <p className="mt-1.5 text-[11px] text-[#64748B]">
                                {new Date(inq.createdAt).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Child Computer Training Registrations
                      </h4>
                      {loadingAdminRecords && !adminRecords ? (
                        <p className="mt-2 text-xs text-[#64748B]">Loading registrations...</p>
                      ) : !adminRecords || adminRecords.trainingRegistrations.length === 0 ? (
                        <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:text-sm text-[#475569]">
                          No child training registrations submitted yet.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2.5">
                          {adminRecords.trainingRegistrations.map((reg) => (
                            <li
                              key={reg.id}
                              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-semibold text-[#081226]">
                                  {reg.childName} (Age {reg.childAge})
                                </p>
                                <span className="text-xs font-medium text-[#2563EB]">
                                  {reg.schedule}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-[#334155]">
                                {reg.program}
                              </p>
                              <p className="mt-1 text-xs text-[#475569]">
                                Parent: {reg.parentName} · {reg.parentPhone} · {reg.parentEmail}
                              </p>
                              <p className="mt-1.5 text-[11px] text-[#64748B]">
                                {new Date(reg.createdAt).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold tracking-wide text-[#2563EB]">
                        Delivery Requests
                      </h4>
                      {loadingAdminRecords && !adminRecords ? (
                        <p className="mt-2 text-xs text-[#64748B]">Loading delivery requests...</p>
                      ) : !adminRecords || adminRecords.deliveryRequests.length === 0 ? (
                        <p className="mt-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5 text-xs sm:text-sm text-[#475569]">
                          No delivery requests submitted yet.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-2.5">
                          {adminRecords.deliveryRequests.map((reqItem) => (
                            <li
                              key={reqItem.id}
                              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5"
                            >
                              <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <p className="text-sm font-semibold text-[#081226]">
                                  {reqItem.quantity}x {reqItem.itemName}
                                </p>
                                <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
                                  {reqItem.deliveryFee}
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-medium text-[#334155]">
                                {reqItem.recipientName} · {reqItem.recipientPhone}
                              </p>
                              <p className="mt-1 text-xs text-[#475569]">
                                {reqItem.deliveryZone} · {reqItem.deliveryAddress} ({reqItem.preferredWindow})
                              </p>
                              <p className="mt-1.5 text-[11px] text-[#64748B]">
                                {new Date(reqItem.createdAt).toLocaleString()}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
