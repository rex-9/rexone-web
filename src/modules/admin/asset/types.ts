import type { TStoragePartition } from "./constants";

export interface IAdminAssetConfig {
  types: string[];
  child_types: string[];
  image_types: string[];
  formats: string[];
  statuses: string[];
  sources: string[];
  extensions: {
    image: string[];
    audio: string[];
    video: string[];
    doc: string[];
    zip: string[];
    subtitle: string[];
  };
  max_size_mb: {
    video: number;
    audio: number;
    image: number;
    other: number;
  };
}

export interface IStorageStats {
  provider: string;
  bucket?: string;
  bucket_bytes?: number;
  bucket_objects?: number;
  partitions?: Record<TStoragePartition, { bytes: number; objects: number }>;
  tracked_partitions?: Record<
    TStoragePartition,
    { bytes: number; objects: number }
  >;
  disk_available_bytes?: number;
  disk_total_bytes?: number;
  disk_used_percent?: number | null;
  disk_free_percent?: number | null;
  node_capacity_bytes?: number;
  db_assets_count: number;
  db_assets_bytes: number;
}
