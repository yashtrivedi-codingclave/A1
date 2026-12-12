"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Upload, Loader2, X } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cloudinarySrc } from "@/lib/storefront-images";
import {
  useAddProductImageMutation,
  useCreateAdminProductMutation,
  useDeleteProductImageMutation,
  useUpdateAdminProductMutation,
  useUploadAdminImageMutation,
  type ProductWritePayload,
} from "@/lib/services/api";
import { getApiErrorMessage } from "@/lib/api-error";

interface CategoryOption { id: string; name: string; }
interface ProductImage { id?: string; url: string; alt?: string | null; }

interface ProductFormProps {
  productId?: string;
  initialData?: {
    productCode?: string | null;
    title?: string; slug?: string; description?: string | null;
    categoryId?: string; brand?: string | null; condition?: string | null;
    qty?: number; retailPrice?: number; a1Price?: number;
    status?: string; isFeatured?: boolean; isNewArrival?: boolean; isClearance?: boolean;
    images?: ProductImage[];
  };
  categories: CategoryOption[];
}

const CONDITIONS = ["New", "Open Box", "Like New", "Good", "Fair", "Parts Only"];
const STATUSES   = ["DRAFT", "ACTIVE", "ARCHIVED"];

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function ProductForm({ productId, initialData, categories }: ProductFormProps) {
  const router = useRouter();
  const imgInputRef = useRef<HTMLInputElement>(null);

  const [productCode, setProductCode] = useState(initialData?.productCode ?? "");
  const [title,       setTitle]       = useState(initialData?.title ?? "");
  const [slug,        setSlug]        = useState(initialData?.slug ?? "");
  const [description, setDescription] = useState(initialData?.description ?? "");
  const [categoryId,  setCategoryId]  = useState(initialData?.categoryId ?? "");
  const [brand,       setBrand]       = useState(initialData?.brand ?? "");
  const [condition,   setCondition]   = useState(initialData?.condition ?? "");
  const [qty,         setQty]         = useState(String(initialData?.qty ?? 0));
  const [retailPrice, setRetailPrice] = useState(String(initialData?.retailPrice ?? ""));
  const [a1Price,     setA1Price]     = useState(String(initialData?.a1Price ?? ""));
  const [status,      setStatus]      = useState(initialData?.status ?? "DRAFT");
  const [isFeatured,  setIsFeatured]  = useState(initialData?.isFeatured ?? false);
  const [isNewArrival,setIsNewArrival]= useState(initialData?.isNewArrival ?? false);
  const [isClearance, setIsClearance] = useState(initialData?.isClearance ?? false);
  const [images,      setImages]      = useState<ProductImage[]>(initialData?.images ?? []);

  const [createProduct, { isLoading: isCreating }] = useCreateAdminProductMutation();
  const [updateProduct, { isLoading: isUpdating }] = useUpdateAdminProductMutation();
  const [uploadImage, { isLoading: isUploadingImg }] = useUploadAdminImageMutation();
  const [addProductImage, { isLoading: isAddingImg }] = useAddProductImageMutation();
  const [deleteProductImage, { isLoading: isDeletingImg }] = useDeleteProductImageMutation();

  const saving = isCreating || isUpdating;
  const imgUploading = isUploadingImg || isAddingImg;
  const [error,          setError]          = useState<string | null>(null);
  const [imgError,       setImgError]       = useState<string | null>(null);

  function handleTitleChange(val: string) {
    setTitle(val);
    if (!productId) setSlug(slugify(val));
  }

  async function handleImgUpload(files: FileList | null) {
    const file = files?.[0];
    if (!file) return;
    setImgError(null);

    const form = new FormData();
    form.append("file", file);

    let json;
    try {
      json = await uploadImage(form).unwrap();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Upload failed");
      setImgError(msg);
      toast.error(msg);
      return;
    }
    if (!json.asset?.url) {
      const msg = json.error ?? "Upload failed";
      setImgError(msg);
      toast.error(msg);
      return;
    }

    const newImg: ProductImage = { url: json.asset.url };

    if (productId) {
      // edit mode: persist immediately
      try {
        const data = await addProductImage({ productId, url: json.asset.url }).unwrap();
        setImages((prev) => [...prev, data.image]);
        toast.success("Product image added");
      } catch (cause) {
        const msg = getApiErrorMessage(cause, "Could not save the product image.");
        setImgError(msg);
        toast.error(msg);
        return;
      }
    } else {
      setImages((prev) => [...prev, newImg]);
      toast.success("Image uploaded");
    }

    if (imgInputRef.current) imgInputRef.current.value = "";
  }

  async function handleRemoveImage(img: ProductImage, idx: number) {
    if (productId && img.id) {
      try {
        await deleteProductImage({ productId, imageId: img.id }).unwrap();
        toast.success("Product image removed");
      } catch (cause) {
        const msg = getApiErrorMessage(cause, "Could not remove the product image.");
        setImgError(msg);
        toast.error(msg);
        return;
      }
    }
    setImages((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const payload: ProductWritePayload = {
      productCode: productCode.trim() || null,
      title, slug, description: description || null, categoryId,
      brand: brand || null, condition: condition || null,
      qty: Number(qty), retailPrice: Number(retailPrice), a1Price: Number(a1Price),
      status: status as ProductWritePayload["status"], isFeatured, isNewArrival, isClearance,
      ...(!productId && { images: images.map((img) => ({ url: img.url, alt: img.alt ?? null })) }),
    };

    try {
      if (productId) await updateProduct({ id: productId, body: payload }).unwrap();
      else await createProduct(payload).unwrap();
      toast.success(productId ? "Product updated!" : "Product created!");
      router.push("/admin/products");
      router.refresh();
    } catch (cause) {
      const msg = getApiErrorMessage(cause, "Save failed");
      setError(msg);
      toast.error(msg);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-2xl">

      {/* Images */}
      <div className="flex flex-col gap-2">
        <Label>Product Images</Label>
        <div className="flex flex-wrap gap-3">
          {images.map((img, idx) => (
            <div key={idx} className="relative h-24 w-24 rounded-lg border border-[var(--border)] overflow-hidden bg-[var(--muted)]">
              <Image src={cloudinarySrc(img.url)} alt={img.alt ?? `Image ${idx + 1}`} fill className="object-cover" />
              <button
                type="button"
                disabled={saving || isDeletingImg}
                onClick={() => handleRemoveImage(img, idx)}
                className="absolute top-0.5 right-0.5 rounded-full bg-black/60 p-0.5 text-white hover:bg-black/80 disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Remove image"
              >
                <X size={12} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            disabled={imgUploading || saving}
            className="flex h-24 w-24 flex-col items-center justify-center rounded-lg border-2 border-dashed border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)] hover:border-[var(--navy-400)] hover:bg-[var(--silver-100)] transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            {imgUploading ? <Loader2 size={20} className="animate-spin" /> : <><Upload size={16} /><span className="text-[10px] mt-1">Add Image</span></>}
          </button>
        </div>
        <input ref={imgInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" onChange={(e) => handleImgUpload(e.target.files)} />
        <p className="text-xs text-[var(--muted-foreground)]">
          Recommended: 1000 × 1000 px (1:1 square) or 1200 × 900 px (4:3), minimum 600 × 600 px. JPG, PNG, WebP or AVIF.
        </p>
        {imgError && <p className="text-xs text-red-600">{imgError}</p>}
      </div>

      {/* Product Code + Title + Slug */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="productCode">Product Code (Admin Only)</Label>
          <Input
            id="productCode"
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
            placeholder="SKU, Item #, TCIN, or auto-generated"
            className="font-mono uppercase"
          />
          <span className="text-[11px] text-[var(--muted-foreground)]">
            Use the retailer identifier when available. Leave blank to auto-generate a unique internal code.
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="title">Title *</Label>
          <Input id="title" value={title} onChange={(e) => handleTitleChange(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="slug">Slug *</Label>
          <Input id="slug" value={slug} onChange={(e) => setSlug(e.target.value)} required pattern="[a-z0-9-]+" />
        </div>
      </div>

      {/* Description */}
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="flex w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)] resize-y"
        />
      </div>

      {/* Category + Brand + Condition */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="category">Category *</Label>
          <select
            id="category"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
            className="flex h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
          >
            <option value="">Select…</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="brand">Brand</Label>
          <Input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="condition">Condition</Label>
          <select
            id="condition"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="flex h-11 w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
          >
            <option value="">Select…</option>
            {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {/* Prices + Qty */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="a1price">A1LB Price ($) *</Label>
          <Input id="a1price" type="number" min="0" step="0.01" value={a1Price} onChange={(e) => setA1Price(e.target.value)} required />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="retail">Retail Price ($)</Label>
          <Input id="retail" type="number" min="0" step="0.01" value={retailPrice} onChange={(e) => setRetailPrice(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="qty">Qty</Label>
          <Input id="qty" type="number" min="0" value={qty} onChange={(e) => setQty(e.target.value)} />
        </div>
      </div>

      {/* Status + flags */}
      <div className="flex flex-wrap items-center gap-6">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="status">Status</Label>
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="flex h-11 rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ring)]"
          >
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {[
          { key: "isFeatured",   label: "Featured",    val: isFeatured,   set: setIsFeatured },
          { key: "isNewArrival", label: "New Arrival",  val: isNewArrival, set: setIsNewArrival },
          { key: "isClearance",  label: "Clearance",   val: isClearance,  set: setIsClearance },
        ].map(({ key, label, val, set }) => (
          <label key={key} className="flex items-center gap-2 cursor-pointer select-none mt-5">
            <input type="checkbox" checked={val} onChange={(e) => set(e.target.checked)} className="h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]" />
            <span className="text-sm font-medium">{label}</span>
          </label>
        ))}
      </div>

      {error && (
        <p className="rounded bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="flex gap-3">
        <Button type="submit" variant="primary" size="md" disabled={saving || imgUploading}>
          {saving ? (
            <><Loader2 size={14} className="animate-spin" /> {productId ? "Saving…" : "Creating…"}</>
          ) : productId ? "Save Changes" : "Create Product"}
        </Button>
        <Button type="button" variant="outline" size="md" disabled={saving} onClick={() => router.push("/admin/products")}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
