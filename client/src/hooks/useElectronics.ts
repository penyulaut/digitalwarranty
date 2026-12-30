import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { electronicsApi, type ElectronicsFilters } from "../lib/electronics-api";
import type {
  AssetValues,
  AttachmentType,
  ServiceLog,
} from "../types/electronics";

export function useElectronics(filters: ElectronicsFilters = {}) {
  const queryClient = useQueryClient();
  const assetsQuery = useQuery({
    queryKey: ["electronics", "list", filters],
    queryFn: () => electronicsApi.list(filters),
  });
  const allAssetsQuery = useQuery({
    queryKey: ["electronics", "all"],
    queryFn: () => electronicsApi.list(),
  });
  const expiringQuery = useQuery({
    queryKey: ["electronics", "expiring"],
    queryFn: () => electronicsApi.list({ status: "expiring" }),
  });
  const summaryQuery = useQuery({
    queryKey: ["electronics", "summary"],
    queryFn: electronicsApi.summary,
  });
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["electronics"] });

  const create = useMutation({
    mutationFn: electronicsApi.create,
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, values }: { id: string; values: AssetValues }) =>
      electronicsApi.update(id, values),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: electronicsApi.remove,
    onSuccess: invalidate,
  });
  const upload = useMutation({
    mutationFn: ({
      id,
      type,
      files,
    }: {
      id: string;
      type: AttachmentType;
      files: File[];
    }) => electronicsApi.uploadAttachments(id, type, files),
    onSuccess: invalidate,
  });
  const removeAttachment = useMutation({
    mutationFn: ({ assetId, attachmentId }: { assetId: string; attachmentId: string }) =>
      electronicsApi.removeAttachment(assetId, attachmentId),
    onSuccess: invalidate,
  });
  const addService = useMutation({
    mutationFn: ({
      assetId,
      service,
    }: {
      assetId: string;
      service: Omit<ServiceLog, "id">;
    }) => electronicsApi.addService(assetId, service),
    onSuccess: invalidate,
  });
  const removeService = useMutation({
    mutationFn: ({ assetId, serviceId }: { assetId: string; serviceId: string }) =>
      electronicsApi.removeService(assetId, serviceId),
    onSuccess: invalidate,
  });

  return {
    assets: assetsQuery.data ?? [],
    allAssets: allAssetsQuery.data ?? [],
    expiringAssets: expiringQuery.data ?? [],
    summary: summaryQuery.data,
    isLoading: assetsQuery.isPending || summaryQuery.isPending || allAssetsQuery.isPending,
    isFetching: assetsQuery.isFetching || summaryQuery.isFetching,
    error: assetsQuery.error ?? summaryQuery.error ?? expiringQuery.error ?? allAssetsQuery.error,
    refetch: () =>
      Promise.all([
        assetsQuery.refetch(),
        allAssetsQuery.refetch(),
        expiringQuery.refetch(),
        summaryQuery.refetch(),
      ]),
    createAsset: create.mutateAsync,
    updateAsset: update.mutateAsync,
    deleteAsset: remove.mutateAsync,
    uploadAttachments: upload.mutateAsync,
    removeAttachment: removeAttachment.mutateAsync,
    addService: addService.mutateAsync,
    removeService: removeService.mutateAsync,
    isMutating:
      create.isPending ||
      update.isPending ||
      remove.isPending ||
      upload.isPending ||
      removeAttachment.isPending ||
      addService.isPending ||
      removeService.isPending,
  };
}
