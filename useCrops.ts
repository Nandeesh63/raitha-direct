'use client';

import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { cropsApi } from '@/lib/crops.api';
import { Crop, CropFilters } from '@/types';

export function useCrops(filters: CropFilters = {}) {
  const [crops, setCrops]         = useState<Crop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [pagination, setPagination] = useState({
    page: 1, limit: 20, total: 0, totalPages: 1, hasNext: false, hasPrev: false,
  });

  const fetchCrops = useCallback(async (f: CropFilters = filters) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cropsApi.list(f);
      if (res.success && res.data) {
        setCrops(res.data.crops);
        setPagination(res.data.pagination);
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to load crops';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    fetchCrops(filters);
  }, [JSON.stringify(filters)]); // eslint-disable-line

  return { crops, isLoading, error, pagination, refetch: fetchCrops };
}

export function useMyCrops() {
  const [crops, setCrops]         = useState<Crop[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError]         = useState<string | null>(null);

  const fetchMyCrops = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await cropsApi.getMy();
      if (res.success && res.data) setCrops(res.data.crops);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load your crops');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { fetchMyCrops(); }, [fetchMyCrops]);

  const deleteCrop = useCallback(async (id: string) => {
    try {
      await cropsApi.delete(id);
      setCrops((prev) => prev.filter((c) => c.id !== id));
      toast.success('Crop deleted');
    } catch {
      toast.error('Failed to delete crop');
    }
  }, []);

  return { crops, isLoading, error, refetch: fetchMyCrops, deleteCrop };
}
