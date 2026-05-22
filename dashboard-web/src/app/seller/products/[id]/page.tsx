"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import type {
  SellerProduct,
  SellerProductImage,
  SellerSizeChartMeasurement,
  SellerSizeChartRow,
  SellerVariant,
} from "@/types/seller";

type MeasurementColumn = {
  measurement_key: string;
  measurement_label: string;
  sort_order: number;
};

type MeasurementOption = {
  measurement_key: string;
  measurement_label: string;
};

type SizeChartTemplate = {
  productKind: string;
  name: string;
  sizeLabels: string[];
  columns: MeasurementColumn[];
};

const PRODUCT_KIND_OPTIONS = [
  "top",
  "bottom",
  "one_piece",
  "footwear",
  "accessory",
  "unknown",
];

const FIT_TYPE_OPTIONS = [
  "regular",
  "slim",
  "oversized",
  "boxy",
  "relaxed",
  "baggy",
  "wide_leg",
  "straight_leg",
  "cropped",
];

const STRETCH_LEVEL_OPTIONS = ["none", "low", "medium", "high"];

const DEFAULT_SIZE_LABELS = ["S", "M", "L", "XL"];

const MEASUREMENT_OPTIONS_BY_KIND: Record<string, MeasurementOption[]> = {
  top: [
    { measurement_key: "chest_width", measurement_label: "Width" },
    { measurement_key: "chest_width", measurement_label: "Chest Width" },
    { measurement_key: "length", measurement_label: "Length" },
    { measurement_key: "sleeve_length", measurement_label: "Sleeve Length" },
    { measurement_key: "shoulder", measurement_label: "Shoulder" },
    { measurement_key: "back_width", measurement_label: "Back Width" },
    { measurement_key: "arm_width", measurement_label: "Arm Width" },
  ],
  bottom: [
    { measurement_key: "waist_width", measurement_label: "Waist" },
    { measurement_key: "hip_width", measurement_label: "Hip" },
    { measurement_key: "length", measurement_label: "Length" },
    { measurement_key: "total_length", measurement_label: "Total Length" },
    { measurement_key: "inseam", measurement_label: "Inseam" },
    { measurement_key: "front_rise", measurement_label: "Front Rise" },
    { measurement_key: "back_rise", measurement_label: "Back Rise" },
    { measurement_key: "thigh", measurement_label: "Thigh" },
    { measurement_key: "leg_opening", measurement_label: "Leg Opening" },
  ],
  one_piece: [
    { measurement_key: "bust", measurement_label: "Bust" },
    { measurement_key: "waist_width", measurement_label: "Waist" },
    { measurement_key: "hip_width", measurement_label: "Hip" },
    { measurement_key: "length", measurement_label: "Length" },
    { measurement_key: "sleeve_length", measurement_label: "Sleeve Length" },
  ],
};

const SIZE_CHART_TEMPLATES: SizeChartTemplate[] = [
  {
    productKind: "top",
    name: "Tops Basic",
    sizeLabels: DEFAULT_SIZE_LABELS,
    columns: [
      {
        measurement_key: "chest_width",
        measurement_label: "Width",
        sort_order: 0,
      },
      { measurement_key: "length", measurement_label: "Length", sort_order: 1 },
    ],
  },
  {
    productKind: "top",
    name: "Tops Detailed",
    sizeLabels: DEFAULT_SIZE_LABELS,
    columns: [
      {
        measurement_key: "chest_width",
        measurement_label: "Chest Width",
        sort_order: 0,
      },
      {
        measurement_key: "sleeve_length",
        measurement_label: "Sleeve Length",
        sort_order: 1,
      },
      { measurement_key: "length", measurement_label: "Length", sort_order: 2 },
    ],
  },
  {
    productKind: "bottom",
    name: "Pants Basic",
    sizeLabels: DEFAULT_SIZE_LABELS,
    columns: [
      {
        measurement_key: "waist_width",
        measurement_label: "Waist",
        sort_order: 0,
      },
      { measurement_key: "length", measurement_label: "Length", sort_order: 1 },
    ],
  },
  {
    productKind: "bottom",
    name: "Pants Detailed",
    sizeLabels: DEFAULT_SIZE_LABELS,
    columns: [
      {
        measurement_key: "waist_width",
        measurement_label: "Waist",
        sort_order: 0,
      },
      { measurement_key: "hip_width", measurement_label: "Hip", sort_order: 1 },
      {
        measurement_key: "total_length",
        measurement_label: "Total Length",
        sort_order: 2,
      },
      {
        measurement_key: "front_rise",
        measurement_label: "Front Rise",
        sort_order: 3,
      },
      {
        measurement_key: "back_rise",
        measurement_label: "Back Rise",
        sort_order: 4,
      },
    ],
  },
  {
    productKind: "one_piece",
    name: "One Piece Basic",
    sizeLabels: DEFAULT_SIZE_LABELS,
    columns: [
      { measurement_key: "bust", measurement_label: "Bust", sort_order: 0 },
      {
        measurement_key: "waist_width",
        measurement_label: "Waist",
        sort_order: 1,
      },
      { measurement_key: "hip_width", measurement_label: "Hip", sort_order: 2 },
      { measurement_key: "length", measurement_label: "Length", sort_order: 3 },
    ],
  },
];

