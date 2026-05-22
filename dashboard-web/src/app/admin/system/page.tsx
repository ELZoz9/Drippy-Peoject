"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";

type CategoryNode = {
  id: number;
  name: string;
  slug?: string | null;
  audience?: "men" | "women" | "unisex" | string | null;
  parentId: number | null;
  imageUrl?: string | null;
  sortOrder?: number;
  isFeatured?: number;
  isActive: number;
  createdAt?: string;
  children?: CategoryNode[];

};


type Banner = {
  id: number;
  title: string;
  internalName?: string | null;
  mediaType: "image" | "video";
  mediaUrl: string;
  placement: "hero" | "secondary";
  audience: "women" | "men";
  collectionId?: number | null;
  collectionName?: string | null;
  sortOrder: number;
  isActive: number;
  startsAt?: string | null;
  endsAt?: string | null;
};

type Collection = {
  id: number;
  name: string;
  slug?: string | null;
  description?: string | null;
  bannerId?: number | null;
  bannerTitle?: string | null;
  collectionType: string;
  audience?:"all" | "men" | "women" | "unisex" | string | null;
  categoryId?: number | null;
  categoryName?: string | null;
  subcategoryId?: number | null;
  subcategoryName?: string | null;
  typeCategoryId?: number | null;
  typeCategoryName?: string | null;
  brandId?: number | null;
  brandName?: string | null;
  onlyInStock?: number | boolean;
  onlyDiscounted?: number | boolean;
  onlyNewArrivals?: number | boolean;
  newArrivalsDays?: number;
  isActive: number;
  showOnHome: number;
  startsAt?: string | null;
  endsAt?: string | null;
  itemsCount: number;
};

type Brand = {
  id: number;
  name: string;
  slug?: string | null;
  storeName?: string | null;
  isActive?: number;
};


function resolveImageUrl(url?: string | null) {
  if (!url) return "";

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  const uploadsBase = process.env.NEXT_PUBLIC_UPLOADS_URL || "";

  if (url.startsWith("/")) {
    return `${uploadsBase}${url}`;
  }

  return `${uploadsBase}/${url}`;
}

