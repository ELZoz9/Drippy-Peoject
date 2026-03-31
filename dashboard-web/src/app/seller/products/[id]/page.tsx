"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type {
  SellerProduct,
  SellerProductImage,
  SellerVariant,
} from "@/types/seller";

function resolveImageUrl(url?: string | null) {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("/")) {
    return `http://localhost:5000${url}`;
  }

  return `http://localhost:5000/${url}`;
}

export default function SellerProductDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [productId, setProductId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<SellerProduct | null>(null);
  const [images, setImages] = useState<SellerProductImage[]>([]);
  const [variants, setVariants] = useState<SellerVariant[]>([]);

  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [addingVariant, setAddingVariant] = useState(false);
  const [updatingVariantId, setUpdatingVariantId] = useState<number | null>(
    null
  );

  const [form, setForm] = useState({
    name: "",
    description: "",
    department: "women",
    season: "all_season",
    basePrice: "",
    compareAtPrice: "",
    status: "draft",
  });

  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [selectedMainUploadIndex, setSelectedMainUploadIndex] =
    useState<number>(0);

  const [sortInputs, setSortInputs] = useState<Record<number, number>>({});

  const [newVariant, setNewVariant] = useState({
    sku: "",
    size: "",
    color: "",
    price: "",
    stock: "",
    is_active: "1",
  });

  useEffect(() => {
    async function init() {
      const resolved = await params;
      setProductId(Number(resolved.id));
    }
    init();
  }, [params]);

  useEffect(() => {
    if (!productId) return;
    loadAll(productId);
  }, [productId]);

  async function loadAll(id: number) {
    try {
      setLoading(true);

      const [productRes, imagesRes, variantsRes] = await Promise.all([
        api.get(`/seller/products/${id}`),
        api.get(`/seller/products/${id}/images`),
        api.get(`/seller/products/${id}/variants`),
      ]);

      if (productRes.data?.success) {
        const p = productRes.data.product;
        setProduct(p);
        setForm({
          name: p.name || "",
          description: p.description || "",
          department: p.department || "women",
          season: p.season || "all_season",
          basePrice: String(p.basePrice ?? ""),
          compareAtPrice: p.compareAtPrice ? String(p.compareAtPrice) : "",
          status: p.status || "draft",
        });
      }

      if (imagesRes.data?.success) {
        const loadedImages = imagesRes.data.images || [];
        setImages(loadedImages);

        const initialSorts: Record<number, number> = {};
        loadedImages.forEach((img: SellerProductImage) => {
          initialSorts[img.id] = img.sortOrder;
        });
        setSortInputs(initialSorts);
      }

      if (variantsRes.data?.success) {
        setVariants(variantsRes.data.variants || []);
      }
    } catch (error) {
      console.error("LOAD PRODUCT MANAGEMENT ERROR:", error);
      alert("Failed to load product management data");
    } finally {
      setLoading(false);
    }
  }

  const totalStock = useMemo(
    () => variants.reduce((sum, v) => sum + Number(v.stock || 0), 0),
    [variants]
  );

  const sizesSummary = useMemo(
    () => Array.from(new Set(variants.map((v) => v.size).filter(Boolean))),
    [variants]
  );

  const colorsSummary = useMemo(
    () => Array.from(new Set(variants.map((v) => v.color).filter(Boolean))),
    [variants]
  );

  const uploadPreviews = useMemo(() => {
    return uploadFiles.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
  }, [uploadFiles]);

  useEffect(() => {
    return () => {
      uploadPreviews.forEach((item) => URL.revokeObjectURL(item.preview));
    };
  }, [uploadPreviews]);

  async function handleSaveProduct() {
    if (!productId) return;

    try {
      setSavingProduct(true);

      await api.put(`/seller/products/${productId}`, {
        name: form.name,
        description: form.description,
        department: form.department,
        season: form.season,
        base_price: Number(form.basePrice),
        compare_at_price: form.compareAtPrice
          ? Number(form.compareAtPrice)
          : null,
        status: form.status,
      });

      await loadAll(productId);
      alert("Product updated successfully");
    } catch (error: any) {
      console.error("UPDATE PRODUCT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update product");
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleUploadImages() {
    if (!productId || uploadFiles.length === 0) return;

    try {
      setUploadingFiles(true);

      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("drippy_dashboard_token")
          : null;

      for (let i = 0; i < uploadFiles.length; i++) {
        const formData = new FormData();
        formData.append("files", uploadFiles[i]);

        const res = await fetch(
          `http://localhost:5000/api/seller/products/${productId}/images/upload`,
          {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: formData,
          }
        );

        const text = await res.text();
        console.log("UPLOAD IMAGE RESPONSE:", text);

        if (!res.ok) {
          throw new Error("Failed to upload image");
        }
      }

      await loadAll(productId);

      const refreshed = await api.get(`/seller/products/${productId}/images`);
      const uploadedImages = refreshed.data?.images || [];

      if (uploadedImages.length > 0 && uploadFiles.length > 0) {
        const targetIndex =
          uploadedImages.length - uploadFiles.length + selectedMainUploadIndex;

        const targetImage = uploadedImages[targetIndex];

        if (targetImage?.id) {
          await api.patch(
            `/seller/products/${productId}/images/${targetImage.id}/main`
          );
        }
      }

      setUploadFiles([]);
      setSelectedMainUploadIndex(0);
      await loadAll(productId);
      alert("Images uploaded successfully");
    } catch (error) {
      console.error("UPLOAD IMAGES ERROR:", error);
      alert("Failed to upload images");
    } finally {
      setUploadingFiles(false);
    }
  }

  async function handleDeleteImage(imageId: number) {
    if (!productId) return;

    const ok = window.confirm("Delete this image?");
    if (!ok) return;

    try {
      await api.delete(`/seller/products/${productId}/images/${imageId}`);
      await loadAll(productId);
    } catch (error: any) {
      console.error("DELETE IMAGE ERROR:", error);
      alert(error?.response?.data?.message || "Failed to delete image");
    }
  }

  async function handleSetMainImage(imageId: number) {
    if (!productId) return;

    try {
      await api.patch(`/seller/products/${productId}/images/${imageId}/main`);
      await loadAll(productId);
    } catch (error: any) {
      console.error("SET MAIN IMAGE ERROR:", error);
      alert(error?.response?.data?.message || "Failed to set main image");
    }
  }

  async function handleReorderImage(imageId: number, sortOrder: number) {
    if (!productId) return;

    const updatedImages = images.map((img) =>
      img.id === imageId
        ? { id: img.id, sort_order: Number(sortOrder) }
        : { id: img.id, sort_order: img.sortOrder }
    );

    try {
      await api.patch(`/seller/products/${productId}/images/reorder`, {
        images: updatedImages,
      });

      await loadAll(productId);
    } catch (error: any) {
      console.error("REORDER IMAGE ERROR:", error);
      alert(error?.response?.data?.message || "Failed to reorder image");
    }
  }

  async function handleAddVariant() {
    if (!productId) return;

    try {
      setAddingVariant(true);

      await api.post(`/seller/products/${productId}/variants`, {
        sku: newVariant.sku || null,
        size: newVariant.size || null,
        color: newVariant.color || null,
        price: newVariant.price ? Number(newVariant.price) : null,
        stock: Number(newVariant.stock || 0),
        is_active: Number(newVariant.is_active),
      });

      setNewVariant({
        sku: "",
        size: "",
        color: "",
        price: "",
        stock: "",
        is_active: "1",
      });

      await loadAll(productId);
    } catch (error: any) {
      console.error("ADD VARIANT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to add variant");
    } finally {
      setAddingVariant(false);
    }
  }

  async function handleUpdateVariant(variant: SellerVariant) {
    if (!productId) return;

    const size = prompt("Size", variant.size || "") ?? variant.size ?? "";
    const color = prompt("Color", variant.color || "") ?? variant.color ?? "";
    const sku = prompt("SKU", variant.sku || "") ?? variant.sku ?? "";
    const price =
      prompt("Price", String(variant.price ?? "")) ??
      String(variant.price ?? "");
    const stock =
      prompt("Stock", String(variant.stock ?? 0)) ??
      String(variant.stock ?? 0);
    const isActive = confirm("Should this variant stay active?") ? 1 : 0;

    try {
      setUpdatingVariantId(variant.id);

      await api.put(`/seller/products/${productId}/variants/${variant.id}`, {
        sku: sku || null,
        size: size || null,
        color: color || null,
        price: price ? Number(price) : null,
        stock: Number(stock || 0),
        is_active: isActive,
      });

      await loadAll(productId);
    } catch (error: any) {
      console.error("UPDATE VARIANT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to update variant");
    } finally {
      setUpdatingVariantId(null);
    }
  }

  async function handleDeleteVariant(variantId: number) {
    if (!productId) return;

    const ok = window.confirm("Delete this variant?");
    if (!ok) return;

    try {
      await api.delete(`/seller/products/${productId}/variants/${variantId}`);
      await loadAll(productId);
    } catch (error: any) {
      console.error("DELETE VARIANT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to delete variant");
    }
  }

  if (loading) {
    return (
      <div className="text-sm text-neutral-500">Loading product details...</div>
    );
  }

  if (!product) {
    return <div className="text-sm text-red-600">Product not found</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Manage Product</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Product details, images, variants, and inventory.
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <SummaryCard title="Status" value={product.status} />
        <SummaryCard title="Total Stock" value={String(totalStock)} />
        <SummaryCard title="Sizes" value={sizesSummary.join(", ") || "-"} />
        <SummaryCard title="Colors" value={colorsSummary.join(", ") || "-"} />
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <ReadOnlyCard title="Product Slug" value={product.slug || "-"} />
        <ReadOnlyCard title="Product SKU" value={product.sku || "-"} />
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Basic Info</h2>

        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Name">
            <input
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            />
          </Field>

          <Field label="Department">
            <select
              value={form.department}
              onChange={(e) =>
                setForm((s) => ({ ...s, department: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              <option value="women">Women</option>
              <option value="men">Men</option>
              <option value="unisex">Unisex</option>
            </select>
          </Field>

          <Field label="Season">
            <select
              value={form.season}
              onChange={(e) =>
                setForm((s) => ({ ...s, season: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              <option value="all_season">All Season</option>
              <option value="winter">Winter</option>
              <option value="summer">Summer</option>
              <option value="spring">Spring</option>
              <option value="autumn">Autumn</option>
            </select>
          </Field>

          <Field label="Parent Category">
            <input
              value={product.parentCategoryName || "-"}
              disabled
              className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-3"
            />
          </Field>

          <Field label="Subcategory">
            <input
              value={product.categoryName || "-"}
              disabled
              className="w-full rounded-xl border border-neutral-200 bg-neutral-100 px-4 py-3"
            />
          </Field>

          <Field label="Base Price">
            <input
              type="number"
              value={form.basePrice}
              onChange={(e) =>
                setForm((s) => ({ ...s, basePrice: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            />
          </Field>

          <Field label="Compare At Price">
            <input
              type="number"
              value={form.compareAtPrice}
              onChange={(e) =>
                setForm((s) => ({ ...s, compareAtPrice: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            />
          </Field>

          <Field label="Status">
            <select
              value={form.status}
              onChange={(e) =>
                setForm((s) => ({ ...s, status: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Description">
            <textarea
              rows={5}
              value={form.description}
              onChange={(e) =>
                setForm((s) => ({ ...s, description: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            />
          </Field>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleSaveProduct}
            disabled={savingProduct}
            className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
          >
            {savingProduct ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Images</h2>

        <div className="mt-4 flex flex-col gap-3 md:flex-row">
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={(e) => {
              const files = Array.from(e.target.files || []);
              setUploadFiles(files);
              setSelectedMainUploadIndex(0);
            }}
            className="block rounded-xl border border-neutral-300 px-4 py-3 text-sm"
          />
          <button
            type="button"
            onClick={handleUploadImages}
            disabled={uploadingFiles || uploadFiles.length === 0}
            className="rounded-xl border border-neutral-300 px-5 py-3 text-sm font-medium hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploadingFiles ? "Uploading..." : "Upload Selected Images"}
          </button>
        </div>

        {uploadPreviews.length > 0 ? (
          <div className="mt-5">
            <h3 className="mb-3 text-sm font-semibold text-neutral-700">
              Selected Images Preview
            </h3>

            <div className="grid gap-4 md:grid-cols-3">
              {uploadPreviews.map((item, index) => (
                <div
                  key={`${item.file.name}-${index}`}
                  className={`overflow-hidden rounded-2xl border ${
                    selectedMainUploadIndex === index
                      ? "border-black ring-2 ring-black/10"
                      : "border-neutral-200"
                  }`}
                >
                  <div className="aspect-[4/3] bg-neutral-100">
                    <img
                      src={item.preview}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="space-y-2 p-3 text-sm">
                    <p className="truncate font-medium">{item.file.name}</p>
                    <button
                      type="button"
                      onClick={() => setSelectedMainUploadIndex(index)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        selectedMainUploadIndex === index
                          ? "bg-black text-white"
                          : "border border-neutral-300 hover:bg-neutral-100"
                      }`}
                    >
                      {selectedMainUploadIndex === index
                        ? "Main Image Selected"
                        : "Set as Main"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="overflow-hidden rounded-2xl border border-neutral-200"
            >
              <div className="relative aspect-[4/3] bg-neutral-100">
                <img
                  src={resolveImageUrl(img.imageUrl)}
                  alt="product"
                  className="h-full w-full object-cover"
                />
                {img.isMain ? (
                  <span className="absolute left-3 top-3 rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
                    Main Image
                  </span>
                ) : null}
              </div>

              <div className="space-y-2 p-3 text-sm">
                <p>Sort: {img.sortOrder}</p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleSetMainImage(img.id)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-100"
                  >
                    Set Main
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteImage(img.id)}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                  >
                    Remove
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <span>Sort:</span>
                  <input
                    type="number"
                    value={sortInputs[img.id] ?? img.sortOrder}
                    onChange={(e) =>
                      setSortInputs((prev) => ({
                        ...prev,
                        [img.id]: Number(e.target.value),
                      }))
                    }
                    className="w-20 rounded-lg border border-neutral-300 px-2 py-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleReorderImage(
                        img.id,
                        sortInputs[img.id] ?? img.sortOrder
                      )
                    }
                    className="rounded-lg bg-black px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Update
                  </button>
                </div>
              </div>
            </div>
          ))}
          {images.length === 0 ? (
            <p className="text-sm text-neutral-500">No images yet</p>
          ) : null}
        </div>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Variants / Inventory</h2>

        <div className="grid gap-4 md:grid-cols-6">
          <input
            value={newVariant.sku}
            onChange={(e) =>
              setNewVariant((s) => ({ ...s, sku: e.target.value }))
            }
            placeholder="Variant SKU"
            className="rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
          />
          <input
            value={newVariant.size}
            onChange={(e) =>
              setNewVariant((s) => ({ ...s, size: e.target.value }))
            }
            placeholder="Size"
            className="rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
          />
          <input
            value={newVariant.color}
            onChange={(e) =>
              setNewVariant((s) => ({ ...s, color: e.target.value }))
            }
            placeholder="Color"
            className="rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
          />
          <input
            type="number"
            value={newVariant.price}
            onChange={(e) =>
              setNewVariant((s) => ({ ...s, price: e.target.value }))
            }
            placeholder="Price override"
            className="rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
          />
          <input
            type="number"
            value={newVariant.stock}
            onChange={(e) =>
              setNewVariant((s) => ({ ...s, stock: e.target.value }))
            }
            placeholder="Stock"
            className="rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
          />
          <button
            type="button"
            onClick={handleAddVariant}
            disabled={addingVariant}
            className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
          >
            {addingVariant ? "Adding..." : "Add Variant"}
          </button>
        </div>

        <div className="mt-5 overflow-hidden rounded-2xl border border-neutral-200">
          <table className="min-w-full">
            <thead className="border-b border-neutral-200 bg-neutral-50">
              <tr className="text-left text-sm text-neutral-600">
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Color</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((variant) => (
                <tr
                  key={variant.id}
                  className="border-b border-neutral-100 text-sm"
                >
                  <td className="px-4 py-3">{variant.sku || "-"}</td>
                  <td className="px-4 py-3">{variant.size || "-"}</td>
                  <td className="px-4 py-3">{variant.color || "-"}</td>
                  <td className="px-4 py-3">
                    {variant.price ? `${variant.price.toFixed(2)} EGP` : "-"}
                  </td>
                  <td className="px-4 py-3">{variant.stock}</td>
                  <td className="px-4 py-3">
                    {variant.isActive ? "Yes" : "No"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateVariant(variant)}
                        disabled={updatingVariantId === variant.id}
                        className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVariant(variant.id)}
                        className="rounded-lg border border-red-300 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {variants.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-sm text-neutral-500"
                  >
                    No variants yet
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-neutral-700">{label}</span>
      {children}
    </label>
  );
}

function SummaryCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-neutral-500">{title}</p>
      <h3 className="mt-3 text-lg font-semibold text-neutral-900">{value}</h3>
    </div>
  );
}

function ReadOnlyCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-neutral-500">{title}</p>
      <div className="mt-3 break-all text-sm font-semibold text-neutral-900">
        {value}
      </div>
    </div>
  );
}