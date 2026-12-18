import { ProductsEditor } from "@/components/admin/products-editor";
import { getCatalog } from "@/lib/catalog";

export default async function AdminProductsPage() {
  const catalog = await getCatalog({ admin: true });
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-serif text-[40px] leading-tight">Produk & harga</h1>
        <p className="text-[14px] text-muted">Perubahan harga tidak mengubah pesanan yang sudah masuk.</p>
      </div>
      <ProductsEditor categories={catalog.map((c) => ({ id: c.id, name: c.name, products: c.products }))} />
    </div>
  );
}