function parseBannerDate(value?: string | null) {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toDateTimeLocalValue(value?: string | null) {
  const parsed = parseBannerDate(value);
  if (!parsed) return "";

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const hours = String(parsed.getHours()).padStart(2, "0");
  const minutes = String(parsed.getMinutes()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatBannerDateTime(value?: string | null) {
  const parsed = parseBannerDate(value);
  if (!parsed) return null;

  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);
}

function getBannerLifecycleState(
  banner: Banner
): "active" | "inactive" | "scheduled" | "expired" {
  if (Number(banner.isActive) !== 1) return "inactive";

  const now = new Date();
  const startsAt = parseBannerDate(banner.startsAt);
  const endsAt = parseBannerDate(banner.endsAt);

  if (startsAt && startsAt.getTime() > now.getTime()) {
    return "scheduled";
  }

  if (endsAt && endsAt.getTime() < now.getTime()) {
    return "expired";
  }

  return "active";
}

function getBannerScheduleSummary(banner: Banner) {
  const startsAt = formatBannerDateTime(banner.startsAt);
  const endsAt = formatBannerDateTime(banner.endsAt);

  return {
    startsText: startsAt ? `Starts: ${startsAt}` : "Starts: immediately",
    endsText: endsAt ? `Ends: ${endsAt}` : "Ends: No end date",
  };
}

export default function SystemPage() {
  const [loading, setLoading] = useState(true);

  const [categories, setCategories] = useState<CategoryNode[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  
  const [openCat, setOpenCat] = useState(true);
  const [openBanner, setOpenBanner] = useState(true);
  const bannerMediaInputRef = useRef<HTMLInputElement | null>(null);
  const [bannerUploadTarget, setBannerUploadTarget] = useState<"new" | number | null>(null);
  const [openCollection, setOpenCollection] = useState(true);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandSearch, setBrandSearch] = useState(""); 
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null); 
  const leftCategoriesRef = useRef<HTMLDivElement | null>(null);
  const rightCategoryPanelRef = useRef<HTMLDivElement | null>(null);
  const [leftCategoriesMaxHeight, setLeftCategoriesMaxHeight] = useState<number | null>(null);
  
  const categoryImageInputRef = useRef<HTMLInputElement | null>(null);
 
  const [expandedBannerIds, setExpandedBannerIds] = useState<number[]>([]);
  const [expandedCollectionIds, setExpandedCollectionIds] = useState<number[]>([]);

  const [savingId, setSavingId] = useState<string | null>(null);

  const [newCategory, setNewCategory] = useState({
  name: "",
  audience: "unisex",
  image_url: "",
  is_active: true,
});

const [categoryModal, setCategoryModal] = useState<{
  open: boolean;
  mode: "create-main" | "create-sub" | "create-type" | "edit";
  targetParentId: number | null;
  editingCategory: CategoryNode | null;
}>({
  open: false,
  mode: "create-main",
  targetParentId: null,
  editingCategory: null,
});

  const [categoryForm, setCategoryForm] = useState({
  name: "",
  audience: "unisex",
  image_url: "",
  is_active: true,
});


const heroBannerInputRef = useRef<HTMLInputElement | null>(null);
const secondaryBannerInputRef = useRef<HTMLInputElement | null>(null);

const [bannerAudienceView, setBannerAudienceView] = useState<"women" | "men">("women");

const [heroBannerForm, setHeroBannerForm] = useState({
  title: "",
  media_url: "",
  collection_id: "",
  audience: "women" as "women" | "men",
  is_active: true,
  starts_at: "",
  ends_at: "",
});

const [secondaryBannerForm, setSecondaryBannerForm] = useState({
  internal_name: "",
  media_url: "",
  collection_id: "",
  audience: "women" as "women" | "men",
  is_active: true,
  starts_at: "",
  ends_at: "",
});

const [editingHeroBannerId, setEditingHeroBannerId] = useState<number | null>(null);
const [editingSecondaryBannerId, setEditingSecondaryBannerId] = useState<number | null>(null);
const [draggingHeroId, setDraggingHeroId] = useState<number | null>(null);


const [newCollection, setNewCollection] = useState({
  name: "",
  description: "",
  collection_type: "normal",
  collection_type_other: "",
  audience: "all",
  category_id: "",
  subcategory_id: "",
  type_category_id: "",
  brand_ids: [] as number[],
  season_values: [] as string[],
  only_in_stock: true,
  only_discounted: false,
  only_new_arrivals: false,
  new_arrivals_days: "30",
  show_on_home: true,
  is_active: true,
  starts_at: "",
  ends_at: "",
});


const [collectionPreviewLoading, setCollectionPreviewLoading] = useState(false);
const [collectionPreview, setCollectionPreview] = useState<{
  total: number;
  products: Array<{
    id: number;
    name: string;
    imageUrl?: string | null;
    basePrice: number;
    compareAtPrice?: number | null;
    brandName?: string | null;
    categoryName?: string | null;
    season?: string | null;
  }>;
} | null>(null);

function matchesAudience(
  nodeAudience?: string | null,
  selectedAudience?: string | null
) {
  const nodeValue = String(nodeAudience || "unisex").toLowerCase();
  const selectedValue = String(selectedAudience || "all").toLowerCase();

  if (selectedValue === "all") {
    return true;
  }

  if (selectedValue === "men") {
    return nodeValue === "men" || nodeValue === "unisex";
  }

  if (selectedValue === "women") {
    return nodeValue === "women" || nodeValue === "unisex";
  }

  if (selectedValue === "unisex") {
    return nodeValue === "unisex";
  }

  return true;
}

function getTopLevelCategoriesForAudience(
  nodes: CategoryNode[],
  audience?: string | null
) {
  return nodes.filter(
    (node) => !node.parentId && matchesAudience(node.audience, audience)
  );
}

function getSubcategoriesForCategory(
  nodes: CategoryNode[],
  categoryId?: number | string | null,
  audience?: string | null
) {
  if (!categoryId) return [];
  const selected = nodes.find((node) => Number(node.id) === Number(categoryId));
  return (selected?.children || []).filter((node) =>
    matchesAudience(node.audience, audience)
  );
}

function getTypesForSubcategory(
  nodes: CategoryNode[],
  categoryId?: number | string | null,
  subcategoryId?: number | string | null,
  audience?: string | null
) {
  if (!categoryId || !subcategoryId) return [];
  const selectedCategory = nodes.find(
    (node) => Number(node.id) === Number(categoryId)
  );
  const selectedSubcategory = (selectedCategory?.children || []).find(
    (node) => Number(node.id) === Number(subcategoryId)
  );

  return (selectedSubcategory?.children || []).filter((node) =>
    matchesAudience(node.audience, audience)
  );
}

const createCategoryOptions = useMemo(() => {
  return getTopLevelCategoriesForAudience(categories, newCollection.audience);
}, [categories, newCollection.audience]);

const createSubcategoryOptions = useMemo(() => {
  return getSubcategoriesForCategory(
    categories,
    newCollection.category_id,
    newCollection.audience
  );
}, [categories, newCollection.category_id, newCollection.audience]);

const createTypeOptions = useMemo(() => {
  return getTypesForSubcategory(
    categories,
    newCollection.category_id,
    newCollection.subcategory_id,
    newCollection.audience
  );
}, [
  categories,
  newCollection.category_id,
  newCollection.subcategory_id,
  newCollection.audience,
]);




const filteredBrands = useMemo(() => {
  const q = brandSearch.trim().toLowerCase();
  if (!q) return brands.slice(0, 30);

  return brands
    .filter((brand) =>
      [brand.name, brand.storeName, brand.slug]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    )
    .slice(0, 30);
}, [brands, brandSearch]);


  async function loadAll() {
    try {
      setLoading(true);

      const requests: Promise<any>[] = [
  api.get("/admin/system/categories"),
  api.get("/admin/system/banners"),
  api.get("/admin/system/collections"),
  api.get("/admin/system/brands"),
];

      const [catRes, bannerRes, colRes, brandRes] = await Promise.all(requests);

      if (catRes.data?.success) setCategories(catRes.data.categories || []);
      if (bannerRes.data?.success) setBanners(bannerRes.data.banners || []);
      if (colRes.data?.success) setCollections(colRes.data.collections || []);
      if (brandRes.data?.success) setBrands(brandRes.data.brands || []);

    } catch (e) {
      console.error(e);
      alert("Error loading system data");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);


  useEffect(() => {
  if (newCollection.collection_type === "campaign") {
    setNewCollection((p) => ({
      ...p,
      only_discounted: false,
      only_new_arrivals: false,
    }));
  }

  if (newCollection.collection_type === "collaboration") {
    setNewCollection((p) => ({
      ...p,
      only_discounted: false,
    }));
  }

  if (newCollection.collection_type === "exclusive") {
    setNewCollection((p) => ({
      ...p,
      show_on_home: true,
    }));
  }
}, [newCollection.collection_type]);

function toggleId(
  id: number,
  setter: React.Dispatch<React.SetStateAction<number[]>>
) {
  setter((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
}




async function createCollection(e: React.FormEvent) {
  e.preventDefault();

  try {
    setSavingId("new-collection");

    const finalCollectionType =
      newCollection.collection_type === "other"
        ? newCollection.collection_type_other.trim() || "normal"
        : newCollection.collection_type;

    await api.post("/admin/system/collections", {
      name: newCollection.name,
      description: newCollection.description || null,
      collection_type: finalCollectionType,
      audience: newCollection.audience || "all",
      category_id: newCollection.category_id || null,
      subcategory_id: newCollection.subcategory_id || null,
      type_category_id: newCollection.type_category_id || null,
      brand_ids: newCollection.brand_ids,
      season_values: newCollection.season_values,
      only_in_stock: newCollection.only_in_stock,
      only_discounted: newCollection.only_discounted,
      only_new_arrivals: newCollection.only_new_arrivals,
      new_arrivals_days: newCollection.new_arrivals_days
        ? Number(newCollection.new_arrivals_days)
        : 30,
      show_on_home: newCollection.show_on_home,
      is_active: newCollection.is_active,
      starts_at: newCollection.starts_at || null,
      ends_at: newCollection.ends_at || null,
    });

    setNewCollection({
      name: "",
      description: "",
      collection_type: "normal",
      collection_type_other: "",
      audience: "all",
      category_id: "",
      subcategory_id: "",
      type_category_id: "",
      brand_ids: [] as number[],
      season_values: [] as string[],
      only_in_stock: true,
      only_discounted: false,
      only_new_arrivals: false,
      new_arrivals_days: "30",
      show_on_home: true,
      is_active: true,
      starts_at: "",
      ends_at: "",
    });

    setCollectionPreview(null);
    setBrandSearch("");
    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to create collection");
  } finally {
    setSavingId(null);
  }
}

async function updateBanner(banner: Banner) {
  try {
    setSavingId(`banner-${banner.id}`);

    await api.patch(`/admin/system/banners/${banner.id}`, {
      title: banner.title,
      internal_name: banner.internalName || null,
      media_type: banner.mediaType,
      media_url: banner.mediaUrl,
      placement: banner.placement,
      audience: banner.audience,
      collection_id: banner.collectionId || null,
      sort_order: Number(banner.sortOrder || 0),
      is_active: Number(banner.isActive) === 1,
      starts_at: banner.startsAt || null,
      ends_at: banner.endsAt || null,
    });

    await loadAll();
    setEditingHeroBannerId(null);
    setEditingSecondaryBannerId(null);
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to update banner");
  } finally {
    setSavingId(null);
  }
}

async function deleteBanner(id: number) {
  const ok = window.confirm("Delete this banner?");
  if (!ok) return;

  try {
    setSavingId(`delete-banner-${id}`);
    await api.delete(`/admin/system/banners/${id}`);
    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to delete banner");
  } finally {
    setSavingId(null);
  }
}


async function updateCollection(collection: Collection) {
  try {
    setSavingId(`collection-${collection.id}`);

    await api.patch(`/admin/system/collections/${collection.id}`, {
      name: collection.name,
      description: collection.description || null,
      collection_type: collection.collectionType,
      audience: collection.audience || "all",
      category_id: collection.categoryId || null,
      subcategory_id: collection.subcategoryId || null,
      type_category_id: collection.typeCategoryId || null,
      brand_ids: (collection as any).brandIds || [],
      season_values: (collection as any).seasonValues || [],
      only_in_stock: Number(collection.onlyInStock || 0) === 1,
      only_discounted: Number(collection.onlyDiscounted || 0) === 1,
      only_new_arrivals: Number(collection.onlyNewArrivals || 0) === 1,
      new_arrivals_days: Number(collection.newArrivalsDays || 30),
      show_on_home: Number(collection.showOnHome) === 1,
      is_active: Number(collection.isActive) === 1,
      starts_at: collection.startsAt || null,
      ends_at: collection.endsAt || null,
    });

    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to update collection");
  } finally {
    setSavingId(null);
  }
}


async function previewCollectionBuilder() {
  try {
    setCollectionPreviewLoading(true);

    const res = await api.post("/admin/system/collections/preview", {
      audience: newCollection.audience || "all",
      category_id: newCollection.category_id || null,
      subcategory_id: newCollection.subcategory_id || null,
      type_category_id: newCollection.type_category_id || null,
      brand_ids: newCollection.brand_ids,
      season_values: newCollection.season_values,
      only_in_stock: newCollection.only_in_stock,
      only_discounted: newCollection.only_discounted,
      only_new_arrivals: newCollection.only_new_arrivals,
      new_arrivals_days: newCollection.new_arrivals_days
        ? Number(newCollection.new_arrivals_days)
        : 30,
      max_products: 8,
    });

    if (res.data?.success) {
      setCollectionPreview({
        total: Number(res.data.total || 0),
        products: res.data.products || [],
      });
    } else {
      setCollectionPreview(null);
    }
  } catch (error: any) {
    console.error("PREVIEW COLLECTION ERROR:", error);
    alert(error?.response?.data?.message || "Failed to preview collection");
  } finally {
    setCollectionPreviewLoading(false);
  }
}

  function updateCategoryNode(
    id: number,
    updater: (node: CategoryNode) => CategoryNode,
    nodes = categories
  ): CategoryNode[] {
    return nodes.map((node) => {
      if (node.id === id) return updater(node);
      return {
        ...node,
        children: node.children ? updateCategoryNode(id, updater, node.children) : [],
      };
    });
  }

  function setCategoryField(id: number, key: keyof CategoryNode, value: any) {
    setCategories((prev) =>
      updateCategoryNode(id, (node) => ({
        ...node,
        [key]: value,
      }), prev)
    );
  }

  function setBannerField(id: number, key: keyof Banner, value: any) {
    setBanners((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item))
    );
  }

  function setCollectionField(id: number, key: keyof Collection, value: any) {
    setCollections((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [key]: value } : item))
    );
  }



function openCreateMainCategory() {
  setCategoryModal({
    open: true,
    mode: "create-main",
    targetParentId: null,
    editingCategory: null,
  });

  setCategoryForm({
    name: "",
    audience: "unisex",
    image_url: "",
    is_active: true,
  });
}

function openCreateSubcategory(parentId: number) {
  setCategoryModal({
    open: true,
    mode: "create-sub",
    targetParentId: parentId,
    editingCategory: null,
  });

  setCategoryForm({
    name: "",
    audience: "unisex",
    image_url: "",
    is_active: true,
  });
}

function openCreateType(parentId: number) {
  setCategoryModal({
    open: true,
    mode: "create-type",
    targetParentId: parentId,
    editingCategory: null,
  });

  setCategoryForm({
    name: "",
    audience: "unisex",
    image_url: "",
    is_active: true,
  });
}

function openEditCategory(category: CategoryNode) {
  setCategoryModal({
    open: true,
    mode: "edit",
    targetParentId: category.parentId || null,
    editingCategory: category,
  });

  setCategoryForm({
    name: category.name || "",
    audience: String(category.audience || "unisex"),
    image_url: category.imageUrl || "",
    is_active: Number(category.isActive) === 1,
  });
}

function closeCategoryModal() {
  setCategoryModal({
    open: false,
    mode: "create-main",
    targetParentId: null,
    editingCategory: null,
  });
}

async function uploadCategoryImage(file: File) {
  try {
    setSavingId("category-image");

    const formData = new FormData();
    formData.append("image", file);

    const res = await api.post("/admin/system/categories/upload-image", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (res.data?.success) {
      setCategoryForm((prev) => ({
        ...prev,
        image_url: res.data.imageUrl || "",
      }));
    }
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to upload category image");
  } finally {
    setSavingId(null);
  }
}

async function submitCategoryForm(e: React.FormEvent<HTMLFormElement>) {
  e.preventDefault();

  try {
    setSavingId("category-modal");

    if (!categoryForm.name.trim()) {
      alert("Category name is required");
      return;
    }

    if (categoryModal.mode === "edit" && categoryModal.editingCategory) {
      await api.patch(
        `/admin/system/categories/${categoryModal.editingCategory.id}`,
        {
          name: categoryForm.name.trim(),
          audience: categoryForm.audience,
          image_url: categoryForm.image_url || null,
          is_active: categoryForm.is_active,
        }
      );
    } else {
      await api.post("/admin/system/categories", {
        name: categoryForm.name.trim(),
        audience: categoryForm.audience,
        image_url: categoryForm.image_url || null,
        is_active: categoryForm.is_active,
        parent_id: categoryModal.targetParentId,
      });
    }

    closeCategoryModal();
    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to save category");
  } finally {
    setSavingId(null);
  }
}

function findCategoryById(nodes: CategoryNode[], id: number): CategoryNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const found = findCategoryById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

const selectedCategory = selectedCategoryId

  ? findCategoryById(categories, selectedCategoryId)
  : categories[0] || null;
  
  useEffect(() => {
  const panel = rightCategoryPanelRef.current;
  if (!panel) return;

  const updateHeight = () => {
    const next = panel.offsetHeight;
    setLeftCategoriesMaxHeight(next > 0 ? next : null);
  };

  updateHeight();

  const observer = new ResizeObserver(() => {
    updateHeight();
  });

  observer.observe(panel);

  window.addEventListener("resize", updateHeight);

  return () => {
    observer.disconnect();
    window.removeEventListener("resize", updateHeight);
  };
}, [selectedCategory]);

  function renderCategoryCards(nodes: CategoryNode[]) {
  return (
    <div className="space-y-4">
      {nodes.map((category) => {
        const active = selectedCategoryId === category.id || (!selectedCategoryId && nodes[0]?.id === category.id);

        return (
          <button
            key={category.id}
            type="button"
            onClick={() => setSelectedCategoryId(category.id)}
            className={`group block w-full rounded-[28px] border p-4 text-left transition duration-300 ${
              active
                ? "border-black bg-white shadow-lg"
                : "border-neutral-200 bg-white shadow-sm hover:-translate-y-0.5 hover:shadow-md"
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-neutral-100">
                {category.imageUrl ? (
                  <img
                    src={resolveImageUrl(category.imageUrl)}
                    alt={category.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[11px] text-neutral-400">
                    No image
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="truncate text-base font-semibold text-neutral-900">
                    {category.name}
                  </div>

                  <Badge
                    text={String(category.audience || "unisex")}
                    tone="bg-blue-50 text-blue-700 border-blue-200"
                  />
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <Badge
                    text={Number(category.isActive) === 1 ? "active" : "inactive"}
                    tone={
                      Number(category.isActive) === 1
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }
                  />
                  <span className="text-xs text-neutral-400">
                    {category.children?.length || 0} subcategories
                  </span>
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
  
  
async function uploadBannerMedia(
  file: File,
  target: "hero" | "secondary" | number
) {
  try {
    setSavingId(`banner-media-${target}`);

    const formData = new FormData();
    formData.append("file", file);

    const res = await api.post("/admin/system/banners/upload-media", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    if (res.data?.success) {
      if (target === "hero") {
        setHeroBannerForm((prev) => ({
          ...prev,
          media_url: res.data.mediaUrl || "",
        }));
        return;
      }

      if (target === "secondary") {
        setSecondaryBannerForm((prev) => ({
          ...prev,
          media_url: res.data.mediaUrl || "",
        }));
        return;
      }

      setBanners((prev) =>
        prev.map((item) =>
          item.id === target
            ? {
                ...item,
                mediaUrl: res.data.mediaUrl || item.mediaUrl,
              }
            : item
        )
      );
    }
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to upload banner media");
  } finally {
    setSavingId(null);
  }
}



const heroBanners = useMemo(() => {
  return banners
    .filter(
      (banner) =>
        banner.placement === "hero" && banner.audience === bannerAudienceView
    )
    .sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));
}, [banners, bannerAudienceView]);

const secondaryBanner = useMemo(() => {
  return (
    banners.find(
      (banner) =>
        banner.placement === "secondary" &&
        banner.audience === bannerAudienceView
    ) || null
  );
}, [banners, bannerAudienceView]);

const secondaryBannerState = secondaryBanner
  ? getBannerLifecycleState(secondaryBanner)
  : null;

const secondaryBannerSchedule = secondaryBanner
  ? getBannerScheduleSummary(secondaryBanner)
  : null;

function handleHeroDragStart(id: number) {
  setDraggingHeroId(id);
}

function handleHeroDragEnd() {
  setDraggingHeroId(null);
}

async function handleHeroDrop(targetId: number) {
  if (!draggingHeroId || draggingHeroId === targetId) {
    setDraggingHeroId(null);
    return;
  }

  const current = [...heroBanners];
  const fromIndex = current.findIndex((item) => item.id === draggingHeroId);
  const toIndex = current.findIndex((item) => item.id === targetId);

  if (fromIndex === -1 || toIndex === -1) {
    setDraggingHeroId(null);
    return;
  }

  const [moved] = current.splice(fromIndex, 1);
  current.splice(toIndex, 0, moved);

  try {
    setSavingId("hero-reorder");

    await api.patch("/admin/system/banners/reorder", {
      banners: current.map((banner, index) => ({
        id: banner.id,
        sort_order: index,
      })),
    });

    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to reorder hero banners");
  } finally {
    setSavingId(null);
    setDraggingHeroId(null);
  }
}

async function createHeroBanner(e: React.FormEvent) {
  e.preventDefault();

  try {
    setSavingId("new-hero-banner");

    await api.post("/admin/system/banners", {
      title: heroBannerForm.title,
      internal_name: null,
      media_type: "image",
      media_url: heroBannerForm.media_url,
      placement: "hero",
      audience: heroBannerForm.audience,
      collection_id: heroBannerForm.collection_id || null,
      sort_order: heroBanners.length,
      is_active: heroBannerForm.is_active,
      starts_at: heroBannerForm.starts_at || null,
      ends_at: heroBannerForm.ends_at || null,
    });

    setHeroBannerForm({
      title: "",
      media_url: "",
      collection_id: "",
      audience: bannerAudienceView,
      is_active: true,
      starts_at: "",
      ends_at: "",
    });

    await loadAll();
  } catch (e: any) {
    console.error("CREATE HERO BANNER ERROR:", e?.response?.data || e);
    alert(
      e?.response?.data?.error ||
        e?.response?.data?.message ||
        "Failed to create hero banner"
    );
  } finally {
    setSavingId(null);
  }
}

async function createSecondaryBanner(e: React.FormEvent) {
  e.preventDefault();

  try {
    setSavingId("new-secondary-banner");

    await api.post("/admin/system/banners", {
      title: secondaryBannerForm.internal_name || "Secondary Banner",
      internal_name: secondaryBannerForm.internal_name || "Secondary Banner",
      media_type: "video",
      media_url: secondaryBannerForm.media_url,
      placement: "secondary",
      audience: secondaryBannerForm.audience,
      collection_id: secondaryBannerForm.collection_id || null,
      sort_order: 0,
      is_active: secondaryBannerForm.is_active,
      starts_at: secondaryBannerForm.starts_at || null,
      ends_at: secondaryBannerForm.ends_at || null,
    });

    setSecondaryBannerForm({
      internal_name: "",
      media_url: "",
      collection_id: "",
      audience: bannerAudienceView,
      is_active: true,
      starts_at: "",
      ends_at: "",
    });

    await loadAll();
  } catch (e: any) {
    console.error("CREATE SECONDARY BANNER ERROR:", e?.response?.data || e);
    alert(
      e?.response?.data?.error ||
        e?.response?.data?.message ||
        "Failed to create secondary banner"
    );
  } finally {
    setSavingId(null);
  }
}

useEffect(() => {
  setHeroBannerForm((prev) => ({ ...prev, audience: bannerAudienceView }));
  setSecondaryBannerForm((prev) => ({ ...prev, audience: bannerAudienceView }));
}, [bannerAudienceView]);


async function saveHeroBannerOrder(nextBanners: Banner[]) {
  try {
    setSavingId("hero-reorder");

    await api.patch("/admin/system/banners/reorder", {
      banners: nextBanners.map((banner, index) => ({
        id: banner.id,
        sort_order: index,
      })),
    });

    await loadAll();
  } catch (e: any) {
    alert(e?.response?.data?.message || "Failed to reorder hero banners");
  } finally {
    setSavingId(null);
  }
}



  function tone(status: string) {
    if (status === "active" || status === "hero" || status === "image") {
      return "bg-green-50 text-green-700 border-green-200";
    }

    if (status === "scheduled") {
      return "bg-amber-50 text-amber-700 border-amber-200";
    }

    if (status === "secondary" || status === "video") {
      return "bg-blue-50 text-blue-700 border-blue-200";
    }

    if (status === "expired") {
      return "bg-red-50 text-red-700 border-red-200";
    }

    if (status === "inactive") {
      return "bg-neutral-100 text-neutral-700 border-neutral-300";
    }

    return "bg-neutral-50 text-neutral-700 border-neutral-200";
  }

  const stats = useMemo(() => {
    const totalCategories = countNodes(categories);
    const activeCategories = countActiveNodes(categories);
    const activeBanners = banners.filter((b) => Number(b.isActive) === 1).length;
    const homeCollections = collections.filter(
      (c) => Number(c.showOnHome) === 1
    ).length;




    return {
      totalCategories,
      activeCategories,
      totalBanners: banners.length,
      activeBanners,
      totalCollections: collections.length,
      homeCollections,
    };
  }, [categories, banners, collections]);

  if (loading) {
    return (
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="text-sm text-neutral-500">Loading system maintenance...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">System Maintenance</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Manage category tree, home banners, collections, and dynamic homepage content.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard title="Categories" value={String(stats.totalCategories)} />
        <StatCard title="Active Categories" value={String(stats.activeCategories)} />
        <StatCard title="Banners" value={String(stats.totalBanners)} />
        <StatCard title="Active Banners" value={String(stats.activeBanners)} />
        <StatCard title="Collections" value={String(stats.totalCollections)} />
        <StatCard title="Home Collections" value={String(stats.homeCollections)} />
      </section>

      <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
  <CollapseHeader
    title="Category Tree Manager"
    hint="Create and organize category, subcategory, and type nodes dynamically."
    open={openCat}
    onClick={() => setOpenCat((s) => !s)}
  />

  {openCat ? (
    <div className="border-t border-neutral-200 px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-neutral-900">
            Category Structure
          </h3>
          <p className="mt-1 text-sm text-neutral-500">
            Build the hierarchy visually: category → subcategory → type.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateMainCategory}
          className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90"
        >
          Add Main Category
        </button>
      </div>

      <div className="mt-6">
        <div className="mb-3 text-sm font-semibold text-neutral-900">
          Current Category Tree
        </div>

        {categories.length === 0 ? (
          <EmptyState text="No categories yet" />
        ) : (
          <div className="mt-4 flex flex-col items-start gap-6 2xl:flex-row">
            <div className="w-full 2xl:w-[380px] 2xl:shrink-0">
  <div
    ref={leftCategoriesRef}
    className="rounded-[32px] border border-neutral-200 bg-neutral-50 p-4"
    style={
      leftCategoriesMaxHeight
        ? {
            maxHeight: `${leftCategoriesMaxHeight}px`,
            overflowY: "auto",
          }
        : undefined
    }
  >
    {renderCategoryCards(categories)}
  </div>
</div>

            <div className="min-w-0 flex-1 self-start">
              {selectedCategory ? (
               <div
  ref={rightCategoryPanelRef}
  className="rounded-[32px] border border-neutral-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-3xl bg-neutral-100">
                        {selectedCategory.imageUrl ? (
                          <img
                            src={resolveImageUrl(selectedCategory.imageUrl)}
                            alt={selectedCategory.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
                            No image
                          </div>
                        )}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-2xl font-semibold text-neutral-900">
                            {selectedCategory.name}
                          </h3>

                          <Badge
                            text={String(selectedCategory.audience || "unisex")}
                            tone="bg-blue-50 text-blue-700 border-blue-200"
                          />
                          <Badge
                            text={
                              Number(selectedCategory.isActive) === 1
                                ? "active"
                                : "inactive"
                            }
                            tone={
                              Number(selectedCategory.isActive) === 1
                                ? "bg-green-50 text-green-700 border-green-200"
                                : "bg-red-50 text-red-700 border-red-200"
                            }
                          />
                        </div>

                        <p className="mt-2 text-sm text-neutral-500">
                          Manage subcategories and types for this category.
                        </p>

                        <div className="mt-4 flex flex-wrap gap-3">
                          <button
                            type="button"
                            onClick={() => openEditCategory(selectedCategory)}
                            className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                          >
                            Edit Category
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              openCreateSubcategory(selectedCategory.id)
                            }
                            className="rounded-2xl bg-black px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                          >
                            Add Subcategory
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 border-t border-neutral-100 pt-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h4 className="text-lg font-semibold text-neutral-900">
                        Subcategories
                      </h4>
                      <span className="text-sm text-neutral-400">
                        {selectedCategory.children?.length || 0} item(s)
                      </span>
                    </div>

                    {selectedCategory.children?.length ? (
                      <div className="space-y-3">
                        {selectedCategory.children.map((sub) => (
                          <div
                            key={sub.id}
                            className="rounded-[26px] border border-neutral-200 bg-neutral-50 p-4 transition duration-300 hover:border-neutral-300 hover:bg-white"
                          >
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <div className="text-lg font-semibold text-neutral-900">
                                    {sub.name}
                                  </div>

                                  <Badge
                                    text={String(sub.audience || "unisex")}
                                    tone="bg-blue-50 text-blue-700 border-blue-200"
                                  />
                                  <Badge
                                    text={
                                      Number(sub.isActive) === 1
                                        ? "active"
                                        : "inactive"
                                    }
                                    tone={
                                      Number(sub.isActive) === 1
                                        ? "bg-green-50 text-green-700 border-green-200"
                                        : "bg-red-50 text-red-700 border-red-200"
                                    }
                                  />
                                </div>

                                <div className="mt-3 flex flex-wrap gap-3">
                                  <button
                                    type="button"
                                    onClick={() => openEditCategory(sub)}
                                    className="rounded-2xl border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => openCreateType(sub.id)}
                                    className="rounded-2xl border border-black px-4 py-2 text-sm font-medium text-black transition hover:bg-black hover:text-white"
                                  >
                                    Add Type
                                  </button>
                                </div>

                                <div className="mt-4">
                                  {sub.children?.length ? (
                                    <div className="flex flex-wrap gap-2">
                                      {sub.children.map((type) => (
                                        <button
                                          key={type.id}
                                          type="button"
                                          onClick={() => openEditCategory(type)}
                                          className="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm text-neutral-800 transition hover:border-black hover:shadow-sm"
                                        >
                                          <span>{type.name}</span>
                                          <span className="text-xs text-neutral-400">
                                            {type.audience || "unisex"}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  ) : (
                                    <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-400">
                                      No types yet
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-neutral-300 bg-neutral-50 p-6 text-sm text-neutral-500">
                        No subcategories yet
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <EmptyState text="No categories yet" />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  ) : null}
</section>

      
         <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
  <CollapseHeader
    title="Banner Manager"
    hint="Manage hero banners and the single secondary video banner for the homepage."
    open={openBanner}
    onClick={() => setOpenBanner((s) => !s)}
  />

  {openBanner ? (
    <div className="border-t border-neutral-200 px-6 py-5">
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-neutral-700">Audience:</span>

        {(["women", "men"] as const).map((audience) => (
          <button
            key={audience}
            type="button"
            onClick={() => setBannerAudienceView(audience)}
            className={`rounded-full border px-4 py-2 text-sm transition ${
              bannerAudienceView === audience
                ? "border-black bg-black text-white"
                : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
            }`}
          >
            {audience === "women" ? "Women" : "Men"}
          </button>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-neutral-900">Hero Banner</h3>
            <p className="mt-1 text-sm text-neutral-500">
              Main homepage slider for {bannerAudienceView}.
            </p>
          </div>

          <form onSubmit={createHeroBanner} className="grid gap-4">
            <Field label="Banner Title *">
              <input
                value={heroBannerForm.title}
                onChange={(e) =>
                  setHeroBannerForm((p) => ({ ...p, title: e.target.value }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                placeholder="DRIP STYLE"
              />
            </Field>

            <Field label="Hero Image *">
              <div className="space-y-3">
                <input
  ref={heroBannerInputRef}
  type="file"
  accept="image/*"
  className="hidden"
  onChange={(e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (bannerUploadTarget && typeof bannerUploadTarget === "number") {
      uploadBannerMedia(file, bannerUploadTarget);
    } else {
      uploadBannerMedia(file, "hero");
    }

    setBannerUploadTarget(null);
    e.currentTarget.value = "";
  }}
/>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => heroBannerInputRef.current?.click()}
                    disabled={savingId === "banner-media-hero"}
                    className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-60"
                  >
                    {savingId === "banner-media-hero" ? "Uploading..." : "Upload Image"}
                  </button>

                  {heroBannerForm.media_url ? (
                    <span className="rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-700">
                      Image uploaded
                    </span>
                  ) : null}
                </div>
              </div>
            </Field>

            <Field label="Linked Collection *">
              <select
                value={heroBannerForm.collection_id}
                onChange={(e) =>
                  setHeroBannerForm((p) => ({
                    ...p,
                    collection_id: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="">Select collection</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name} • {collection.collectionType}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Status">
                <select
                  value={heroBannerForm.is_active ? "1" : "0"}
                  onChange={(e) =>
                    setHeroBannerForm((p) => ({
                      ...p,
                      is_active: e.target.value === "1",
                    }))
                  }
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </Field>

              <Field label="Starts At">
                <input
                  value={heroBannerForm.starts_at}
                  onChange={(e) =>
                    setHeroBannerForm((p) => ({
                      ...p,
                      starts_at: e.target.value,
                    }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </Field>

              <Field label="Ends At">
                <input
                  value={heroBannerForm.ends_at}
                  onChange={(e) =>
                    setHeroBannerForm((p) => ({
                      ...p,
                      ends_at: e.target.value,
                    }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </Field>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingId === "new-hero-banner"}
                className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {savingId === "new-hero-banner" ? "Adding..." : "Add Hero Banner"}
              </button>
            </div>
          </form>

          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h4 className="text-sm font-semibold text-neutral-900">Hero Order</h4>
              <span className="text-xs text-neutral-400">Drag & drop to reorder</span>
            </div>

            <div className="space-y-3">
              {heroBanners.length === 0 ? (
                <EmptyState text="No hero banners found" />
              ) : (
                heroBanners.map((banner) => {
                  const editing = editingHeroBannerId === banner.id;
                  const lifecycleState = getBannerLifecycleState(banner);
                  const scheduleSummary = getBannerScheduleSummary(banner);

                  return (
                    <div
                      key={banner.id}
                      draggable
                      onDragStart={() => handleHeroDragStart(banner.id)}
                      onDragEnd={handleHeroDragEnd}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => handleHeroDrop(banner.id)}
                      className="rounded-2xl border border-neutral-200 bg-neutral-50 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-400 cursor-move">
                          ↕
                        </div>

                        <div className="h-14 w-20 overflow-hidden rounded-xl bg-neutral-100">
                          {banner.mediaUrl ? (
                            <img
                              src={resolveImageUrl(banner.mediaUrl)}
                              alt={banner.title}
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="truncate font-medium text-neutral-900">
                              {banner.title}
                            </div>
                            <Badge
                              text={lifecycleState}
                              tone={tone(lifecycleState)}
                            />
                            <Badge
                              text={banner.audience}
                              tone="bg-blue-50 text-blue-700 border-blue-200"
                            />
                          </div>
                          <div className="mt-1 text-xs text-neutral-500">
                            {banner.collectionName || "No collection linked"}
                          </div>
                          <div className="mt-1 text-[11px] text-neutral-400">
                            {scheduleSummary.startsText}
                          </div>
                          <div className="text-[11px] text-neutral-400">
                            {scheduleSummary.endsText}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
  <button
    type="button"
    onClick={() =>
      setEditingHeroBannerId((prev) =>
        prev === banner.id ? null : banner.id
      )
    }
    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs hover:bg-white"
  >
    {editing ? "Close" : "Edit"}
  </button>

  <button
    type="button"
    onClick={() => deleteBanner(banner.id)}
    disabled={savingId === `delete-banner-${banner.id}`}
    className="rounded-xl border border-red-300 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60"
  >
    Delete
  </button>
</div>
                      </div>

                      {editing ? (
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <Field label="Title">
                            <input
                              value={banner.title}
                              onChange={(e) =>
                                setBannerField(banner.id, "title", e.target.value)
                              }
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            />
                          </Field>

                          <Field label="Linked Collection">
                            <select
                              value={banner.collectionId || ""}
                              onChange={(e) =>
                                setBannerField(
                                  banner.id,
                                  "collectionId",
                                  e.target.value ? Number(e.target.value) : null
                                )
                              }
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            >
                              <option value="">Select collection</option>
                              {collections.map((collection) => (
                                <option key={collection.id} value={collection.id}>
                                  {collection.name} • {collection.collectionType}
                                </option>
                              ))}
                            </select>
                          </Field>

                          <Field label="Status">
                            <select
                              value={Number(banner.isActive) === 1 ? "1" : "0"}
                              onChange={(e) =>
                                setBannerField(
                                  banner.id,
                                  "isActive",
                                  Number(e.target.value)
                                )
                              }
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            >
                              <option value="1">Active</option>
                              <option value="0">Inactive</option>
                            </select>
                          </Field>

                          <Field label="Audience">
                            <select
                              value={banner.audience}
                              onChange={(e) =>
                                setBannerField(
                                  banner.id,
                                  "audience",
                                  e.target.value as "women" | "men"
                                )
                              }
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            >
                              <option value="women">Women</option>
                              <option value="men">Men</option>
                            </select>
                          </Field>

                          <Field label="Starts At">
                            <input
                              value={toDateTimeLocalValue(banner.startsAt)}
                              onChange={(e) =>
                                setBannerField(
                                  banner.id,
                                  "startsAt",
                                  e.target.value || null
                                )
                              }
                              type="datetime-local"
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            />
                          </Field>

                          <Field label="Ends At">
                            <input
                              value={toDateTimeLocalValue(banner.endsAt)}
                              onChange={(e) =>
                                setBannerField(
                                  banner.id,
                                  "endsAt",
                                  e.target.value || null
                                )
                              }
                              type="datetime-local"
                              className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                            />
                          </Field>

                          <Field label="Replace Image">
                            <div className="flex gap-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setBannerUploadTarget(banner.id);
                                  heroBannerInputRef.current?.click();
                                }}
                                className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm hover:bg-neutral-100"
                              >
                                Replace image
                              </button>
                            </div>
                          </Field>

                          <div className="md:col-span-2 flex justify-end">
                            <button
                              type="button"
                              onClick={() => updateBanner(banner)}
                              disabled={savingId === `banner-${banner.id}`}
                              className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                            >
                              {savingId === `banner-${banner.id}` ? "Saving..." : "Save Banner"}
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-neutral-900">
              Secondary Video Banner
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              Vertical video banner for {bannerAudienceView}.
            </p>
          </div>

          <form onSubmit={createSecondaryBanner} className="grid gap-4">
            <Field label="Internal Name *">
              <input
                value={secondaryBannerForm.internal_name}
                onChange={(e) =>
                  setSecondaryBannerForm((p) => ({
                    ...p,
                    internal_name: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                placeholder="Ramadan Promo Video"
              />
            </Field>

            <Field label="Video *">
              <div className="space-y-3">
                <input
  ref={secondaryBannerInputRef}
  type="file"
  accept="video/*"
  className="hidden"
  onChange={(e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (bannerUploadTarget && typeof bannerUploadTarget === "number") {
      uploadBannerMedia(file, bannerUploadTarget);
    } else {
      uploadBannerMedia(file, "secondary");
    }

    setBannerUploadTarget(null);
    e.currentTarget.value = "";
  }}
/>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => secondaryBannerInputRef.current?.click()}
                    disabled={savingId === "banner-media-secondary"}
                    className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-60"
                  >
                    {savingId === "banner-media-secondary" ? "Uploading..." : "Upload Video"}
                  </button>

                  {secondaryBannerForm.media_url ? (
                    <span className="rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-700">
                      Video uploaded
                    </span>
                  ) : null}
                </div>
              </div>
            </Field>

            <Field label="Linked Collection *">
              <select
                value={secondaryBannerForm.collection_id}
                onChange={(e) =>
                  setSecondaryBannerForm((p) => ({
                    ...p,
                    collection_id: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="">Select collection</option>
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name} • {collection.collectionType}
                  </option>
                ))}
              </select>
            </Field>

            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Status">
                <select
                  value={secondaryBannerForm.is_active ? "1" : "0"}
                  onChange={(e) =>
                    setSecondaryBannerForm((p) => ({
                      ...p,
                      is_active: e.target.value === "1",
                    }))
                  }
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                >
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </Field>

              <Field label="Starts At">
                <input
                  value={secondaryBannerForm.starts_at}
                  onChange={(e) =>
                    setSecondaryBannerForm((p) => ({
                      ...p,
                      starts_at: e.target.value,
                    }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </Field>

              <Field label="Ends At">
                <input
                  value={secondaryBannerForm.ends_at}
                  onChange={(e) =>
                    setSecondaryBannerForm((p) => ({
                      ...p,
                      ends_at: e.target.value,
                    }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </Field>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingId === "new-secondary-banner"}
                className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {savingId === "new-secondary-banner" ? "Saving..." : "Save Secondary Banner"}
              </button>
            </div>
          </form>

          <div className="mt-6">
            {!secondaryBanner ? (
              <EmptyState text="No secondary banner found" />
            ) : (
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="font-medium text-neutral-900">
                        {secondaryBanner.internalName || secondaryBanner.title}
                      </div>
                      <Badge
                        text={secondaryBannerState || "inactive"}
                        tone={tone(secondaryBannerState || "inactive")}
                      />
                      <Badge
                        text={secondaryBanner.audience}
                        tone="bg-blue-50 text-blue-700 border-blue-200"
                      />
                    </div>
                    <div className="mt-1 text-xs text-neutral-500">
                      {secondaryBanner.collectionName || "No collection linked"}
                    </div>
                    <div className="mt-1 text-[11px] text-neutral-400">
                      {secondaryBannerSchedule?.startsText}
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      {secondaryBannerSchedule?.endsText}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-2">
  <button
    type="button"
    onClick={() =>
      setEditingSecondaryBannerId((prev) =>
        prev === secondaryBanner.id ? null : secondaryBanner.id
      )
    }
    className="rounded-xl border border-neutral-300 px-3 py-2 text-xs hover:bg-white"
  >
    {editingSecondaryBannerId === secondaryBanner.id ? "Close" : "Edit"}
  </button>

  <button
    type="button"
    onClick={() => deleteBanner(secondaryBanner.id)}
    disabled={savingId === `delete-banner-${secondaryBanner.id}`}
    className="rounded-xl border border-red-300 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60"
  >
    Delete
  </button>
</div>
                  </div>
                </div>

                <div className="mt-4 flex justify-center">
                  <div className="w-[220px] overflow-hidden rounded-[28px] border border-neutral-200 bg-black">
                    {secondaryBanner.mediaUrl ? (
                      <video
                        src={resolveImageUrl(secondaryBanner.mediaUrl)}
                        className="aspect-[9/16] w-full object-contain bg-black"
                        controls
                      />
                    ) : null}
                  </div>
                </div>

                {editingSecondaryBannerId === secondaryBanner.id ? (
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <Field label="Internal Name">
                      <input
                        value={secondaryBanner.internalName || ""}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "internalName",
                            e.target.value
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      />
                    </Field>

                    <Field label="Linked Collection">
                      <select
                        value={secondaryBanner.collectionId || ""}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "collectionId",
                            e.target.value ? Number(e.target.value) : null
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      >
                        <option value="">Select collection</option>
                        {collections.map((collection) => (
                          <option key={collection.id} value={collection.id}>
                            {collection.name} • {collection.collectionType}
                          </option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Status">
                      <select
                        value={Number(secondaryBanner.isActive) === 1 ? "1" : "0"}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "isActive",
                            Number(e.target.value)
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      >
                        <option value="1">Active</option>
                        <option value="0">Inactive</option>
                      </select>
                    </Field>

                    <Field label="Audience">
                      <select
                        value={secondaryBanner.audience}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "audience",
                            e.target.value as "women" | "men"
                          )
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      >
                        <option value="women">Women</option>
                        <option value="men">Men</option>
                      </select>
                    </Field>

                    <Field label="Starts At">
                      <input
                        value={toDateTimeLocalValue(secondaryBanner.startsAt)}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "startsAt",
                            e.target.value || null
                          )
                        }
                        type="datetime-local"
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      />
                    </Field>

                    <Field label="Ends At">
                      <input
                        value={toDateTimeLocalValue(secondaryBanner.endsAt)}
                        onChange={(e) =>
                          setBannerField(
                            secondaryBanner.id,
                            "endsAt",
                            e.target.value || null
                          )
                        }
                        type="datetime-local"
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      />
                    </Field>

                    <Field label="Replace Video">
                      <button
                        type="button"
                        onClick={() => {
                          setBannerUploadTarget(secondaryBanner.id);
                          secondaryBannerInputRef.current?.click();
                        }}
                        className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm hover:bg-neutral-100"
                      >
                        Replace video
                      </button>
                    </Field>

                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => updateBanner(secondaryBanner)}
                        disabled={savingId === `banner-${secondaryBanner.id}`}
                        className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                      >
                        {savingId === `banner-${secondaryBanner.id}` ? "Saving..." : "Save Secondary Banner"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  ) : null}
</section>


     <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-sm">
  <CollapseHeader
    title="Collections Manager"
    hint="Create clean, smart collections for banners, home sections, sales, new arrivals, and collaborations."
    open={openCollection}
    onClick={() => setOpenCollection((s) => !s)}
  />

  {openCollection ? (
    <div className="border-t border-neutral-200 px-6 py-5">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.08fr)_420px]">
        <div className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-neutral-900">
              Create Collection
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              Choose the audience, category path, and smart conditions. Drippy will match the products automatically.
            </p>
          </div>

          <form onSubmit={createCollection} className="grid gap-4 md:grid-cols-2">
            <Field label="Collection Name *">
              <input
                value={newCollection.name}
                onChange={(e) =>
                  setNewCollection((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                placeholder="Winter Collection"
              />
            </Field>

            <Field label="Collection Type">
              <select
                value={newCollection.collection_type}
                onChange={(e) =>
                  setNewCollection((p) => ({
                    ...p,
                    collection_type: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
              >
                <option value="normal">Normal</option>
                <option value="essential">Essential</option>
                <option value="exclusive">Exclusive</option>
                <option value="collaboration">Collaboration</option>
                <option value="campaign">Campaign</option>
                <option value="other">Other</option>
              </select>
            </Field>

            {newCollection.collection_type === "other" ? (
              <Field label="Custom Type">
                <input
                  value={newCollection.collection_type_other}
                  onChange={(e) =>
                    setNewCollection((p) => ({
                      ...p,
                      collection_type_other: e.target.value,
                    }))
                  }
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  placeholder="Ramadan Edit"
                />
              </Field>
            ) : null}

            <Field label="Audience">
  <select
    value={newCollection.audience}
    onChange={(e) =>
      setNewCollection((p) => ({
        ...p,
        audience: e.target.value,
        category_id: "",
        subcategory_id: "",
        type_category_id: "",
      }))
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
  >
    <option value="all">All</option>
    <option value="men">Men + Unisex</option>
    <option value="women">Women + Unisex</option>
    <option value="unisex">Unisex only</option>
  </select>
</Field>

<div className="md:col-span-2 rounded-3xl border border-neutral-200 bg-neutral-50 p-4">
  <div className="mb-3 text-sm font-semibold text-neutral-900">
    Seasons
  </div>

  <div className="flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() =>
        setNewCollection((p) => ({
          ...p,
          season_values: [],
        }))
      }
      className={`rounded-full border px-3 py-2 text-sm transition ${
        newCollection.season_values.length === 0
          ? "border-black bg-black text-white"
          : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
      }`}
    >
      All seasons
    </button>

    {[
      { value: "winter", label: "Winter" },
      { value: "summer", label: "Summer" },
      { value: "spring", label: "Spring" },
      { value: "autumn", label: "Autumn" },
      
    ].map((season) => {
      const active = newCollection.season_values.includes(season.value);

      return (
        <button
          key={season.value}
          type="button"
          onClick={() =>
            setNewCollection((p) => ({
              ...p,
              season_values: active
                ? p.season_values.filter((s) => s !== season.value)
                : [...p.season_values, season.value],
            }))
          }
          className={`rounded-full border px-3 py-2 text-sm transition ${
            active
              ? "border-black bg-black text-white"
              : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
          }`}
        >
          {season.label}
        </button>
      );
    })}
  </div>
</div>



            <Field label="Category">
  <select
    value={newCollection.category_id}
    onChange={(e) =>
      setNewCollection((p) => ({
        ...p,
        category_id: e.target.value,
        subcategory_id: "",
        type_category_id: "",
      }))
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
  >
    <option value="">All categories</option>
    {createCategoryOptions.map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>

            <Field label="Subcategory">
  <select
    value={newCollection.subcategory_id}
    onChange={(e) =>
      setNewCollection((p) => ({
        ...p,
        subcategory_id: e.target.value,
        type_category_id: "",
      }))
    }
    disabled={!newCollection.category_id || createSubcategoryOptions.length === 0}
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
  >
    <option value="">All subcategories</option>
    {createSubcategoryOptions.map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>

            <Field label="Type">
  <select
    value={newCollection.type_category_id}
    onChange={(e) =>
      setNewCollection((p) => ({
        ...p,
        type_category_id: e.target.value,
      }))
    }
    disabled={!newCollection.subcategory_id || createTypeOptions.length === 0}
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
  >
    <option value="">All types</option>
    {createTypeOptions.map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>


<div className="md:col-span-2 rounded-3xl border border-neutral-200 bg-neutral-50 p-4">
  <div className="mb-3 text-sm font-semibold text-neutral-900">
    Brand Filter
  </div>

  <input
    value={brandSearch}
    onChange={(e) => setBrandSearch(e.target.value)}
    placeholder="Search brands..."
    className="mb-3 w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
  />

  <div className="mb-3 flex flex-wrap gap-2">
    <button
      type="button"
      onClick={() =>
        setNewCollection((p) => ({
          ...p,
          brand_ids: [],
        }))
      }
      className={`rounded-full border px-3 py-2 text-sm transition ${
        newCollection.brand_ids.length === 0
          ? "border-black bg-black text-white"
          : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
      }`}
    >
      All brands
    </button>
  </div>

  <div className="max-h-44 overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-3">
    <div className="flex flex-wrap gap-2">
      {filteredBrands.map((brand) => {
        const active = newCollection.brand_ids.includes(brand.id);

        return (
          <button
            key={brand.id}
            type="button"
            onClick={() =>
              setNewCollection((p) => ({
                ...p,
                brand_ids: active
                  ? p.brand_ids.filter((id) => id !== brand.id)
                  : [...p.brand_ids, brand.id],
              }))
            }
            className={`rounded-full border px-3 py-2 text-sm transition ${
              active
                ? "border-black bg-black text-white"
                : "border-neutral-300 bg-white text-neutral-800 hover:bg-neutral-100"
            }`}
          >
            {brand.name}
          </button>
        );
      })}
    </div>
  </div>
</div>
 

              <Field label="Description">
              <textarea
                rows={4}
                value={newCollection.description}
                onChange={(e) =>
                  setNewCollection((p) => ({
                    ...p,
                    description: e.target.value,
                  }))
                }
                className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                placeholder="Optional notes about this collection"
              />
            </Field>

            <Field label="Schedule">
              <div className="grid gap-3">
                <input
                  value={newCollection.starts_at}
                  onChange={(e) =>
                    setNewCollection((p) => ({ ...p, starts_at: e.target.value }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
                <input
                  value={newCollection.ends_at}
                  onChange={(e) =>
                    setNewCollection((p) => ({ ...p, ends_at: e.target.value }))
                  }
                  type="datetime-local"
                  className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>
            </Field>

            <div className="md:col-span-2 rounded-3xl border border-neutral-200 bg-neutral-50 p-4">
              <div className="mb-3 text-sm font-semibold text-neutral-900">
                Smart Filters
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCollection.only_in_stock}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        only_in_stock: e.target.checked,
                      }))
                    }
                  />
                  In stock only
                </label>

                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCollection.only_discounted}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        only_discounted: e.target.checked,
                      }))
                    }
                  />
                  Discounted only
                </label>

                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCollection.only_new_arrivals}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        only_new_arrivals: e.target.checked,
                      }))
                    }
                  />
                  New arrivals only
                </label>

                {newCollection.only_new_arrivals ? (
                  <input
                    value={newCollection.new_arrivals_days}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        new_arrivals_days: e.target.value,
                      }))
                    }
                    type="number"
                    className="rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    placeholder="Days, e.g. 30"
                  />
                ) : null}

                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCollection.show_on_home}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        show_on_home: e.target.checked,
                      }))
                    }
                  />
                  Show on home
                </label>

                <label className="flex items-center gap-2 text-sm text-neutral-700">
                  <input
                    type="checkbox"
                    checked={newCollection.is_active}
                    onChange={(e) =>
                      setNewCollection((p) => ({
                        ...p,
                        is_active: e.target.checked,
                      }))
                    }
                  />
                  Active
                </label>
              </div>
            </div>

            <div className="md:col-span-2 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={previewCollectionBuilder}
                disabled={collectionPreviewLoading}
                className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100 disabled:opacity-60"
              >
                {collectionPreviewLoading ? "Previewing..." : "Preview Products"}
              </button>

              <button
                type="submit"
                disabled={savingId === "new-collection"}
                className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
              >
                {savingId === "new-collection" ? "Creating..." : "Create Collection"}
              </button>
            </div>
          </form>
        </div>

        <div className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm xl:sticky xl:top-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold text-neutral-900">
              Live Preview
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              See the product count and a small sample before publishing this collection.
            </p>
          </div>

          {!collectionPreview ? (
            <EmptyState text="No preview yet. Use Preview Products to see matching items." />
          ) : (
            <div className="flex max-h-[720px] flex-col gap-4">
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                <div className="text-sm text-neutral-500">Matching Products</div>
                <div className="mt-1 text-2xl font-bold text-neutral-900">
                  {collectionPreview.total}
                </div>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                {collectionPreview.products.length === 0 ? (
                  <EmptyState text="No products matched these filters." />
                ) : (
                  collectionPreview.products.slice(0, 4).map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 rounded-2xl border border-neutral-200 p-3"
                    >
                      <div className="h-16 w-16 overflow-hidden rounded-xl bg-neutral-100">
                        {product.imageUrl ? (
                          <img
                            src={resolveImageUrl(product.imageUrl)}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[10px] text-neutral-400">
                            No image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-neutral-900">
                          {product.name}
                        </div>
                        <div className="mt-1 text-xs text-neutral-500">
                          {product.brandName || "No brand"} • {product.categoryName || "No category"}
                        </div>
                        <div className="mt-1 text-xs text-neutral-400">
                          {product.season || "all_season"}
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="font-semibold text-neutral-900">
                          {Number(product.basePrice || 0).toFixed(2)} EGP
                        </div>
                        {product.compareAtPrice ? (
                          <div className="text-xs text-neutral-400 line-through">
                            {Number(product.compareAtPrice).toFixed(2)} EGP
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {collections.length === 0 ? (
          <EmptyState text="No collections found" />
        ) : (
          collections.map((collection: any) => {
            const expanded = expandedCollectionIds.includes(collection.id);

            return (
              <div
                key={collection.id}
                className="rounded-[30px] border border-neutral-200 bg-white p-5 shadow-sm transition duration-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-semibold text-neutral-900">
                        {collection.name}
                      </h3>

                      <Badge
                        text={collection.collectionType}
                        tone="bg-blue-50 text-blue-700 border-blue-200"
                      />
                      <Badge
                        text={Number(collection.isActive) === 1 ? "active" : "inactive"}
                        tone={
                          Number(collection.isActive) === 1
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-red-50 text-red-700 border-red-200"
                        }
                      />
                    </div>



                    <div className="mt-2 text-sm text-neutral-500">
                      {collection.audience || "all"} • {collection.itemsCount} matched product(s)
                    </div>
                  </div>


                  <button
                    type="button"
                    onClick={() => toggleId(collection.id, setExpandedCollectionIds)}
                    className="rounded-2xl border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
                  >
                    {expanded ? "Hide" : "Edit"}
                  </button>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <InfoBox label="Category" value={collection.categoryName || "-"} />
                  <InfoBox label="Subcategory" value={collection.subcategoryName || "-"} />
                  <InfoBox label="Type" value={collection.typeCategoryName || "-"} />
                  <InfoBox label="Brand" value={collection.brandName || "All brands"} />
                  <InfoBox
                    label="Discounted"
                    value={Number(collection.onlyDiscounted || 0) === 1 ? "Yes" : "No"}
                  />
                  <InfoBox
                    label="New Arrivals"
                    value={
                      Number(collection.onlyNewArrivals || 0) === 1
                        ? `${Number(collection.newArrivalsDays || 30)} days`
                        : "No"
                    }
                  />
                </div>

                {expanded ? (
                  <div className="mt-5 grid gap-4 md:grid-cols-2">
                    <Field label="Name">
                      <input
                        value={collection.name}
                        onChange={(e) =>
                          setCollectionField(collection.id, "name", e.target.value)
                        }
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      />
                    </Field>

                   <Field label="Audience">
  <select
    value={collection.audience || "all"}
    onChange={(e) =>
      setCollections((prev) =>
        prev.map((item: any) =>
          item.id === collection.id
            ? {
                ...item,
                audience: e.target.value,
              }
            : item
        )
      )
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
  >
    <option value="all">All</option>
    <option value="men">Men + Unisex</option>
    <option value="women">Women + Unisex</option>
    <option value="unisex">Unisex only</option>
  </select>
</Field>

                    <Field label="Category">
  <select
    value={collection.categoryId || ""}
    onChange={(e) =>
      setCollections((prev) =>
        prev.map((item) =>
          item.id === collection.id
            ? {
                ...item,
                categoryId: e.target.value ? Number(e.target.value) : null,
                subcategoryId: null,
                typeCategoryId: null,
              }
            : item
        )
      )
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
  >
    <option value="">All categories</option>
    {getTopLevelCategoriesForAudience(categories, collection.audience).map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>

<Field label="Subcategory">
  <select
    value={collection.subcategoryId || ""}
    onChange={(e) =>
      setCollections((prev) =>
        prev.map((item) =>
          item.id === collection.id
            ? {
                ...item,
                subcategoryId: e.target.value ? Number(e.target.value) : null,
                typeCategoryId: null,
              }
            : item
        )
      )
    }
    disabled={
      !collection.categoryId ||
      getSubcategoriesForCategory(
        categories,
        collection.categoryId,
        collection.audience
      ).length === 0
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
  >
    <option value="">All subcategories</option>
    {getSubcategoriesForCategory(
      categories,
      collection.categoryId,
      collection.audience
    ).map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>

<Field label="Type">
  <select
    value={collection.typeCategoryId || ""}
    onChange={(e) =>
      setCollections((prev) =>
        prev.map((item) =>
          item.id === collection.id
            ? {
                ...item,
                typeCategoryId: e.target.value ? Number(e.target.value) : null,
              }
            : item
        )
      )
    }
    disabled={
      !collection.subcategoryId ||
      getTypesForSubcategory(
        categories,
        collection.categoryId,
        collection.subcategoryId,
        collection.audience
      ).length === 0
    }
    className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black disabled:bg-neutral-100"
  >
    <option value="">All types</option>
    {getTypesForSubcategory(
      categories,
      collection.categoryId,
      collection.subcategoryId,
      collection.audience
    ).map((item) => (
      <option key={item.id} value={item.id}>
        {item.name}
      </option>
    ))}
  </select>
</Field>

                   

                    <Field label="New Arrivals Days">
                      <input
                        value={collection.newArrivalsDays || 30}
                        onChange={(e) =>
                          setCollectionField(
                            collection.id,
                            "newArrivalsDays",
                            Number(e.target.value || 30)
                          )
                        }
                        type="number"
                        className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                      />
                    </Field>

                    <Field label="Schedule">
                      <div className="grid gap-3">
                        <input
                          value={collection.startsAt || ""}
                          onChange={(e) =>
                            setCollectionField(collection.id, "startsAt", e.target.value)
                          }
                          type="datetime-local"
                          className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                        />
                        <input
                          value={collection.endsAt || ""}
                          onChange={(e) =>
                            setCollectionField(collection.id, "endsAt", e.target.value)
                          }
                          type="datetime-local"
                          className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                        />
                      </div>
                    </Field>

                    <Field label="Filters">
                      <div className="grid gap-2 rounded-2xl border border-neutral-200 bg-neutral-50 p-3">
                        <label className="flex items-center gap-2 text-sm text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Number(collection.onlyInStock || 0) === 1}
                            onChange={(e) =>
                              setCollectionField(
                                collection.id,
                                "onlyInStock",
                                e.target.checked ? 1 : 0
                              )
                            }
                          />
                          In stock only
                        </label>

                        <label className="flex items-center gap-2 text-sm text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Number(collection.onlyDiscounted || 0) === 1}
                            onChange={(e) =>
                              setCollectionField(
                                collection.id,
                                "onlyDiscounted",
                                e.target.checked ? 1 : 0
                              )
                            }
                          />
                          Discounted only
                        </label>

                        <label className="flex items-center gap-2 text-sm text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Number(collection.onlyNewArrivals || 0) === 1}
                            onChange={(e) =>
                              setCollectionField(
                                collection.id,
                                "onlyNewArrivals",
                                e.target.checked ? 1 : 0
                              )
                            }
                          />
                          New arrivals only
                        </label>

                        <label className="flex items-center gap-2 text-sm text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Number(collection.showOnHome || 0) === 1}
                            onChange={(e) =>
                              setCollectionField(
                                collection.id,
                                "showOnHome",
                                e.target.checked ? 1 : 0
                              )
                            }
                          />
                          Show on home
                        </label>

                        <label className="flex items-center gap-2 text-sm text-neutral-700">
                          <input
                            type="checkbox"
                            checked={Number(collection.isActive || 0) === 1}
                            onChange={(e) =>
                              setCollectionField(
                                collection.id,
                                "isActive",
                                e.target.checked ? 1 : 0
                              )
                            }
                          />
                          Active
                        </label>
                      </div>
                    </Field>

                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="button"
                        onClick={() => updateCollection(collection)}
                        disabled={savingId === `collection-${collection.id}`}
                        className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
                      >
                        {savingId === `collection-${collection.id}` ? "Saving..." : "Save Collection"}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })
        )}
      </div>
    </div>
  ) : null}
</section>

    {categoryModal.open ? (
<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]">
<div className="w-full max-w-xl rounded-[32px] bg-white p-6 shadow-2xl transition duration-300 animate-[fadeIn_.18s_ease]">
        <div className="flex items-start justify-between gap-4">
        <div>
          <div>
  <h3 className="text-xl font-semibold text-neutral-900">
    {categoryModal.mode === "create-main"
      ? "Add Main Category"
      : categoryModal.mode === "create-sub"
      ? "Add Subcategory"
      : categoryModal.mode === "create-type"
      ? "Add Type"
      : "Edit Category"}
  </h3>

  <div className="mt-2 text-xs text-neutral-400">
    {categoryModal.mode === "create-main"
      ? "Main categories appear with images in the app."
      : categoryModal.mode === "create-sub"
      ? "Subcategories live inside the selected category."
      : categoryModal.mode === "create-type"
      ? "Types are the last level under a subcategory."
      : "Update the selected item."}
  </div>

  <p className="mt-1 text-sm text-neutral-500">
    Create clean category levels for navigation and filtering in the app.
  </p>
</div>
        </div>

        <button
          type="button"
          onClick={closeCategoryModal}
          className="rounded-full border border-neutral-300 px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100"
        >
          ✕
        </button>
      </div>

      <form onSubmit={submitCategoryForm} className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Name *">
          <input
            value={categoryForm.name}
            onChange={(e) =>
              setCategoryForm((p) => ({ ...p, name: e.target.value }))
            }
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            placeholder="Jeans"
          />
        </Field>

        <Field label="Audience">
          <select
            value={categoryForm.audience}
            onChange={(e) =>
              setCategoryForm((p) => ({ ...p, audience: e.target.value }))
            }
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
          >
            <option value="men">Men</option>
            <option value="women">Women</option>
            <option value="unisex">Unisex</option>
          </select>
        </Field>

        {categoryModal.mode === "create-main" ||
(categoryModal.mode === "edit" && categoryModal.editingCategory?.parentId === null) ? (
  <div className="md:col-span-2">
    <label className="mb-2 block text-sm font-medium text-neutral-700">
      Category Image
    </label>

    <div className="flex flex-col gap-4 rounded-3xl border border-neutral-200 bg-neutral-50 p-4 sm:flex-row sm:items-center">
      <div className="h-24 w-24 overflow-hidden rounded-2xl bg-white border border-neutral-200">
        {categoryForm.image_url ? (
          <img
            src={resolveImageUrl(categoryForm.image_url)}
            alt="Category preview"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-neutral-400">
            No image
          </div>
        )}
      </div>

      <div className="flex-1">
        <input
          ref={categoryImageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              uploadCategoryImage(file);
            }
          }}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => categoryImageInputRef.current?.click()}
            disabled={savingId === "category-image"}
            className="rounded-2xl border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-800 transition hover:bg-white disabled:opacity-60"
          >
            {savingId === "category-image" ? "Uploading..." : "Upload Image"}
          </button>

          {categoryForm.image_url ? (
            <button
              type="button"
              onClick={() =>
                setCategoryForm((prev) => ({ ...prev, image_url: "" }))
              }
              className="rounded-2xl border border-red-200 px-4 py-2.5 text-sm font-medium text-red-700 transition hover:bg-red-50"
            >
              Remove
            </button>
          ) : null}
        </div>

        <p className="mt-2 text-xs text-neutral-500">
          Recommended for Flutter category icons. Use square images for best fit.
        </p>
      </div>
    </div>
  </div>
) : null}

        <Field label="Status">
          <select
            value={categoryForm.is_active ? "1" : "0"}
            onChange={(e) =>
              setCategoryForm((p) => ({
                ...p,
                is_active: e.target.value === "1",
              }))
            }
            className="w-full rounded-2xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
          >
            <option value="1">Active</option>
            <option value="0">Inactive</option>
          </select>
        </Field>

        <div className="md:col-span-2 flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={closeCategoryModal}
            className="rounded-2xl border border-neutral-300 px-5 py-3 text-sm font-medium text-neutral-800 transition hover:bg-neutral-100"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={savingId === "category-modal"}
            className="rounded-2xl bg-black px-5 py-3 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-60"
          >
            {savingId === "category-modal" ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  </div>
) : null} 
    </div>
  );
}

function CollapseHeader({
  title,
  hint,
  open,
  onClick,
}: {
  title: string;
  hint: string;
  open: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-neutral-50"
    >
      <div>
        <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
        <p className="mt-1 text-sm text-neutral-500">{hint}</p>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm text-neutral-400">
          {open ? "Collapse" : "Expand"}
        </span>
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-300 bg-white text-neutral-700">
          <svg
            className={`h-5 w-5 transition-transform duration-200 ${
              open ? "rotate-180" : ""
            }`}
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M5 7.5L10 12.5L15 7.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      </div>
    </button>
  );
}



function StatCard({
  title,
  value,
}: {
  title: string;
  value: string;
}) {
  return (
    <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm">
      <p className="text-sm text-neutral-500">{title}</p>
      <h3 className="mt-3 text-xl font-semibold text-neutral-900">{value}</h3>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      {children}
    </div>
  );
}

function Badge({
  text,
  tone,
}: {
  text: string;
  tone: string;
}) {
  return (
    <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${tone}`}>
      {text}
    </span>
  );
}

function InfoBox({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4">
      <div className="text-xs text-neutral-500">{label}</div>
      <div className="mt-1 font-medium text-neutral-900">{value}</div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-2xl bg-neutral-50 p-4 text-sm text-neutral-500">
      {text}
    </div>
  );
}

function countNodes(nodes: CategoryNode[] = []): number {
  return nodes.reduce((sum: number, node: CategoryNode) => {
    return sum + 1 + countNodes(node.children || []);
  }, 0);
}

function countActiveNodes(nodes: CategoryNode[] = []): number {
  return nodes.reduce((sum: number, node: CategoryNode) => {
    const current = Number(node.isActive) === 1 ? 1 : 0;
    return sum + current + countActiveNodes(node.children || []);
  }, 0);
}
