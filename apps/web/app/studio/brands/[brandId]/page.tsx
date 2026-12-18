import { Suspense } from "react";
import { BrandView } from "./brand-view";

export default function BrandPage() {
  return (
    <Suspense fallback={<p className="p-8 text-sm text-muted">Loading brand…</p>}>
      <BrandView />
    </Suspense>
  );
}
