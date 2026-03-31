"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type { CategoryTreeNode } from "@/types/seller";

export default function NewSellerProductPage() {
  const router = useRouter();

  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("women");
  const [season, setSeason] = useState("all_season");
  const [basePrice, setBasePrice] = useState("");
  const [compareAtPrice, setCompareAtPrice] = useState("");
  const [status, setStatus] = useState("draft");

  const [level1Id, setLevel1Id] = useState("");
  const [level2Id, setLevel2Id] = useState("");
  const [level3Id, setLevel3Id] = useState("");

  useEffect(() => {
    async function loadTree() {
      try {
        const res = await api.get("/seller/categories/tree");
        if (res.data?.success) {
          setTree(res.data.categories || []);
        }
      } catch (error) {
        console.error("LOAD CATEGORY TREE ERROR:", error);
      } finally {
        setLoadingCategories(false);
      }
    }

    loadTree();
  }, []);

  const level1Options = tree;

  const level2Options = useMemo(() => {
    const selected = tree.find((x) => String(x.id) === level1Id);
    return selected?.children || [];
  }, [tree, level1Id]);

  const level3Options = useMemo(() => {
    const selected = level2Options.find((x) => String(x.id) === level2Id);
    return selected?.children || [];
  }, [level2Options, level2Id]);

  const finalCategoryId = useMemo(() => {
    if (level3Id) return Number(level3Id);
    if (level2Id && level3Options.length === 0) return Number(level2Id);
    if (level1Id && level2Options.length === 0) return Number(level1Id);
    return null;
  }, [level1Id, level2Id, level3Id, level2Options.length, level3Options.length]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (
      !name.trim() ||
      !description.trim() ||
      !department ||
      !basePrice ||
      !finalCategoryId
    ) {
      alert("Please complete all required fields");
      return;
    }

    try {
      setSaving(true);

      const res = await api.post("/seller/products", {
        name: name.trim(),
        slug: null,
        sku: null,
        description: description.trim(),
        department,
        season,
        category_id: finalCategoryId,
        base_price: Number(basePrice),
        compare_at_price: compareAtPrice ? Number(compareAtPrice) : null,
        status,
      });

      if (res.data?.success && res.data?.productId) {
        router.push(`/seller/products/${res.data.productId}`);
      } else {
        alert(res.data?.message || "Failed to create product");
      }
    } catch (error: any) {
      console.error("CREATE PRODUCT ERROR:", error);
      alert(error?.response?.data?.message || "Failed to create product");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-950">
          Add Product
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Create a new product and choose the final category only. Slug and SKU
          will be generated automatically.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-[30px] border border-neutral-200 bg-white p-6 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Product Name" required>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter product name"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Department" required>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="women">Women</option>
              <option value="men">Men</option>
              <option value="unisex">Unisex</option>
            </select>
          </Field>

          <Field label="Season" required>
            <select
              value={season}
              onChange={(e) => setSeason(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="all_season">All Season</option>
              <option value="winter">Winter</option>
              <option value="summer">Summer</option>
              <option value="spring">Spring</option>
              <option value="autumn">Autumn</option>
            </select>
          </Field>

          <Field label="Category" required>
            <select
              value={level1Id}
              onChange={(e) => {
                setLevel1Id(e.target.value);
                setLevel2Id("");
                setLevel3Id("");
              }}
              disabled={loadingCategories}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="">Select category</option>
              {level1Options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Subcategory">
            <select
              value={level2Id}
              onChange={(e) => {
                setLevel2Id(e.target.value);
                setLevel3Id("");
              }}
              disabled={!level1Id || level2Options.length === 0}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black disabled:bg-neutral-50"
            >
              <option value="">Select subcategory</option>
              {level2Options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Type">
            <select
              value={level3Id}
              onChange={(e) => setLevel3Id(e.target.value)}
              disabled={!level2Id || level3Options.length === 0}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black disabled:bg-neutral-50"
            >
              <option value="">Select type</option>
              {level3Options.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Status" required>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            >
              <option value="draft">Draft</option>
              <option value="pending">Pending</option>
              <option value="inactive">Inactive</option>
            </select>
          </Field>

          <Field label="Base Price" required>
            <input
              type="number"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              placeholder="Enter base price"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>

          <Field label="Compare At Price">
            <input
              type="number"
              value={compareAtPrice}
              onChange={(e) => setCompareAtPrice(e.target.value)}
              placeholder="Optional compare price"
              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
            />
          </Field>
        </div>

        <Field label="Description" required>
          <textarea
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Write a clear description for the product"
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 outline-none transition focus:border-black"
          />
        </Field>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-700">
          Final selected node:{" "}
          <span className="font-semibold">
            {finalCategoryId || "Not selected yet"}
          </span>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {saving ? "Saving..." : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-neutral-700">
        {label} {required ? <span className="text-red-500">*</span> : null}
      </span>
      {children}
    </label>
  );
}