const SIZE_RECOMMENDATION_PRODUCT_KINDS = ["top", "bottom", "one_piece"];
const CUSTOM_MEASUREMENT_OPTION_ID = "__custom_measurement__";

function extractMeasurementColumns(rows: SellerSizeChartRow[]) {
  const byKey = new Map<string, MeasurementColumn>();

  rows.forEach((row) => {
    (row.measurements || []).forEach((measurement) => {
      if (!measurement.measurement_key) return;

      if (!byKey.has(measurement.measurement_key)) {
        byKey.set(measurement.measurement_key, {
          measurement_key: measurement.measurement_key,
          measurement_label:
            measurement.measurement_label || measurement.measurement_key,
          sort_order: measurement.sort_order ?? byKey.size,
        });
      }
    });
  });

  return Array.from(byKey.values()).sort(
    (a, b) => a.sort_order - b.sort_order
  );
}

function getMeasurementOptionId(option: MeasurementOption) {
  return `${option.measurement_key}:${option.measurement_label}`;
}

function normalizeCustomMeasurementKey(label: string) {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function getApiErrorMessage(error: unknown, fallback: string) {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof error.response === "object" &&
    error.response !== null &&
    "data" in error.response &&
    typeof error.response.data === "object" &&
    error.response.data !== null &&
    "message" in error.response.data &&
    typeof error.response.data.message === "string"
  ) {
    return error.response.data.message;
  }

  return fallback;
}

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
  const [savingFit, setSavingFit] = useState(false);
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
    productKind: "unknown",
    fitType: "regular",
    stretchLevel: "none",
  });

  const [sizeChartRows, setSizeChartRows] = useState<SellerSizeChartRow[]>([]);
  const [measurementColumns, setMeasurementColumns] = useState<
    MeasurementColumn[]
  >([]);
  const [newSizeLabel, setNewSizeLabel] = useState("");
  const [selectedMeasurementOptionId, setSelectedMeasurementOptionId] =
    useState("");
  const [customMeasurementLabel, setCustomMeasurementLabel] = useState("");
  const [measurementMessage, setMeasurementMessage] = useState("");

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

  const sizeRecommendationAvailable =
    SIZE_RECOMMENDATION_PRODUCT_KINDS.includes(form.productKind);

  const visibleSizeChartTemplates = useMemo(
    () =>
      SIZE_CHART_TEMPLATES.filter(
        (template) => template.productKind === form.productKind
      ),
    [form.productKind]
  );

  const allowedMeasurementOptions = useMemo(
    () => MEASUREMENT_OPTIONS_BY_KIND[form.productKind] || [],
    [form.productKind]
  );

  const availableMeasurementOptions = useMemo(
    () =>
      allowedMeasurementOptions.filter(
        (option) =>
          !measurementColumns.some(
            (column) => column.measurement_key === option.measurement_key
          )
      ),
    [allowedMeasurementOptions, measurementColumns]
  );

  useEffect(() => {
    if (selectedMeasurementOptionId === CUSTOM_MEASUREMENT_OPTION_ID) {
      return;
    }

    if (
      selectedMeasurementOptionId &&
      availableMeasurementOptions.some(
        (option) =>
          getMeasurementOptionId(option) === selectedMeasurementOptionId
      )
    ) {
      return;
    }

    setSelectedMeasurementOptionId(
      availableMeasurementOptions[0]
        ? getMeasurementOptionId(availableMeasurementOptions[0])
        : ""
    );
  }, [availableMeasurementOptions, selectedMeasurementOptionId]);

  async function loadAll(id: number) {
    try {
      setLoading(true);

      const [productRes, imagesRes, variantsRes, sizeChartRes] =
        await Promise.all([
        api.get(`/seller/products/${id}`),
        api.get(`/seller/products/${id}/images`),
        api.get(`/seller/products/${id}/variants`),
          api.get(`/seller/products/${id}/size-chart`),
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
          productKind: p.productKind || p.product_kind || "unknown",
          fitType: p.fitType || p.fit_type || "regular",
          stretchLevel: p.stretchLevel || p.stretch_level || "none",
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

      if (sizeChartRes.data?.success) {
        const rows = sizeChartRes.data.size_chart_rows || [];
        setSizeChartRows(rows);
        setMeasurementColumns(extractMeasurementColumns(rows));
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

  function handleApplyTemplate(template: SizeChartTemplate) {
    setMeasurementColumns(template.columns);
    setSizeChartRows((rows) =>
      template.sizeLabels.map((sizeLabel, rowIndex) => {
        const existingRow = rows.find(
          (row) =>
            row.size_label.trim().toLowerCase() === sizeLabel.toLowerCase()
        );

        return {
          ...(existingRow || {}),
          size_label: sizeLabel,
          sort_order: rowIndex,
          measurements: template.columns.map((column) => {
            const existing = existingRow?.measurements?.find(
              (m) => m.measurement_key === column.measurement_key
            );

            return {
              measurement_key: column.measurement_key,
              measurement_label: column.measurement_label,
              value_cm: existing?.value_cm ?? null,
              sort_order: column.sort_order,
            };
          }),
        };
      })
    );
  }

  function handleAddSizeRow() {
    const label = newSizeLabel.trim();
    if (!label) return;

    setSizeChartRows((rows) => [
      ...rows,
      {
        size_label: label,
        sort_order: rows.length,
        measurements: measurementColumns.map((column) => ({
          measurement_key: column.measurement_key,
          measurement_label: column.measurement_label,
          value_cm: null,
          sort_order: column.sort_order,
        })),
      },
    ]);
    setNewSizeLabel("");
  }

  function handleRemoveSizeRow(rowIndex: number) {
    setSizeChartRows((rows) =>
      rows
        .filter((_, index) => index !== rowIndex)
        .map((row, index) => ({ ...row, sort_order: index }))
    );
  }

  function handleAddMeasurementColumn() {
    setMeasurementMessage("");

    const selectedOption =
      selectedMeasurementOptionId === CUSTOM_MEASUREMENT_OPTION_ID
        ? {
            measurement_key: normalizeCustomMeasurementKey(
              customMeasurementLabel
            ),
            measurement_label: customMeasurementLabel.trim(),
          }
        : allowedMeasurementOptions.find(
            (option) =>
              getMeasurementOptionId(option) === selectedMeasurementOptionId
          );

    if (!selectedOption?.measurement_key || !selectedOption.measurement_label) {
      setMeasurementMessage("Enter a custom measurement name first.");
      return;
    }

    const duplicateColumn = measurementColumns.some(
      (column) => column.measurement_key === selectedOption.measurement_key
    );
    if (duplicateColumn) {
      setMeasurementMessage(
        `${selectedOption.measurement_label} is already added.`
      );
      return;
    }

    const nextColumn = {
      measurement_key: selectedOption.measurement_key,
      measurement_label: selectedOption.measurement_label,
      sort_order: measurementColumns.length,
    };

    setMeasurementColumns((columns) => [...columns, nextColumn]);
    setSizeChartRows((rows) =>
      rows.map((row) => ({
        ...row,
        measurements: [
          ...(row.measurements || []),
          {
            measurement_key: nextColumn.measurement_key,
            measurement_label: nextColumn.measurement_label,
            value_cm: null,
            sort_order: nextColumn.sort_order,
          },
        ],
      }))
    );
    setCustomMeasurementLabel("");
  }

  function handleRemoveMeasurementColumn(measurementKey: string) {
    setMeasurementColumns((columns) =>
      columns
        .filter((column) => column.measurement_key !== measurementKey)
        .map((column, index) => ({ ...column, sort_order: index }))
    );
    setSizeChartRows((rows) =>
      rows.map((row) => ({
        ...row,
        measurements: (row.measurements || [])
          .filter((measurement) => measurement.measurement_key !== measurementKey)
          .map((measurement, index) => ({
            ...measurement,
            sort_order: index,
          })),
      }))
    );
  }

  function handleUpdateSizeLabel(rowIndex: number, value: string) {
    setSizeChartRows((rows) =>
      rows.map((row, index) =>
        index === rowIndex ? { ...row, size_label: value } : row
      )
    );
  }

  function handleUpdateMeasurementValue(
    rowIndex: number,
    column: MeasurementColumn,
    value: string
  ) {
    const nextValue = value.trim() === "" ? null : Number(value);

    setSizeChartRows((rows) =>
      rows.map((row, index) => {
        if (index !== rowIndex) return row;

        const measurements = [...(row.measurements || [])];
        const measurementIndex = measurements.findIndex(
          (measurement) => measurement.measurement_key === column.measurement_key
        );

        const nextMeasurement: SellerSizeChartMeasurement = {
          measurement_key: column.measurement_key,
          measurement_label: column.measurement_label,
          value_cm:
            nextValue !== null && Number.isFinite(nextValue)
              ? nextValue
              : null,
          sort_order: column.sort_order,
        };

        if (measurementIndex === -1) {
          measurements.push(nextMeasurement);
        } else {
          measurements[measurementIndex] = {
            ...measurements[measurementIndex],
            ...nextMeasurement,
          };
        }

        return { ...row, measurements };
      })
    );
  }

  function getMeasurementValue(row: SellerSizeChartRow, measurementKey: string) {
    const measurement = row.measurements?.find(
      (item) => item.measurement_key === measurementKey
    );

    return measurement?.value_cm ?? "";
  }

  function buildSizeChartPayloadRows() {
    return sizeChartRows.map((row, rowIndex) => ({
      size_label: row.size_label.trim(),
      sort_order: rowIndex,
      chest_cm: row.chest_cm ?? null,
      waist_cm: row.waist_cm ?? null,
      hip_cm: row.hip_cm ?? null,
      shoulder_cm: row.shoulder_cm ?? null,
      sleeve_cm: row.sleeve_cm ?? null,
      length_cm: row.length_cm ?? null,
      inseam_cm: row.inseam_cm ?? null,
      measurements: measurementColumns.map((column, columnIndex) => {
        const measurement = row.measurements?.find(
          (item) => item.measurement_key === column.measurement_key
        );

        return {
          measurement_key: column.measurement_key,
          measurement_label: column.measurement_label,
          value_cm: measurement?.value_cm ?? null,
          sort_order: columnIndex,
        };
      }),
    }));
  }

  async function handleSaveFitRecommendation() {
    if (!productId) return;

    const invalidRow = sizeChartRows.find((row) => !row.size_label.trim());
    if (invalidRow) {
      alert("Every size chart row must have a size label");
      return;
    }

    try {
      setSavingFit(true);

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
        product_kind: form.productKind || null,
        fit_type: form.fitType || null,
        stretch_level: form.stretchLevel || null,
      });

      await api.put(`/seller/products/${productId}/size-chart`, {
        rows: buildSizeChartPayloadRows(),
      });

      await loadAll(productId);
      alert("Fit & Size Recommendation saved successfully");
    } catch (error) {
      console.error("SAVE FIT RECOMMENDATION ERROR:", error);
      alert(getApiErrorMessage(error, "Failed to save Fit & Size Recommendation"));
    } finally {
      setSavingFit(false);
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

      <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Fit & Size Recommendation</h2>
            <p className="mt-1 text-sm text-neutral-500">
              Add structured fit data so Drippy can recommend the right size for
              this product.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveFitRecommendation}
            disabled={savingFit}
            className="rounded-xl bg-black px-5 py-3 text-sm font-medium text-white disabled:opacity-60"
          >
            {savingFit ? "Saving..." : "Save Fit & Size Recommendation"}
          </button>
        </div>

        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Tip: Use the same size labels as your product variants for better
          recommendations.
        </p>

        <p className="mt-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          Enter the measurements exactly as provided by the brand size chart.
          Drippy will use this data to recommend the best size.
        </p>

        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <Field label="Product Kind">
            <select
              value={form.productKind}
              onChange={(e) =>
                setForm((s) => ({ ...s, productKind: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              {PRODUCT_KIND_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Fit Type">
            <select
              value={form.fitType}
              onChange={(e) =>
                setForm((s) => ({ ...s, fitType: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              {FIT_TYPE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Stretch Level">
            <select
              value={form.stretchLevel}
              onChange={(e) =>
                setForm((s) => ({ ...s, stretchLevel: e.target.value }))
              }
              className="w-full rounded-xl border border-neutral-300 px-4 py-3 outline-none focus:border-black"
            >
              {STRETCH_LEVEL_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {!sizeRecommendationAvailable ? (
          <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-6 text-sm text-neutral-600">
            Size recommendation is not available for this product kind yet.
          </div>
        ) : (
          <>
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-neutral-700">
                Start with a template
              </h3>
              <p className="mt-1 text-sm text-neutral-500">
                Pick the layout that matches the brand size chart, then fill in
                the cm values.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {visibleSizeChartTemplates.map((template) => (
                  <button
                    key={template.name}
                    type="button"
                    onClick={() => handleApplyTemplate(template)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-xs font-medium hover:bg-neutral-100"
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-2">
              <div className="flex gap-2">
                <input
                  value={newSizeLabel}
                  onChange={(e) => setNewSizeLabel(e.target.value)}
                  placeholder="Size, e.g. M"
                  className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={handleAddSizeRow}
                  className="rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium hover:bg-neutral-100"
                >
                  + Add Size
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex gap-2">
                  <select
                    value={selectedMeasurementOptionId}
                    onChange={(e) => {
                      setSelectedMeasurementOptionId(e.target.value);
                      setMeasurementMessage("");
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  >
                    {availableMeasurementOptions.map((option) => (
                      <option
                        key={getMeasurementOptionId(option)}
                        value={getMeasurementOptionId(option)}
                      >
                        {option.measurement_label}
                      </option>
                    ))}
                    <option value={CUSTOM_MEASUREMENT_OPTION_ID}>
                      + Custom Measurement
                    </option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddMeasurementColumn}
                    disabled={!selectedMeasurementOptionId}
                    className="rounded-xl border border-neutral-300 px-4 py-3 text-sm font-medium hover:bg-neutral-100 disabled:opacity-60"
                  >
                    + Add Measurement
                  </button>
                </div>

                {selectedMeasurementOptionId ===
                CUSTOM_MEASUREMENT_OPTION_ID ? (
                  <input
                    value={customMeasurementLabel}
                    onChange={(e) => {
                      setCustomMeasurementLabel(e.target.value);
                      setMeasurementMessage("");
                    }}
                    placeholder='Custom measurement, e.g. "Bottom Opening"'
                    className="w-full rounded-xl border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                ) : null}

                {measurementMessage ? (
                  <p className="text-xs text-red-600">{measurementMessage}</p>
                ) : null}
              </div>
            </div>

            <div className="mt-5 overflow-x-auto rounded-2xl border border-neutral-200">
              <table className="min-w-full whitespace-nowrap">
                <thead className="border-b border-neutral-200 bg-neutral-50">
                  <tr className="text-left text-sm text-neutral-600">
                    <th className="sticky left-0 z-10 bg-neutral-50 px-4 py-3">
                      Size
                    </th>
                    {measurementColumns.map((column) => (
                      <th key={column.measurement_key} className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span>{column.measurement_label}</span>
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveMeasurementColumn(
                                column.measurement_key
                              )
                            }
                            className="rounded border border-red-200 px-2 py-0.5 text-xs text-red-600 hover:bg-red-50"
                          >
                            Remove
                          </button>
                        </div>
                      </th>
                    ))}
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeChartRows.map((row, rowIndex) => (
                    <tr
                      key={`${row.id || "new"}-${rowIndex}`}
                      className="border-b border-neutral-100 text-sm"
                    >
                      <td className="sticky left-0 z-10 bg-white px-4 py-3">
                        <input
                          value={row.size_label}
                          onChange={(e) =>
                            handleUpdateSizeLabel(rowIndex, e.target.value)
                          }
                          className="w-24 rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-black"
                        />
                      </td>
                      {measurementColumns.map((column) => (
                        <td key={column.measurement_key} className="px-4 py-3">
                          <input
                            type="number"
                            value={getMeasurementValue(
                              row,
                              column.measurement_key
                            )}
                            onChange={(e) =>
                              handleUpdateMeasurementValue(
                                rowIndex,
                                column,
                                e.target.value
                              )
                            }
                            className="w-28 rounded-lg border border-neutral-300 px-3 py-2 outline-none focus:border-black"
                            placeholder="cm"
                          />
                        </td>
                      ))}
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleRemoveSizeRow(rowIndex)}
                          className="rounded-lg border border-red-300 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                        >
                          Remove Row
                        </button>
                      </td>
                    </tr>
                  ))}
                  {sizeChartRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={measurementColumns.length + 2}
                        className="px-4 py-8 text-center text-sm text-neutral-500"
                      >
                        No size chart rows yet. Choose a template or add a size
                        to start.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </>
        )}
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
