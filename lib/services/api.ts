import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { ProductPhotoPreview } from "@/lib/bulk-product-photos";
import type { ProductImportPreviewRow } from "@/app/api/admin/products/import/route";

export interface AdminProductRow {
  id: string;
  productCode: string | null;
  title: string;
  slug: string;
  brand: string | null;
  imageUrl: string | null;
  condition: string;
  a1Price: number;
  status: string;
  category: { name: string };
}

export interface AdminProductsQuery {
  page: number;
  q?: string;
}

export interface AdminProductsResponse {
  products: AdminProductRow[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ProductWritePayload {
  productCode?: string | null;
  title: string;
  slug: string;
  description: string | null;
  categoryId: string;
  brand: string | null;
  condition: string | null;
  qty: number;
  retailPrice: number;
  a1Price: number;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isFeatured: boolean;
  isNewArrival: boolean;
  isClearance: boolean;
  images?: Array<{ url: string; alt: string | null }>;
}

export interface ReserveProductPayload {
  productId: string;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  consent: boolean;
}

export interface ReserveProductResponse {
  reservation?: { expiresAt: string };
  emailSent?: boolean;
  error?: string;
}

export interface UploadedAssetResponse {
  asset?: { url: string };
  error?: string;
}

export const appApi = createApi({
  reducerPath: "appApi",
  baseQuery: fetchBaseQuery({ baseUrl: "/api/" }),
  tagTypes: ["Products", "Reservations", "Settings", "Categories"],
  endpoints: (build) => ({
    getAdminProducts: build.query<AdminProductsResponse, AdminProductsQuery>({
      query: ({ page, q }) => ({
        url: "admin/products",
        params: { page, ...(q?.trim() ? { q: q.trim() } : {}) },
      }),
      providesTags: (result) => [
        { type: "Products", id: "LIST" },
        ...(result?.products.map(({ id }) => ({ type: "Products" as const, id })) ?? []),
      ],
      keepUnusedDataFor: 60,
    }),
    createAdminProduct: build.mutation<{ product: unknown }, ProductWritePayload>({
      query: (body) => ({ url: "admin/products", method: "POST", body }),
      invalidatesTags: [{ type: "Products", id: "LIST" }],
    }),
    deleteAdminProduct: build.mutation<{ ok: boolean }, string>({
      query: (id) => ({ url: `admin/products/${id}`, method: "DELETE" }),
      invalidatesTags: [{ type: "Products", id: "LIST" }],
    }),
    updateAdminProduct: build.mutation<{ product: unknown }, { id: string; body: ProductWritePayload }>({
      query: ({ id, body }) => ({ url: `admin/products/${id}`, method: "PATCH", body }),
      invalidatesTags: (_result, _error, { id }) => [
        { type: "Products", id },
        { type: "Products", id: "LIST" },
      ],
    }),
    duplicateAdminProduct: build.mutation<{ id: string }, string>({
      query: (id) => ({ url: `admin/products/${id}/duplicate`, method: "POST" }),
      invalidatesTags: [{ type: "Products", id: "LIST" }],
    }),
    uploadAdminImage: build.mutation<UploadedAssetResponse, FormData>({
      query: (body) => ({ url: "admin/upload", method: "POST", body }),
    }),
    addProductImage: build.mutation<{ image: { id: string; url: string; alt?: string | null } }, { productId: string; url: string }>({
      query: ({ productId, url }) => ({
        url: `admin/products/${productId}/images`,
        method: "POST",
        body: { url },
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: "Products", id: productId },
        { type: "Products", id: "LIST" },
      ],
    }),
    deleteProductImage: build.mutation<void, { productId: string; imageId: string }>({
      query: ({ productId, imageId }) => ({
        url: `admin/products/${productId}/images/${imageId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, { productId }) => [
        { type: "Products", id: productId },
        { type: "Products", id: "LIST" },
      ],
    }),
    bulkUpdateProducts: build.mutation<{ updated: number }, { ids: string[]; status: string }>({
      query: (body) => ({ url: "admin/products/bulk", method: "PATCH", body }),
      invalidatesTags: [{ type: "Products", id: "LIST" }],
    }),
    updateReservation: build.mutation<unknown, { id: string; action: "fulfill" | "cancel" | "extend" }>({
      query: ({ id, action }) => ({
        url: `admin/reservations/${id}`,
        method: "PATCH",
        body: { action },
      }),
      invalidatesTags: [{ type: "Reservations", id: "LIST" }],
    }),
    updateAdminCategory: build.mutation<unknown, {
      id: string;
      body: { image?: string | null; name?: string; isActive?: boolean };
    }>({
      query: ({ id, body }) => ({ url: `admin/categories/${id}`, method: "PATCH", body }),
      invalidatesTags: [{ type: "Categories", id: "LIST" }],
    }),
    saveAdminSettings: build.mutation<{ ok: boolean }, Record<string, string>>({
      query: (body) => ({ url: "admin/settings", method: "POST", body }),
      invalidatesTags: ["Settings"],
    }),
    submitContact: build.mutation<unknown, Record<string, string | boolean>>({
      query: (body) => ({ url: "contact", method: "POST", body }),
    }),
    reserveProduct: build.mutation<ReserveProductResponse, ReserveProductPayload>({
      query: (body) => ({ url: "reserve", method: "POST", body }),
    }),
    submitReview: build.mutation<unknown, { productId: string; author: string; rating: number; body: string; consent: boolean }>({
      query: (body) => ({ url: "reviews", method: "POST", body }),
    }),
    notifyPalletAvailability: build.mutation<unknown, { name: string; email: string; phone: string; consent: boolean }>({
      query: (body) => ({ url: "pallet-notify", method: "POST", body }),
    }),
    subscribeNewsletter: build.mutation<{ ok: boolean; alreadySubscribed?: boolean }, { email: string; consent: boolean; source?: string }>({
      query: (body) => ({ url: "newsletter", method: "POST", body }),
    }),
    importCsv: build.mutation<{ imported: number; errors: string[] }, FormData | Record<string, unknown>>({
      query: (body) => ({ url: "admin/import-csv", method: "POST", body }),
    }),
    previewPalletSpreadsheet: build.mutation<
      {
        rowCount: number;
        groups: Array<{
          palletId: string;
          unitCount: number;
          totalRetail: number;
          totalA1: number;
          savingsPct: number;
        }>;
        errors: string[];
      },
      FormData
    >({
      query: (body) => ({ url: "admin/import-csv", method: "POST", body }),
    }),
    previewProductsImport: build.mutation<
      {
        rows?: ProductImportPreviewRow[];
        newCategories?: string[];
        errors?: string[];
        totalRows?: number;
        existingCategories?: Record<string, string>;
        existingSlugs?: string[];
        existingCodes?: string[];
        existingTitles?: string[];
      },
      FormData | Record<string, unknown>
    >({
      query: (body) => ({ url: "admin/products/import", method: "POST", body }),
    }),
    importProductsSpreadsheet: build.mutation<
      {
        batchId?: string;
        imported: number;
        skipped: number;
        createdCategories: number;
        uploadedImages: number;
        errors: string[];
      },
      FormData | Record<string, unknown>
    >({
      query: (body) => ({ url: "admin/products/import", method: "POST", body }),
      invalidatesTags: [{ type: "Products", id: "LIST" }, "Categories"],
    }),
    previewBulkProductPhotos: build.mutation<
      { rows: ProductPhotoPreview[] },
      { files: Array<{ name: string; size: number }> }
    >({
      query: (body) => ({ url: "admin/products/bulk-images", method: "POST", body }),
    }),
    uploadBulkProductPhoto: build.mutation<{ attached: number; listings: number }, FormData>({
      query: (body) => ({ url: "admin/products/bulk-images", method: "POST", body }),
      invalidatesTags: [{ type: "Products", id: "LIST" }],
    }),
    subscribePush: build.mutation<{ ok: boolean }, PushSubscriptionJSON>({
      query: (body) => ({ url: "push/subscribe", method: "POST", body }),
    }),
    unsubscribePush: build.mutation<{ ok: boolean }, { endpoint: string }>({
      query: (body) => ({ url: "push/subscribe", method: "DELETE", body }),
    }),
    requestPasswordReset: build.mutation<{ message: string }, { email: string }>({
      query: (body) => ({ url: "auth/password-reset", method: "POST", body }),
    }),
    confirmPasswordReset: build.mutation<{ ok: boolean }, { token: string; password: string }>({
      query: (body) => ({ url: "auth/password-reset", method: "PUT", body }),
    }),
  }),
});

export const {
  useGetAdminProductsQuery,
  useCreateAdminProductMutation,
  useDeleteAdminProductMutation,
  useUpdateAdminProductMutation,
  useDuplicateAdminProductMutation,
  useUploadAdminImageMutation,
  useAddProductImageMutation,
  useDeleteProductImageMutation,
  useBulkUpdateProductsMutation,
  useUpdateReservationMutation,
  useUpdateAdminCategoryMutation,
  useSaveAdminSettingsMutation,
  useSubmitContactMutation,
  useReserveProductMutation,
  useSubmitReviewMutation,
  useNotifyPalletAvailabilityMutation,
  useSubscribeNewsletterMutation,
  useImportCsvMutation,
  usePreviewPalletSpreadsheetMutation,
  usePreviewProductsImportMutation,
  useImportProductsSpreadsheetMutation,
  usePreviewBulkProductPhotosMutation,
  useUploadBulkProductPhotoMutation,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
  useRequestPasswordResetMutation,
  useConfirmPasswordResetMutation,
} = appApi;
